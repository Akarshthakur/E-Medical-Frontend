"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Header from "@/components/Header";
import { Field, Problem, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { PAYMENT_ENABLED } from "@/lib/config";
import { dayKey } from "@/lib/format";
import { useLang } from "@/lib/lang";
import { HOME, saveSession } from "@/lib/session";

export default function RegisterPage() {
  const { t } = useLang();
  const router = useRouter();
  const departments = useLoad("/departments");
  const { busy, error, run } = useAction();
  const [form, setForm] = useState({ role: "PATIENT", fullName: "", email: "", phone: "", password: "", dateOfBirth: "", gender: "", bloodGroup: "", departmentId: "", qualification: "", fee: PAYMENT_ENABLED ? "" : "0" });
  // One function updates any field: the input's name says which one
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const save = (e) => {
    e.preventDefault();
    run(async () => {
      const session = await api.post("/auth/register", form);
      saveSession(session);
      router.push(HOME[session.user.role]);
    });
  };
  return (
    <>
      <Header />
      <main className="wrap" style={{ paddingTop: "2.5rem", paddingBottom: "3rem" }}>
        <h1 style={{ marginBottom: "1rem" }}>{t("Create an account")}</h1>
        <form className="narrow" onSubmit={save}>
          <div className="row" role="radiogroup" aria-label={t("I am a")}>
            {[["PATIENT", "I am a patient"], ["DOCTOR", "I am a doctor"]].map(([value, label]) => (
              <label key={value} className="choice"><input type="radio" name="role" value={value} checked={form.role === value} onChange={change} />{t(label)}</label>
            ))}
          </div>
          <Field label={t("Full name")}><input name="fullName" required autoComplete="name" value={form.fullName} onChange={change} /></Field>
          <Field label={t("Email")}><input name="email" type="email" required autoComplete="email" value={form.email} onChange={change} /></Field>
          <Field label={t("Phone (optional)")}><input name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={change} /></Field>
          <Field label={t("Password (at least 8 characters)")}><input name="password" type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={change} /></Field>
          {form.role === "PATIENT" ? (
            <>
              <Field label={t("Date of birth")}><input name="dateOfBirth" type="date" required max={dayKey()} value={form.dateOfBirth} onChange={change} /></Field>
              <Field label={t("Gender")}>
                <select name="gender" value={form.gender} onChange={change}>
                  <option value="">{t("Prefer not to say")}</option>
                  {["Female", "Male", "Other"].map((g) => <option key={g} value={g}>{t(g)}</option>)}
                </select>
              </Field>
              <Field label={t("Blood group")}>
                <select name="bloodGroup" value={form.bloodGroup} onChange={change}>
                  <option value="">{t("I do not know")}</option>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((g) => <option key={g}>{g}</option>)}
                </select>
              </Field>
            </>
          ) : (
            <>
              <div className="note">{t("Patients can find you after the admin verifies your account.")}</div>
              <Field label={t("Department")}>
                <select name="departmentId" required value={form.departmentId} onChange={change}>
                  <option value="">{t("Choose")}</option>
                  {departments.data?.map((d) => <option key={d.id} value={d.id}>{t(d.name)}</option>)}
                </select>
              </Field>
              <Field label={t("Qualification")}><input name="qualification" required placeholder="MBBS, MD" value={form.qualification} onChange={change} /></Field>
              {PAYMENT_ENABLED && <Field label={t("Visit fee (₹)")}><input name="fee" type="number" min="0" required value={form.fee} onChange={change} /></Field>}
            </>
          )}
          <Problem error={error} />
          <button className="btn" disabled={busy}>{t("Create an account")}</button>
        </form>
      </main>
    </>
  );
}
