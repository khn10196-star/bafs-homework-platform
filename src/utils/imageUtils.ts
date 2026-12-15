export interface CompressedImage {
  dataUrl: string;      // Compact storage copy for RTDB (1280px, quality 0.78)
  base64: string;
  mimeType: string;
  sizeKB: number;
  aiDataUrl?: string;   // High-resolution Vision copy for on-device AI OCR (2048px, quality 0.88)
  aiBase64?: string;
  aiSizeKB?: number;
}

function renderResizedJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number,
  isEn: boolean
): { dataUrl: string; base64: string; mimeType: string; sizeKB: number } {
  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error(
      isEn ? 'Browser does not support image compression' : '瀏覽器不支援圖像壓縮'
    );
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const mimeType = 'image/jpeg';
  const dataUrl = canvas.toDataURL(mimeType, quality);
  const base64 = dataUrl.split(',')[1] || '';
  const sizeKB = Math.round((base64.length * 3) / 4 / 1024);
  return { dataUrl, base64, mimeType, sizeKB };
}

/**
 * Dual-resolution Canvas compressor:
 * - Storage copy (1280px, quality 0.78): fits comfortably in Firebase RTDB (Spark free tier)
 * - AI Vision copy (up to 2048px, quality 0.88, never upscaled): sharp handwriting OCR for small dates/figures
 */
export async function compressHomeworkImage(
  file: File,
  maxDimension = 1280,
  quality = 0.78,
  isEn = false
): Promise<CompressedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error(isEn ? 'Unable to read image file' : '無法讀取相片檔案'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () =>
        reject(new Error(isEn ? 'Unsupported image format' : '相片格式不受支援'));
      img.onload = () => {
        try {
          const storageCopy = renderResizedJpeg(img, maxDimension, quality, isEn);
          const aiCopy = renderResizedJpeg(img, 2048, 0.88, isEn);
          resolve({
            dataUrl: storageCopy.dataUrl,
            base64: storageCopy.base64,
            mimeType: storageCopy.mimeType,
            sizeKB: storageCopy.sizeKB,
            aiDataUrl: aiCopy.dataUrl,
            aiBase64: aiCopy.base64,
            aiSizeKB: aiCopy.sizeKB,
          });
        } catch (err) {
          reject(err);
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Converts stored data URLs from Firebase RTDB back into CompressedImage objects
 * so the teacher dashboard can run/re-run high-precision AI grading on any stored submission.
 */
export function dataUrlsToCompressedImages(urls: string[]): CompressedImage[] {
  const results: CompressedImage[] = [];
  for (const rawUrl of urls) {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) continue;
    const match = rawUrl.match(/^data:([^;]+);base64,([\s\S]+)$/);
    if (match) {
      const mimeType = match[1] || 'image/jpeg';
      const base64 = match[2].trim();
      const sizeKB = Math.round((base64.length * 3) / 4 / 1024);
      results.push({
        dataUrl: rawUrl,
        base64,
        mimeType,
        sizeKB,
        aiDataUrl: rawUrl,
        aiBase64: base64,
        aiSizeKB: sizeKB,
      });
    } else if (/^https?:\/\//i.test(rawUrl)) {
      results.push({
        dataUrl: rawUrl,
        base64: '',
        mimeType: 'image/jpeg',
        sizeKB: 0,
        aiDataUrl: rawUrl,
        aiBase64: '',
        aiSizeKB: 0,
      });
    }
  }
  return results;
}
