export interface CompressedImage {
  dataUrl: string;
  base64: string;
  mimeType: string;
  sizeKB: number;
}

/**
 * Compresses mobile/iPad camera photos on-device using Canvas so multi-page
 * handwritten BAFS worksheets upload fast and fit comfortably inside RTDB
 * (Spark free tier) while keeping handwriting crisp.
 */
export async function compressHomeworkImage(
  file: File,
  maxDimension = 1100,
  quality = 0.72,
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
          reject(
            new Error(
              isEn
                ? 'Browser does not support image compression'
                : '瀏覽器不支援圖像壓縮'
            )
          );
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const mimeType = 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, quality);
        const base64 = dataUrl.split(',')[1] || '';
        const sizeKB = Math.round((base64.length * 3) / 4 / 1024);
        resolve({ dataUrl, base64, mimeType, sizeKB });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
