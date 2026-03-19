import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { createCanvas, loadImage, Image } from 'canvas';

// Node.js环境polyfill
if (typeof globalThis.DOMMatrix === 'undefined') {
  // @ts-expect-error - polyfill for Node.js
  globalThis.DOMMatrix = class DOMMatrix {
    a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
    constructor() {}
    scale() { return this; }
    translate() { return this; }
    rotate() { return this; }
    multiply() { return this; }
    inverse() { return this; }
    transformPoint() { return { x: 0, y: 0 }; }
  };
}

// 提供Image polyfill
if (typeof globalThis.Image === 'undefined') {
  // @ts-expect-error - polyfill for Node.js
  globalThis.Image = Image;
}

// 创建NodeCanvasFactory
class NodeCanvasFactory {
  create(width: number, height: number) {
    const canvas = createCanvas(width, height);
    const context = canvas.getContext('2d');
    return {
      canvas,
      context,
    };
  }

  reset(canvasAndContext: { canvas: ReturnType<typeof createCanvas>; context: ReturnType<typeof createCanvas>['getContext'] }, width: number, height: number) {
    canvasAndContext.canvas.width = width;
    canvasAndContext.canvas.height = height;
  }

  destroy(canvasAndContext: { canvas: ReturnType<typeof createCanvas>; context: ReturnType<typeof createCanvas>['getContext'] }) {
    canvasAndContext.canvas.width = 0;
    canvasAndContext.canvas.height = 0;
    // @ts-expect-error - cleanup
    canvasAndContext.canvas = null;
    // @ts-expect-error - cleanup
    canvasAndContext.context = null;
  }
}

// PDF转图片
async function pdfToImages(pdfBuffer: Buffer): Promise<string[]> {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const path = await import('path');
  const fs = await import('fs');
  
  // 设置worker路径
  const workerPath = path.join(process.cwd(), 'public', 'pdf.worker.mjs');
  if (fs.existsSync(workerPath)) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerPath;
  }
  
  const images: string[] = [];
  
  try {
    const pdfDoc = await pdfjsLib.getDocument({
      data: new Uint8Array(pdfBuffer),
      verbosity: 0,
    }).promise;
    
    const numPages = pdfDoc.numPages;
    const canvasFactory = new NodeCanvasFactory();
    
    for (let i = 1; i <= numPages; i++) {
      const page = await pdfDoc.getPage(i);
      const scale = 2;
      const viewport = page.getViewport({ scale });
      
      const canvasAndContext = canvasFactory.create(viewport.width, viewport.height);
      
      // 设置背景为白色
      canvasAndContext.context.fillStyle = 'white';
      canvasAndContext.context.fillRect(0, 0, viewport.width, viewport.height);
      
      // 渲染PDF页面 - 使用any绕过类型检查
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await page.render({
        canvasContext: canvasAndContext.context as unknown as CanvasRenderingContext2D,
        viewport: viewport,
        canvasFactory: canvasFactory as unknown as object,
      } as any).promise;
      
      // 转换为base64
      const imageData = (canvasAndContext.canvas as ReturnType<typeof createCanvas>).toDataURL('image/png');
      images.push(imageData);
      
      canvasFactory.destroy(canvasAndContext as unknown as { canvas: ReturnType<typeof createCanvas>; context: ReturnType<typeof createCanvas>['getContext'] });
    }
  } catch (error) {
    console.error('PDF rendering error:', error);
    throw error;
  }
  
  return images;
}

