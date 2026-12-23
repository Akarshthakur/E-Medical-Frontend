"use client";
import { useState } from "react";
import { Field, Load, Problem, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";

const ROLES = { LAB: "Lab staff", PHARMACIST: "Pharmacist", ADMIN: "Admin" };
const EMPTY = { role: "", fullName: "", email: "", phone: "", password: "" };

export default function StaffPage() {
  const staff = useLoad("/admin/staff");
  const [form, setForm] = useState(EMPTY);
  const [added, setAdded] = useState(null);
  const { busy, error, run } = useAction();
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const save = (e) => {
    e.preventDefault();
    // An admin can see and change everything, so ask once more
    if (form.role === "ADMIN" && !window.confirm(`Give ${form.fullName} full admin access?`)) return;
    setAdded(null);
    run(async () => {
      setAdded(await api.post("/admin/staff", form));
      setForm(EMPTY);
      staff.reload();
    });
  };
  return (
    <>
      <h1>Staff accounts</h1>
      <p>Patients and doctors register themselves. Create accounts for lab staff, pharmacists and admins here.</p>
      <section className="scroll">
        <Load from={staff} empty="No staff accounts yet.">
          {(list) => (
            <table style={{ maxWidth: 760 }}>
              <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
              <tbody>{list.map((s) => <tr key={s.id}><td><strong>{s.fullName}</strong></td><td>{s.email}</td><td>{ROLES[s.role]}</td></tr>)}</tbody>
            </table>
          )}
        </Load>
      </section>
      <section>
        <h2>Add a staff account</h2>
        {added && <div className="note good" role="status">Account created for {added.fullName}. They can log in with {added.email} and the password you set.</div>}
        <form className="narrow" onSubmit={save}>
          <Field label="Role">
            <select name="role" required value={form.role} onChange={change}>
              <option value="">Choose</option>
              {Object.entries(ROLES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Field label="Full name"><input name="fullName" required maxLength={160} autoComplete="off" value={form.fullName} onChange={change} /></Field>
          <Field label="Email"><input name="email" type="email" required maxLength={254} autoComplete="off" value={form.email} onChange={change} /></Field>
          <Field label="Phone (optional)"><input name="phone" type="tel" maxLength={32} autoComplete="off" value={form.phone} onChange={change} /></Field>
          <Field label="Password (at least 8 characters)"><input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={form.password} onChange={change} /></Field>
          <Problem error={error} />
          <button className="btn" disabled={busy}>Create account</button>
        </form>
      </section>
    </>
  );
}
