const TARGET_MAX_BYTES = 950 * 1024; // 1MB 미만 보장 (여유분 확보)
const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|avif|heic|heif)$/i;

/** 단계별 리사이즈·품질 프리셋: 1MB 미만이 될 때까지 순차 적용 */
const COMPRESSION_STEPS: Array<{ maxDim: number; quality: number }> = [
  { maxDim: 1440, quality: 0.84 },
  { maxDim: 1440, quality: 0.72 },
  { maxDim: 1200, quality: 0.72 },
  { maxDim: 1200, quality: 0.58 },
  { maxDim: 960, quality: 0.65 },
  { maxDim: 800, quality: 0.55 },
  { maxDim: 640, quality: 0.5 },
];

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
 * 업로드 전 브라우저에서 이미지를 1MB 아래(최대 ~950KB)의 JPEG 로 자동 변환합니다.
 * - 핸드폰 고화소 사진(HEIC/JPEG/PNG 5~20MB)을 1MB 미만으로 압축하고 EXIF 회전을 정규화합니다.
 * - 모바일 Safari 메모리 한도를 넘지 않도록 사용이 끝난 비트맵·캔버스를 즉시 해제합니다.
 */
export async function prepareImageForUpload(file: File): Promise<File> {
  // 움직이는 GIF 가 이미 1MB 아래면 애니메이션 유지를 위해 그대로 보냅니다.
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
    // 브라우저가 디코딩하지 못하는 포맷이면 서버에서 명확히 안내하도록 원본 반환
    return file;
  }

  const canvas = document.createElement("canvas");
  try {
    if (!width || !height) return file;

    // 이미 1MB 미만이고 표준 웹 포맷(JPEG/PNG/WEBP)이며 크기도 적당하면 그대로 유지합니다.
    const isStandardWeb =
      file.type === "image/jpeg" ||
      file.type === "image/png" ||
      file.type === "image/webp";
    if (
      isStandardWeb &&
      file.size <= TARGET_MAX_BYTES &&
      Math.max(width, height) <= 1440
    ) {
      return file;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    let lastBlob: Blob | null = null;
    let drawnMaxDim = -1;

    for (const step of COMPRESSION_STEPS) {
      const scale = Math.min(1, step.maxDim / Math.max(width, height));
      const targetW = Math.max(1, Math.round(width * scale));
      const targetH = Math.max(1, Math.round(height * scale));

      if (drawnMaxDim !== step.maxDim) {
        canvas.width = targetW;
        canvas.height = targetH;
        // 투명 배경 PNG 가 JPEG 로 바뀔 때 검게 변하지 않도록 흰 배경을 채웁니다.
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(source, 0, 0, targetW, targetH);
        drawnMaxDim = step.maxDim;
      }

      const blob = await canvasToBlob(canvas, "image/jpeg", step.quality);
      if (!blob) continue;
      lastBlob = blob;

      if (blob.size <= TARGET_MAX_BYTES) {
        return new File([blob], replaceExt(file.name, "jpg"), {
          type: "image/jpeg",
          lastModified: Date.now(),
        });
      }
    }

    if (lastBlob) {
      return new File([lastBlob], replaceExt(file.name, "jpg"), {
        type: "image/jpeg",
        lastModified: Date.now(),
      });
    }
    return file;
  } finally {
    // iOS Safari 연속 업로드 시 캔버스/비트맵 메모리 누적 방지
    canvas.width = 0;
    canvas.height = 0;
    closeBitmap?.();
  }
}
