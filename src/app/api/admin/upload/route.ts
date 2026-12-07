import { guardAdmin } from "@/lib/auth";
import { uploadRecipeImage } from "@/lib/storage";

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

interface DetectedFormat {
  mime: string;
  ext: string;
}

const MIME_MAP: Record<string, DetectedFormat> = {
  "image/jpeg": { mime: "image/jpeg", ext: "jpg" },
  "image/jpg": { mime: "image/jpeg", ext: "jpg" },
  "image/pjpeg": { mime: "image/jpeg", ext: "jpg" },
  "image/png": { mime: "image/png", ext: "png" },
  "image/webp": { mime: "image/webp", ext: "webp" },
  "image/gif": { mime: "image/gif", ext: "gif" },
  "image/avif": { mime: "image/avif", ext: "avif" },
};

const EXT_MAP: Record<string, DetectedFormat> = {
  jpg: { mime: "image/jpeg", ext: "jpg" },
  jpeg: { mime: "image/jpeg", ext: "jpg" },
  png: { mime: "image/png", ext: "png" },
  webp: { mime: "image/webp", ext: "webp" },
  gif: { mime: "image/gif", ext: "gif" },
  avif: { mime: "image/avif", ext: "avif" },
};

/** 파일 헤더 매직 바이트로 실제 이미지 포맷을 판별합니다 (모바일 빈 MIME 대응). */
function detectFromMagicBytes(buf: Buffer): DetectedFormat | "heic" | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { mime: "image/png", ext: "png" };
  }
  if (buf.subarray(0, 4).toString("ascii") === "GIF8") {
    return { mime: "image/gif", ext: "gif" };
  }
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii").toLowerCase();
    if (brand === "avif" || brand === "avis") {
      return { mime: "image/avif", ext: "avif" };
    }
    if (["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(brand)) {
      return "heic";
    }
  }
  return null;
}

/** 관리자 이미지 파일 업로드 (Supabase Storage 저장 후 공개 URL 반환) */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { error: "업로드 형식이 올바르지 않습니다." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json(
      { error: "이미지 파일을 선택해 주세요." },
      { status: 400 },
    );
  }

  if (file.size > MAX_SIZE_BYTES) {
    return Response.json(
      { error: "이미지 크기는 10MB 이하만 가능합니다." },
      { status: 400 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const rawMime = file.type.toLowerCase().trim();
  const magic = detectFromMagicBytes(buffer);

  if (
    magic === "heic" ||
    rawMime === "image/heic" ||
    rawMime === "image/heif" ||
    /\.hei[cf]$/i.test(file.name)
  ) {
    return Response.json(
      {
        error:
          "HEIC 형식 사진은 현재 브라우저에서 자동 변환되지 않았습니다. Safari/Chrome 최신 버전에서 시도하거나 JPG/PNG로 올려 주세요.",
      },
      { status: 400 },
    );
  }

  const fileExt = file.name.split(".").pop()?.toLowerCase() ?? "";
  const format =
    (magic && typeof magic === "object" ? magic : null) ??
    MIME_MAP[rawMime] ??
    EXT_MAP[fileExt] ??
    null;

  if (!format) {
    return Response.json(
      { error: "JPG, PNG, WEBP, GIF, AVIF 이미지만 업로드할 수 있습니다." },
      { status: 400 },
    );
  }

  try {
    const url = await uploadRecipeImage(buffer, format.mime, format.ext);
    return Response.json({ url }, { status: 201 });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "이미지 업로드에 실패했습니다.",
      },
      { status: 500 },
    );
  }
}
