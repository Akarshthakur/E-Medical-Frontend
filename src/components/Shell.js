"use client";
// The frame around every page after login: checks the role and shows the menu.
// Hiding a page here is only for convenience. The server must check the role too.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/lang";
import { HOME, getSession } from "@/lib/session";
import Header from "./Header";

export default function Shell({ role, menu, children }) {
  const { t } = useLang();
  const path = usePathname();
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const user = getSession()?.user;
    if (!user) router.replace("/login");
    else if (user.role !== role) router.replace(HOME[user.role]);
    else setAllowed(true);
  }, [role, router, path]);

  if (!allowed) return null;
  return (
    <>
      <Header showLanguage={role === "PATIENT"} />
      <div className="shell">
        <nav className="side" aria-label="Pages">
          {menu.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{t(label)}</Link>
          ))}
        </nav>
        <main className="work">{children}</main>
      </div>
    </>
  );
}
