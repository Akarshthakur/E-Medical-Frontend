"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { Field, Problem, useAction } from "@/components/ui";
import { api } from "@/lib/api";
import { useLang } from "@/lib/lang";
import { getSession, saveSession } from "@/lib/session";

const EMPTY = { currentPassword: "", newPassword: "", again: "" };

export default function AccountPage() {
  const { t } = useLang();
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saved, setSaved] = useState(false);
  const { busy, error, run, setError } = useAction();
  useEffect(() => {
    if (getSession()) setAllowed(true);
    else router.replace("/login");
  }, [router]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const save = (e) => {
    e.preventDefault();
    setSaved(false);
    if (form.newPassword !== form.again) return setError({ message: "The two new passwords are not the same." });
    run(async () => {
      // The old token stops working, so keep the new one
      saveSession(await api.post("/account/password", { currentPassword: form.currentPassword, newPassword: form.newPassword }));
      setForm(EMPTY);
      setSaved(true);
    });
  };
  if (!allowed) return null;
  return (
    <>
      <Header />
      <main className="wrap" style={{ paddingTop: "2.5rem", paddingBottom: "3rem" }}>
        <h1 style={{ marginBottom: "1rem" }}>{t("Change password")}</h1>
        <form className="narrow" onSubmit={save}>
          {saved && <div className="note good" role="status">{t("Your password is changed. Other devices are logged out.")}</div>}
          <Problem error={error} />
          <Field label={t("Current password")}><input name="currentPassword" type="password" required autoComplete="current-password" value={form.currentPassword} onChange={change} /></Field>
          <Field label={t("New password (at least 8 characters)")}><input name="newPassword" type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={form.newPassword} onChange={change} /></Field>
          <Field label={t("New password again")}><input name="again" type="password" required autoComplete="new-password" value={form.again} onChange={change} /></Field>
          <button className="btn" disabled={busy}>{t("Change password")}</button>
        </form>
      </main>
    </>
  );
}