export async function POST(request: NextRequest) {
  try {
    const { fileData } = await request.json();

    if (!fileData) {
      return NextResponse.json({ error: '请提供文件数据' }, { status: 400 });
    }

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    // 判断文件类型
    const isPdf = fileData.startsWith('data:application/pdf');
    let imageDataList: string[] = [];

    if (isPdf) {
      // PDF文件：将每页转换为图片
      try {
        const pdfBase64 = fileData.split(',')[1];
        const pdfBuffer = Buffer.from(pdfBase64, 'base64');
        
        imageDataList = await pdfToImages(pdfBuffer);
        
        if (imageDataList.length === 0) {
          return NextResponse.json(
            { recognitionSuccess: false, errorMessage: 'PDF文件转换失败，请确保文件格式正确' },
            { status: 400 }
          );
        }
      } catch (pdfError) {
        console.error('PDF转换错误:', pdfError);
        return NextResponse.json(
          { recognitionSuccess: false, errorMessage: 'PDF文件转换失败，请确保文件格式正确' },
          { status: 400 }
        );
      }
    } else {
      // 图片文件：直接使用
      imageDataList.push(fileData);
    }

    const fileType = isPdf ? 'PDF文件' : '图片';
    const allResults: Array<{
      invoiceType: string;
      taxRate: number;
      amountWithTax: number;
      amountWithoutTax: number;
      taxAmount: number;
      hasStampDuty: boolean;
      stampDutyAmount: number;
    }> = [];

    // 处理每张图片
    for (let idx = 0; idx < imageDataList.length; idx++) {
      const imageData = imageDataList[idx];
      const pageText = imageDataList.length > 1 ? `（第${idx + 1}页）` : '';
      
      // 构建识别发票的消息
      const messages = [
        {
          role: 'user' as const,
          content: [
            {
              type: 'text' as const,
              text: `请仔细识别这个${fileType}${pageText}中的所有发票，提取每张发票的信息并以JSON格式返回。

注意：${fileType}中可能包含多张发票，请务必识别所有发票，不要遗漏任何一张。

特别重要：对于增值税专票，请仔细检查发票的"备注"栏，如果备注中包含"印花税"字样，请提取印花税金额。

请严格按照以下JSON格式返回，不要包含其他文字说明：
{
  "invoices": [
    {
      "invoiceType": "增值税普票|增值税专票|印花税",
      "taxRate": 数字,
      "amountWithTax": 数字,
      "amountWithoutTax": 数字,
      "taxAmount": 数字,
      "hasStampDuty": true|false,
      "stampDutyAmount": 数字（如果备注中有印花税）
    }
  ],
  "recognitionSuccess": true|false,
  "errorMessage": "错误信息（如果识别失败）",
  "totalInvoiceCount": 识别到的发票总数
}

发票类型判断规则：
- 如果发票抬头显示"增值税普通发票"，返回"增值税普票"
- 如果发票抬头显示"增值税专用发票"，返回"增值税专票"
- 如果是印花税票，返回"印花税"

印花税识别规则：
- 只检查"增值税专票"的备注栏
- 如果备注栏中有"印花税"字样，设置hasStampDuty为true
- 同时提取印花税的金额，设置stampDutyAmount
- 如果没有印花税或不是增值税专票，hasStampDuty设为false，stampDutyAmount设为0

税率规则：
- 税率只返回数字，不要百分号
- 增值税专票通常是9%或6%
- 增值税普票通常是0%、3%、6%等
- 如果无法确定税率，根据发票类型推断

金额规则：
- 含税金额 = 价税合计
- 未税金额 = 金额/合计金额（不含税）
- 税额 = 税额/税金
- 所有金额保留两位小数

重要提示：
1. 请仔细检查${fileType}，不要遗漏任何一张发票
2. 如果${fileType}中没有发票或无法识别，设置recognitionSuccess为false并说明原因
3. 确保totalInvoiceCount与invoices数组长度一致
4. 务必检查每张增值税专票的备注栏是否有印花税`,
            },
            {
              type: 'image_url' as const,
              image_url: {
                url: imageData,
                detail: 'high' as const,
              },
            },
          ],
        },
      ];

      const response = await client.invoke(messages, {
        model: 'doubao-seed-1-6-vision-250815',
        temperature: 0.1,
      });

      // 解析返回的JSON
      try {
        const content = response.content;
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const result = JSON.parse(jsonMatch[0]);
          
          if (result.recognitionSuccess && result.invoices && result.invoices.length > 0) {
            allResults.push(...result.invoices.map((invoice: {
              invoiceType: string;
              taxRate: number;
              amountWithTax: number;
              amountWithoutTax: number;
              taxAmount: number;
              hasStampDuty?: boolean;
              stampDutyAmount?: number;
            }) => ({
              invoiceType: invoice.invoiceType || '增值税普票',
              taxRate: invoice.taxRate || 0,
              amountWithTax: invoice.amountWithTax || 0,
              amountWithoutTax: invoice.amountWithoutTax || 0,
              taxAmount: invoice.taxAmount || 0,
              hasStampDuty: invoice.hasStampDuty || false,
              stampDutyAmount: invoice.stampDutyAmount || 0,
            })));
          }
        }
      } catch {
        console.warn(`第${idx + 1}页识别结果解析失败`);
      }
    }

    if (allResults.length > 0) {
      return NextResponse.json({
        recognitionSuccess: true,
        invoices: allResults,
        totalInvoiceCount: allResults.length,
      });
    } else {
      return NextResponse.json({
        recognitionSuccess: false,
        errorMessage: `${fileType}中未识别到有效发票`,
      });
    }
  } catch (error) {
    console.error('发票识别错误:', error);
    return NextResponse.json(
      { recognitionSuccess: false, errorMessage: '发票识别失败，请重试' },
      { status: 500 }
    );
  }
}
