/**
 * PDF 转图片工具 - 适用于浏览器环境
 * 使用 pdfjs-dist 在前端将 PDF 文件转换为 base64 图片
 * 
 * 安装依赖：
 * pnpm add pdfjs-dist
 * 
 * 需要在 public 目录下放置 pdf.worker.mjs 文件
 * 可以从 node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs 复制
 */

import * as pdfjsLib from 'pdfjs-dist';

/**
 * PDF 转图片配置选项
 */
export interface PdfToImagesOptions {
  /** 放大倍数，默认 2（数值越大图片越清晰，但转换越慢） */
  scale?: number;
  /** 输出图片格式，默认 'image/png' */
  format?: 'image/png' | 'image/jpeg' | 'image/webp';
  /** JPEG 压缩质量（当 format 为 image/jpeg 时有效），默认 0.92 */
  quality?: number;
  /** 是否打印转换日志，默认 false */
  verbose?: boolean;
}

/**
 * PDF 转换结果
 */
export interface PdfConversionResult {
  /** 转换成功的图片列表（base64 格式） */
  images: string[];
  /** PDF 总页数 */
  totalPages: number;
  /** 每页转换耗时（毫秒） */
  pageRenderTimes: number[];
  /** 总耗时（毫秒） */
  totalTime: number;
}

/**
 * 将 PDF 文件转换为图片
 * 
 * @param pdfBase64 - PDF 文件的 base64 编码（带或不带 data:image/pdf;base64, 前缀）
 * @param options - 转换选项
 * @returns Promise<PdfConversionResult> - 转换结果
 * 
 * @example
 * ```typescript
 * // 方式1：从文件 input 获取 base64
 * const file = event.target.files[0];
 * const reader = new FileReader();
 * reader.onload = async (e) => {
 *   const base64 = e.target.result;
 *   const result = await pdfToImages(base64);
 *   console.log(result.images); // base64 图片数组
 * };
 * reader.readAsDataURL(file);
 * 
 * // 方式2：使用 fetch 获取远程 PDF
 * const response = await fetch('/path/to/file.pdf');
 * const blob = await response.blob();
 * const base64 = await blobToBase64(blob);
 * const result = await pdfToImages(base64);
 * ```
 */
