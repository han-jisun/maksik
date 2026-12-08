import Image from "next/image";
import type { CategoryId } from "@/lib/types";
import styles from "./RecipeImage.module.scss";

const OPTIMIZABLE_URL =
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//i;

interface Props {
  src: string;
  alt: string;
  category?: CategoryId;
  /** 가로:세로 비율 */
  ratio?: "4/3" | "1/1" | "16/9" | "4/5";
  /** LCP/첫 화면 이미지 우선 로드 */
  priority?: boolean;
  /** 숨겨진 다음 카드 등에서도 미리 로드 */
  eager?: boolean;
  /** next/image 반응형 크기 힌트 */
  sizes?: string;
  className?: string;
}

/**
 * 레시피 사진.
 * Supabase Storage 및 내부 경로는 next/image(AVIF/WebP 리사이징)로 최적화하고,
 * 그 외 외부 URL은 <img>로 안전하게 표시합니다.
 */
export default function RecipeImage({
  src,
  alt,
  category,
  ratio = "4/3",
  priority,
  eager,
  sizes = "(max-width: 600px) 100vw, 568px",
  className,
}: Props) {
  const classes = [styles.frame, category ? styles[category] : "", className]
    .filter(Boolean)
    .join(" ");

  const canOptimize =
    Boolean(src) &&
    (OPTIMIZABLE_URL.test(src) ||
      (src.startsWith("/") && !src.startsWith("//") && !src.startsWith("/api/")));

  return (
    <div className={classes} style={{ aspectRatio: ratio }}>
      {src ? (
        canOptimize ? (
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            priority={priority}
            loading={priority || eager ? "eager" : "lazy"}
            className={styles.image}
          />
        ) : (
          <img
            src={src}
            alt={alt}
            className={styles.image}
            loading={priority || eager ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
          />
        )
      ) : (
        <span className={styles.placeholder} role="img" aria-label={alt}>
          <span aria-hidden="true">사진 준비 중</span>
        </span>
      )}
    </div>
  );
}
