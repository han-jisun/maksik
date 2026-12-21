import type { Metadata } from "next";
import Link from "next/link";
import HomeLink from "@/components/common/HomeLink";
import styles from "@/components/common/Prose.module.scss";
import { CATEGORIES } from "@/lib/categories";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "소개 및 문의",
  description: `${SITE_NAME} 소개 및 운영자 문의 안내입니다.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <HomeLink />
      <article className={styles.article}>
        <p className={styles.eyebrow}>About</p>
        <h1 className={styles.title}>{SITE_NAME} 소개</h1>

        <section className={styles.section}>
          <h2>직접 만들어 먹은 한 끼의 기록</h2>
          <p>
            <strong>{SITE_NAME}</strong>는 퇴근 후 막간을 이용해 직접 요리하고
            맛본 집밥 레시피를 차곡차곡 기록하는 개인 요리책 아카이브입니다.
          </p>
          <p>
            복잡한 과정이나 구하기 어려운 재료는 덜어내고, 자취생과 직장인도
            주방에서 휴대폰 화면을 넘겨 보며 바로 따라 할 수 있도록 단계별 사진과
            핵심 팁을 정리하고 있습니다.
          </p>
        </section>

        <section className={styles.section}>
          <h2>카테고리 안내</h2>
          <ul>
            {CATEGORIES.map((category) => (
              <li key={category.id}>
                <Link href={`/category/${category.id}`}>
                  <strong>{category.label}</strong>
                </Link>
                : {category.description}
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.section}>
          <h2>문의 및 연락처</h2>
          <p>
            레시피 내용에 대한 질문, 오타·수정 제보, 저작권 또는 기타 문의 사항은
            아래 이메일로 연락해 주세요.
          </p>
          <p>
            이메일:{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
        </section>
      </article>
    </>
  );
}
