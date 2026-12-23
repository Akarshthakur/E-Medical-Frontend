"use client";
import { useState } from "react";
import ResetPassword from "@/components/ResetPassword";
import { Field, Load, Problem, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { PAYMENT_ENABLED } from "@/lib/config";
import { money } from "@/lib/format";

export default function AdminDoctors() {
  const doctors = useLoad("/admin/doctors");
  const departments = useLoad("/departments");
  const [name, setName] = useState("");
  const [reset, setReset] = useState(null);
  const { busy, error, run } = useAction();
  const verify = (d) => window.confirm(`Have you checked the licence of ${d.fullName}?`) && run(async () => { await api.patch(`/admin/doctors/${d.id}/verify`); doctors.reload(); });
  const setEnabled = (d, enabled) => {
    if (!enabled && !window.confirm(`Disable ${d.fullName}? They are logged out at once and patients cannot book them. Visits that are already booked stay, so please contact those patients.`)) return;
    run(async () => { await api.patch(`/admin/users/${d.userId}/enabled`, { enabled }); doctors.reload(); });
  };
  const add = (e) => { e.preventDefault(); run(async () => { await api.post("/admin/departments", { name }); setName(""); departments.reload(); }); };
  return (
    <>
      <h1>Doctors and departments</h1>
      <Problem error={error} />
      {reset && <div className="note good" role="status">New password saved for {reset}. Tell them the password in person or by phone.</div>}
      <section className="scroll">
        <table>
          <thead><tr><th>Doctor</th><th>Department</th>{PAYMENT_ENABLED && <th>Fee</th>}<th>Status</th><th><span hidden>Actions</span></th></tr></thead>
          <tbody>
            {[...(doctors.data || [])].sort((a, b) => a.verified - b.verified).map((d) => (
              <tr key={d.id}><td><strong>{d.fullName}</strong>, {d.qualification}<br /><span className="quiet small">{d.email}</span></td><td>{d.department}</td>{PAYMENT_ENABLED && <td>{money(d.fee)}</td>}
                <td>{!d.enabled ? <span className="status red">Disabled</span> : d.verified ? <span className="status green">Verified</span> : <button className="btn" disabled={busy} onClick={() => verify(d)}>Verify</button>}</td>
                <td><div className="row" style={{ flexWrap: "nowrap" }}><button className="btn plain" disabled={busy} onClick={() => setEnabled(d, !d.enabled)}>{d.enabled ? "Disable" : "Enable"}</button><ResetPassword userId={d.userId} name={d.fullName} email={d.email} onDone={setReset} /></div></td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h2>Departments</h2>
        <Load from={departments}>{(list) => <ul className="dept" style={{ maxWidth: 640 }}>{list.map((d) => <li key={d.id}>{d.name}</li>)}</ul>}</Load>
        <form className="row end" onSubmit={add} style={{ marginTop: "1rem" }}><Field label="New department"><input required value={name} onChange={(e) => setName(e.target.value)} /></Field><button className="btn plain" disabled={busy}>Add department</button></form>
      </section>
    </>
  );
}