export async function pdfToImages(
  pdfBase64: string,
  options: PdfToImagesOptions = {}
): Promise<PdfConversionResult> {
  const {
    scale = 2,
    format = 'image/png',
    quality = 0.92,
    verbose = false,
  } = options;

  const startTime = performance.now();
  const pageRenderTimes: number[] = [];
  const images: string[] = [];

  // 初始化 pdf.js worker
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.mjs';

  try {
    // 解析 PDF 数据
    let base64Data = pdfBase64;
    if (base64Data.includes(',')) {
      base64Data = base64Data.split(',')[1];
    }

    const pdfBuffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));

    if (verbose) {
      console.log(`[PDF转图片] 开始转换，文件大小: ${(pdfBuffer.length / 1024).toFixed(2)} KB`);
    }

    // 加载 PDF 文档
    const pdfDoc = await pdfjsLib.getDocument({
      data: pdfBuffer,
    }).promise;

    const numPages = pdfDoc.numPages;

    if (verbose) {
      console.log(`[PDF转图片] PDF 加载成功，共 ${numPages} 页`);
    }

    // 逐页转换
    for (let i = 1; i <= numPages; i++) {
      const pageStartTime = performance.now();

      if (verbose) {
        console.log(`[PDF转图片] 正在转换第 ${i}/${numPages} 页...`);
      }

      const page = await pdfDoc.getPage(i);
      const viewport = page.getViewport({ scale });

      // 创建 Canvas
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');

      if (!context) {
        throw new Error('无法创建 Canvas 2D 上下文');
      }

      // 设置 Canvas 尺寸
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      // 设置白色背景（PDF 透明区域填充为白色）
      context.fillStyle = 'white';
      context.fillRect(0, 0, viewport.width, viewport.height);

      // 渲染 PDF 页面到 Canvas
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await page.render({
        canvasContext: context,
        viewport: viewport,
        canvas: canvas,
      } as any).promise;

      // 转换为指定格式的 base64 图片
      const mimeType = format === 'image/jpeg' ? 'image/jpeg' : format === 'image/webp' ? 'image/webp' : 'image/png';
      const imageData = canvas.toDataURL(mimeType, format === 'image/jpeg' ? quality : undefined);

      images.push(imageData);

      // 记录单页转换时间
      const pageTime = performance.now() - pageStartTime;
      pageRenderTimes.push(pageTime);

      if (verbose) {
        console.log(`[PDF转图片] 第 ${i} 页转换完成，耗时: ${pageTime.toFixed(2)} ms，图片大小: ${(imageData.length / 1024).toFixed(2)} KB`);
      }

      // 清理 Canvas 释放内存
      canvas.width = 0;
      canvas.height = 0;
    }

    const totalTime = performance.now() - startTime;

    if (verbose) {
      console.log(`[PDF转图片] 全部转换完成！总耗时: ${totalTime.toFixed(2)} ms`);
    }

    return {
      images,
      totalPages: numPages,
      pageRenderTimes,
      totalTime,
    };

  } catch (error) {
    console.error('[PDF转图片] 转换失败:', error);
    throw new Error(`PDF 转图片失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
}

/**
 * 将 Blob 转换为 base64
 * 
 * @param blob - 文件 Blob
 * @returns Promise<string> - base64 字符串
 * 
 * @example
 * ```typescript
 * const response = await fetch('/path/to/file.pdf');
 * const blob = await response.blob();
 * const base64 = await blobToBase64(blob);
 * ```
 */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * 将 base64 图片下载为文件
 * 
 * @param base64 - base64 图片字符串
 * @param filename - 下载文件名（不含扩展名）
 * 
 * @example
 * ```typescript
 * const result = await pdfToImages(base64);
 * downloadBase64Image(result.images[0], 'page-1');
 * ```
 */
export function downloadBase64Image(base64: string, filename: string = 'image'): void {
  const link = document.createElement('a');
  link.href = base64;
  link.download = `${filename}.${base64.includes('image/png') ? 'png' : base64.includes('image/jpeg') ? 'jpg' : 'webp'}`;
  link.click();
}

/**
 * 将 PDF 的第一页转换为缩略图
 * 
 * @param pdfBase64 - PDF base64
 * @param maxWidth - 最大宽度，默认 200
 * @param maxHeight - 最大高度，默认 300
 * @returns Promise<string> - 缩略图 base64
 * 
 * @example
 * ```typescript
 * const thumbnail = await pdfToThumbnail(base64, 150, 200);
 * document.getElementById('preview').src = thumbnail;
 * ```
 */
export async function pdfToThumbnail(
  pdfBase64: string,
  maxWidth: number = 200,
  maxHeight: number = 300
): Promise<string> {
  // 先按小比例转换第一页
  const result = await pdfToImages(pdfBase64, { scale: 0.5, verbose: false });
  
  if (result.images.length === 0) {
    throw new Error('PDF 没有页面');
  }

  // 创建缩略图 Canvas
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = result.images[0];
  });

  // 计算缩放比例
  let width = img.width;
  let height = img.height;

  if (width > maxWidth) {
    height = (maxWidth / width) * height;
    width = maxWidth;
  }

  if (height > maxHeight) {
    width = (maxHeight / height) * width;
    height = maxHeight;
  }

  // 绘制缩略图
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (context) {
    context.drawImage(img, 0, 0, width, height);
  }

  return canvas.toDataURL('image/png');
}

/**
 * 完整使用示例
 * 
 * @example
 * ```tsx
 * import { pdfToImages, blobToBase64 } from '@/utils/pdfToImage';
 * 
 * function InvoiceUpload() {
 *   const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
 *     const files = event.target.files;
 *     if (!files || files.length === 0) return;
 * 
 *     const file = files[0];
 *     
 *     // 判断文件类型
 *     const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
 *     
 *     if (isPdf) {
 *       // PDF 文件转换为图片
 *       const base64 = await blobToBase64(file);
 *       const result = await pdfToImages(base64, {
 *         scale: 2,        // 清晰度
 *         format: 'image/png',
 *         verbose: true,   // 打印日志
 *       });
 *       
 *       console.log(`转换成功，共 ${result.totalPages} 页`);
 *       result.images.forEach((img, i) => {
 *         console.log(`第 ${i + 1} 页图片大小: ${img.length} bytes`);
 *       });
 *       
 *       // 上传到服务器
 *       for (let i = 0; i < result.images.length; i++) {
 *         await uploadImage(result.images[i], `page-${i + 1}.png`);
 *       }
 *     } else {
 *       // 图片文件直接使用
 *       const base64 = await blobToBase64(file);
 *       await uploadImage(base64, file.name);
 *     }
 *   };
 * 
 *   return (
 *     <input type="file" accept=".pdf,image/*" onChange={handleFileChange} />
 *   );
 * }
 * ```
 */

// 复制 worker 文件的说明：
// 1. 从 node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs 复制到 public/pdf.worker.mjs
// 2. 或者使用 CDN：https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js
//    然后设置：pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
