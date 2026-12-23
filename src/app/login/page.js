"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Header from "@/components/Header";
import { Field, Problem, useAction } from "@/components/ui";
import { api } from "@/lib/api";
import { DEMO_MODE } from "@/lib/config";
import { useLang } from "@/lib/lang";
import { HOME, saveSession } from "@/lib/session";

const DEMO_USERS = [
  ["Patient", "patient@demo.in"], ["Doctor", "doctor@demo.in"], ["Lab staff", "lab@demo.in"],
  ["Pharmacist", "pharmacy@demo.in"], ["Admin", "admin@demo.in"],
];

export default function LoginPage() {
  const { t } = useLang();
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const { busy, error, run } = useAction();

  const logIn = (details) =>
    run(async () => {
      const session = await api.post("/auth/login", details);
      saveSession(session);
      router.push(HOME[session.user.role]);
    });
  const resetDemo = async () => {
    if (!window.confirm(t("Delete all demo changes and start again?"))) return;
    const [{ deleteDb }, { clearFiles }] = await Promise.all([import("@/lib/demo/db"), import("@/lib/demo/files")]);
    deleteDb();
    await clearFiles();
    window.location.reload();
  };
  return (
    <>
      <Header />
      <main className="wrap two" style={{ paddingTop: "2.5rem", paddingBottom: "3rem" }}>
        <form onSubmit={(e) => { e.preventDefault(); logIn(form); }}>
          <h1 style={{ marginBottom: "1.25rem" }}>{t("Log in")}</h1>
          <Problem error={error} />
          <Field label={t("Email")}><input type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label={t("Password")}><input type="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <button className="btn" disabled={busy}>{t("Log in")}</button>
          <p style={{ marginTop: "1rem" }}>{t("New here?")} <Link href="/register">{t("Create an account")}</Link></p>
        </form>
        {DEMO_MODE && (
          <section>
            <h2>{t("Try the demo")}</h2>
            <p>{t("Open two tabs, one as Patient and one as Doctor, to see the queue move.")}</p>
            <div className="row">
              {DEMO_USERS.map(([label, email]) => (
                <button key={email} className="btn plain" disabled={busy} onClick={() => logIn({ email, password: "demo1234" })}>{t(label)}</button>
              ))}
            </div>
            <button className="link" onClick={resetDemo}>{t("Reset demo data")}</button>
          </section>
        )}
      </main>
    </>
  );
}
