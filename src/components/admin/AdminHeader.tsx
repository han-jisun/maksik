"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import styles from "./AdminHeader.module.scss";

export default function AdminHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/admin/login";

  function notifyReset() {
    window.dispatchEvent(new CustomEvent("admin-recipe-reset"));
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link
          href={isLogin ? "/admin/login" : "/admin"}
          className={styles.logo}
          onClick={isLogin ? undefined : notifyReset}
        >
          레시피 관리자
        </Link>
        {isLogin ? null : (
          <nav className={styles.nav}>
            <Link href="/admin" onClick={notifyReset}>
              작성
            </Link>
            <Link href="/admin/list">목록</Link>
            <Link href="/" target="_blank">
              사이트 보기
            </Link>
            <button type="button" onClick={() => void logout()}>
              로그아웃
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
