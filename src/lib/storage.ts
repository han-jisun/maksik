import { randomUUID } from "node:crypto";
import { getSupabase } from "./supabase";

export const RECIPE_IMAGES_BUCKET =
  process.env.SUPABASE_STORAGE_BUCKET ?? "recipe-images";

async function createBucketIfMissing(): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.storage.createBucket(RECIPE_IMAGES_BUCKET, {
    public: true,
    fileSizeLimit: 15 * 1024 * 1024,
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "image/avif",
    ],
  });

  if (error && !/already exists|duplicate/i.test(error.message)) {
    throw new Error(`스토리지 버킷 준비 실패: ${error.message}`);
  }
}

export function getPublicImageUrl(filename: string): string {
  const { data } = getSupabase()
    .storage.from(RECIPE_IMAGES_BUCKET)
    .getPublicUrl(filename);
  return data.publicUrl;
}

/** 이미지를 Supabase Storage 공개 버킷에 업로드하고 영구 공개 URL을 반환합니다. */
export async function uploadRecipeImage(
  buffer: Buffer,
  contentType: string,
  ext: string,
  fixedFilename?: string,
): Promise<string> {
  const filename = fixedFilename ?? `${randomUUID()}.${ext}`;
  const bucket = getSupabase().storage.from(RECIPE_IMAGES_BUCKET);

  const attemptUpload = () =>
    bucket.upload(filename, buffer, {
      contentType,
      cacheControl: "31536000",
      upsert: true,
    });

  let { error } = await attemptUpload();

  // 버킷이 아직 없을 때만 자동 생성 후 1회 재시도합니다.
  if (error && /bucket not found/i.test(error.message)) {
    await createBucketIfMissing();
    ({ error } = await attemptUpload());
  }

  if (error) {
    throw new Error(`이미지 업로드 실패: ${error.message}`);
  }

  return getPublicImageUrl(filename);
}
