import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const { imageData } = await request.json();

    if (!imageData) {
      return NextResponse.json({ error: '请提供图片数据' }, { status: 400 });
    }

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    // 构建识别发票的消息
    const messages = [
      {
        role: 'user' as const,
        content: [
          {
            type: 'text' as const,
            text: `请识别这张发票图片，提取以下信息并以JSON格式返回：
1. 发票类型（增值税普票、增值税专票或印花税）
2. 税率（百分比数字，如0、6、9、13）
3. 含税金额（数字）
4. 未税金额（数字）
5. 税额（数字）

请严格按照以下JSON格式返回，不要包含其他文字说明：
{
  "invoiceType": "增值税普票|增值税专票|印花税",
  "taxRate": 数字,
  "amountWithTax": 数字,
  "amountWithoutTax": 数字,
  "taxAmount": 数字,
  "recognitionSuccess": true|false,
  "errorMessage": "错误信息（如果识别失败）"
}

注意：
- 如果发票类型显示为"增值税普通发票"，返回"增值税普票"
- 如果发票类型显示为"增值税专用发票"，返回"增值税专票"
- 税率只返回数字，不要百分号
- 金额保留两位小数
- 如果无法识别为发票，请设置recognitionSuccess为false并说明原因`,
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
    let result;
    try {
      // 尝试提取JSON内容
      const content = response.content;
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        result = {
          recognitionSuccess: false,
          errorMessage: '无法解析识别结果',
        };
      }
    } catch {
      result = {
        recognitionSuccess: false,
        errorMessage: '识别结果格式错误',
      };
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('发票识别错误:', error);
    return NextResponse.json(
      { recognitionSuccess: false, errorMessage: '发票识别失败，请重试' },
      { status: 500 }
    );
  }
}
