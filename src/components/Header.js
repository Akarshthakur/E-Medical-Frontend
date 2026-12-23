"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DEMO_MODE, HOSPITAL_NAME } from "@/lib/config";
import { useLang } from "@/lib/lang";
import { HOME, clearSession, getSession } from "@/lib/session";

export default function Header({ showLanguage = true }) {
  const router = useRouter();
  const { t, lang, setLang } = useLang();
  const [user, setUser] = useState(null);
  // sessionStorage exists only in the browser, so read it after the page loads
  useEffect(() => setUser(getSession()?.user ?? null), []);

  const logOut = () => {
    clearSession();
    setUser(null);
    router.push("/login");
  };
  return (
    <>
      {DEMO_MODE && <div className="demo"><div className="wrap">{t("Demo mode: all people and records are made up. Do not enter real medical details.")}</div></div>}
      <header className="top">
        <div className="wrap">
          <Link className="brand" href="/">{HOSPITAL_NAME}</Link>
          <nav aria-label="Main">
            <Link href="/blood">{t("Blood availability")}</Link>
            {showLanguage && (
              <button className="link" lang={lang === "en" ? "hi" : "en"} onClick={() => setLang(lang === "en" ? "hi" : "en")}>
                {lang === "en" ? "हिन्दी" : "English"}
              </button>
            )}
            {user ? (
              <>
                <Link href={HOME[user.role]}>{user.fullName}</Link>
                <Link href="/account">{t("Change password")}</Link>
                <button className="link" onClick={logOut}>{t("Log out")}</button>
              </>
            ) : (
              <Link className="btn plain" href="/login">{t("Log in")}</Link>
            )}
          </nav>
        </div>
      </header>
    </>
  );
}
