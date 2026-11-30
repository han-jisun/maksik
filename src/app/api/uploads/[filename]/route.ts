import { getPublicImageUrl } from "@/lib/storage";

const SAFE_FILENAME = /^[0-9a-f-]+\.(jpg|png|webp|gif|avif)$/;

type Context = { params: Promise<{ filename: string }> };

/** 기존 /api/uploads/:filename 경로로 들어온 요청을 Supabase Storage 공개 URL로 리다이렉트합니다. */
export async function GET(_request: Request, { params }: Context) {
  const { filename } = await params;
  if (!SAFE_FILENAME.test(filename)) {
    return new Response("Not Found", { status: 404 });
  }

  return Response.redirect(getPublicImageUrl(filename), 302);
}
