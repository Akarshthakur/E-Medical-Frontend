"use client";
import { useState } from "react";
import ResetPassword from "@/components/ResetPassword";
import { Field, Load, Problem, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { getSession } from "@/lib/session";

const ROLES = { LAB: "Lab staff", PHARMACIST: "Pharmacist", ADMIN: "Admin" };
const EMPTY = { role: "", fullName: "", email: "", phone: "", password: "" };

export default function StaffPage() {
  const staff = useLoad("/admin/staff");
  const [form, setForm] = useState(EMPTY);
  const [added, setAdded] = useState(null);
  const [reset, setReset] = useState(null);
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
  const me = getSession()?.user.id;
  const setEnabled = (s, enabled) => {
    if (!enabled && !window.confirm(`Disable ${s.fullName}? They are logged out at once and cannot log in again until you enable them.`)) return;
    setAdded(null);
    run(async () => { await api.patch(`/admin/users/${s.id}/enabled`, { enabled }); staff.reload(); });
  };
  return (
    <>
      <h1>Staff accounts</h1>
      <p>Patients and doctors register themselves. Create accounts for lab staff, pharmacists and admins here.</p>
      <Problem error={error} />
      {reset && <div className="note good" role="status">New password saved for {reset}. Tell them the password in person or by phone.</div>}
      <section className="scroll">
        <Load from={staff} empty="No staff accounts yet.">
          {(list) => (
            <table style={{ maxWidth: 960 }}>
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th><span hidden>Actions</span></th></tr></thead>
              <tbody>{list.map((s) => <tr key={s.id}><td><strong>{s.fullName}</strong></td><td>{s.email}</td><td>{ROLES[s.role]}</td>
                <td><span className={`status ${s.enabled ? "green" : "red"}`}>{s.enabled ? "Active" : "Disabled"}</span></td>
                <td>{s.id === me ? <span className="quiet">You</span> : <div className="row" style={{ flexWrap: "nowrap" }}><button className="btn plain" disabled={busy} onClick={() => setEnabled(s, !s.enabled)}>{s.enabled ? "Disable" : "Enable"}</button><ResetPassword userId={s.id} name={s.fullName} email={s.email} onDone={setReset} /></div>}</td></tr>)}</tbody>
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
          <button className="btn" disabled={busy}>Create account</button>
        </form>
      </section>
    </>
  );
}
