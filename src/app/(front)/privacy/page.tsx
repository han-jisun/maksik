import type { Metadata } from "next";
import HomeLink from "@/components/common/HomeLink";
import styles from "@/components/common/Prose.module.scss";
import { CONTACT_EMAIL, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: `${SITE_NAME}의 개인정보처리방침 및 쿠키·광고 안내입니다.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <HomeLink />
      <article className={styles.article}>
        <p className={styles.eyebrow}>Privacy Policy</p>
        <h1 className={styles.title}>개인정보처리방침</h1>

        <section className={styles.section}>
          <h2>1. 개인정보의 수집 및 이용 목적</h2>
          <p>
            <strong>{SITE_NAME}</strong>({SITE_URL})는 별도의 회원가입이나 로그인
            절차 없이 누구나 자유롭게 레시피를 열람할 수 있으며, 이용자의 이름·
            전화번호 등 개인을 직접 식별할 수 있는 정보를 수집하지 않습니다.
          </p>
          <p>
            다만 이용자가 이메일을 통해 직접 문의를 보내는 경우, 문의 확인 및
            답변 전달 목적으로만 이메일 주소와 문의 내용을 이용하며 목적 달성 후
            지체 없이 파기합니다.
          </p>
        </section>

        <section className={styles.section}>
          <h2>2. 쿠키(Cookie) 및 방문 통계(Google Analytics)</h2>
          <p>
            본 사이트는 서비스 이용 현황 분석과 콘텐츠 품질 개선을 위해{" "}
            <strong>Google Analytics 4(GA4)</strong>를 사용합니다. Google
            Analytics는 쿠키를 사용하여 익명화된 방문 기록(페이지 조회, 체류
            시간, 기기 유형 등)을 수집합니다.
          </p>
          <ul>
            <li>
              이용자는 웹 브라우저 설정을 통해 쿠키 저장을 거부하거나 삭제할 수
              있습니다.
            </li>
            <li>
              Google Analytics의 데이터 수집을 원하지 않는 경우{" "}
              <a
                href="https://tools.google.com/dlpage/gaoptout"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google 애널리틱스 차단 브라우저 부가기능
              </a>
              을 통해 수집을 차단할 수 있습니다.
            </li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2>3. 제3자 광고 게재 (Google AdSense)</h2>
          <p>
            본 사이트는 <strong>Google 애드센스(AdSense)</strong>를 통해 광고를
            게재할 수 있습니다. Google을 포함한 제3자 광고 사업자는 쿠키를
            사용하여 이용자의 본 사이트 및 다른 웹사이트 이전 방문 기록을 기반으로
            맞춤형 광고를 제공할 수 있습니다.
          </p>
          <ul>
            <li>
              Google의 광고 쿠키 사용으로 Google 및 파트너는 이용자의 방문 기록에
              기반한 광고를 게재할 수 있습니다.
            </li>
            <li>
              이용자는{" "}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google 광고 설정
              </a>
              에서 맞춤형 광고를 해제할 수 있으며,{" "}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
              >
                aboutads.info
              </a>
              에서도 제3자 공급업체의 맞춤형 광고 쿠키 사용을 해제할 수 있습니다.
            </li>
          </ul>
        </section>

        <section className={styles.section}>
          <h2>4. 제휴 링크 안내</h2>
          <p>
            일부 레시피 페이지에는 요리에 사용된 재료나 조리 도구를 안내하기 위해
            쿠팡 파트너스 등 제휴 링크가 포함될 수 있으며, 해당 링크를 통한 구매
            시 일정액의 수수료를 제공받을 수 있습니다. 외부 쇼핑몰로 이동한 이후의
            개인정보 처리는 해당 사이트의 개인정보처리방침을 따릅니다.
          </p>
        </section>

        <section className={styles.section}>
          <h2>5. 개인정보 보호 문의처</h2>
          <p>
            본 개인정보처리방침 또는 사이트 이용과 관련한 문의는 아래 이메일로
            연락해 주세요.
          </p>
          <p>
            운영자 이메일:{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
        </section>

        <p className={styles.meta}>시행일: 2026년 12월 21일</p>
      </article>
    </>
  );
}
