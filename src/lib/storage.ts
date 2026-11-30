import { randomUUID } from "node:crypto";
import { getSupabase } from "./supabase";

export const RECIPE_IMAGES_BUCKET =
  process.env.SUPABASE_STORAGE_BUCKET ?? "recipe-images";

let bucketReadyPromise: Promise<void> | null = null;

async function ensureBucket(): Promise<void> {
  if (bucketReadyPromise) return bucketReadyPromise;

  bucketReadyPromise = (async () => {
    const supabase = getSupabase();
    const { error } = await supabase.storage.createBucket(
      RECIPE_IMAGES_BUCKET,
      {
        public: true,
        fileSizeLimit: 15 * 1024 * 1024,
        allowedMimeTypes: [
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/gif",
          "image/avif",
        ],
      },
    );

    // 이미 버킷이 있으면 정상 진행합니다.
    if (error && !/already exists|duplicate/i.test(error.message)) {
      bucketReadyPromise = null;
      throw new Error(`스토리지 버킷 준비 실패: ${error.message}`);
    }
  })();

  return bucketReadyPromise;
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
  await ensureBucket();

  const filename = fixedFilename ?? `${randomUUID()}.${ext}`;
  const { error } = await getSupabase()
    .storage.from(RECIPE_IMAGES_BUCKET)
    .upload(filename, buffer, {
      contentType,
      cacheControl: "31536000",
      upsert: true,
    });

  if (error) {
    throw new Error(`이미지 업로드 실패: ${error.message}`);
  }

  return getPublicImageUrl(filename);
}
