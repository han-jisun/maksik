const MAX_DIMENSION = 1600;
const TARGET_MAX_BYTES = 3.8 * 1024 * 1024; // Vercel 4.5MB 요청 제한 여유 확보
const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|avif|heic|heif)$/i;

/** 모바일 브라우저에서 file.type 이 비어 있는 경우까지 포함해 이미지 파일인지 판별합니다. */
export function isImageFile(file: File): boolean {
  if (file.type.startsWith("image/")) return true;
  if (!file.type && IMAGE_EXT_REGEX.test(file.name)) return true;
  return false;
}

function loadViaImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("이미지 디코딩에 실패했습니다."));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function replaceExt(filename: string, ext: string): string {
  const base = filename.replace(/\.[^.]+$/, "") || "photo";
  return `${base}.${ext}`;
}

/**
 * 업로드 전 브라우저에서 이미지를 최적 크기(최대 1600px)와 용량(3.8MB 이하)으로 변환합니다.
 * - 핸드폰 고화소 사진(5~15MB)을 ~300KB~1MB 수준으로 압축해 서버 용량 제한 오류를 방지합니다.
 * - iOS HEIC/HEIF 및 EXIF 회전 정보를 표준 JPEG 로 정규화합니다.
 */
export async function prepareImageForUpload(file: File): Promise<File> {
  // 움직이는 GIF 는 용량이 작으면 애니메이션을 유지하기 위해 그대로 보냅니다.
  if (file.type === "image/gif" && file.size <= TARGET_MAX_BYTES) {
    return file;
  }

  let source: ImageBitmap | HTMLImageElement;
  let width: number;
  let height: number;
  let closeBitmap: (() => void) | null = null;

  try {
    if (typeof createImageBitmap === "function") {
      try {
        const bitmap = await createImageBitmap(file);
        source = bitmap;
        width = bitmap.width;
        height = bitmap.height;
        closeBitmap = () => bitmap.close();
      } catch {
        const img = await loadViaImageElement(file);
        source = img;
        width = img.naturalWidth;
        height = img.naturalHeight;
      }
    } else {
      const img = await loadViaImageElement(file);
      source = img;
      width = img.naturalWidth;
      height = img.naturalHeight;
    }
  } catch {
    // 브라우저가 디코딩하지 못하는 포맷이면 서버에서 안내하도록 원본을 그대로 넘깁니다.
    return file;
  }

  try {
    if (!width || !height) return file;

    // 이미 충분히 작은 PNG/WEBP 이고 표준 타입이면 원본 품질을 그대로 유지합니다.
    const isStandardSmall =
      (file.type === "image/png" || file.type === "image/webp") &&
      file.size <= 2 * 1024 * 1024 &&
      width <= MAX_DIMENSION &&
      height <= MAX_DIMENSION;
    if (isStandardSmall) {
      return file;
    }

    const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    // 투명 배경 PNG 가 JPEG 로 바뀔 때 검게 변하지 않도록 크림/흰 배경을 채웁니다.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(source, 0, 0, targetW, targetH);

    let blob = await canvasToBlob(canvas, "image/jpeg", 0.85);
    if (blob && blob.size > TARGET_MAX_BYTES) {
      blob = await canvasToBlob(canvas, "image/jpeg", 0.7);
    }
    if (!blob) return file;

    return new File([blob], replaceExt(file.name, "jpg"), {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } finally {
    closeBitmap?.();
  }
}
