"use client";
import { useState } from "react";
import { Field, Load, Problem, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { showDate, showTime } from "@/lib/format";

const when = (time) => `${showDate(time)}, ${showTime(time)}`;
// Ward by ward, and bed 2 before bed 10
const inOrder = (beds) => [...beds].sort((a, b) => a.ward.localeCompare(b.ward) || a.bedNo.localeCompare(b.bedNo, "en", { numeric: true }));

export default function BedsPage() {
  const beds = useLoad("/admin/beds", 30000);
  const discharged = useLoad("/admin/admissions/discharged");
  const [done, setDone] = useState(null);
  const { busy, error, run } = useAction();

  const change = (work, message) => {
    setDone(null);
    run(async () => {
      try {
        await work();
        setDone(message);
      } finally {
        beds.reload(); // after an error too: another admin may have changed the bed
        discharged.reload();
      }
    });
  };
  const discharge = ({ admission: a, ward, bedNo }) => {
    if (!window.confirm(`Discharge ${a.patientName} (${a.uhid}) from ${ward}, bed ${bedNo}?`)) return;
    change(() => api.post(`/admin/admissions/${a.id}/discharge`), `${a.patientName} is discharged. ${ward}, bed ${bedNo} is free.`);
  };
  const setInService = (bed, inService) =>
    change(() => api.patch(`/admin/beds/${bed.id}/in-service`, { inService }), `${bed.ward}, bed ${bed.bedNo} is ${inService ? "back in use" : "out of use"}.`);

  return (
    <>
      <h1>Ward beds</h1>
      <Problem error={error} />
      {done && <div className="note good" role="status">{done}</div>}
      <Load from={beds} empty="No beds yet. Add the first bed below.">
        {(list) => {
          const taken = list.filter((b) => b.admission).length;
          const free = list.filter((b) => !b.admission && b.inService).length;
          return (
            <>
              <dl className="facts big">
                <div><dt>Free beds</dt><dd>{free}</dd></div>
                <div><dt>Patients in bed</dt><dd>{taken}</dd></div>
                <div><dt>Out of use</dt><dd>{list.length - taken - free}</dd></div>
              </dl>
              <section className="scroll">
                <table>
                  <thead><tr><th>Ward</th><th>Bed</th><th>Status</th><th>Patient</th><th><span hidden>Actions</span></th></tr></thead>
                  <tbody>
                    {inOrder(list).map((b) => (
                      <tr key={b.id}>
                        <td><strong>{b.ward}</strong></td><td className="num">{b.bedNo}</td>
                        <td>{b.admission ? <span className="status yellow">Occupied</span> : b.inService ? <span className="status green">Free</span> : <span className="status red">Out of use</span>}</td>
                        <td>{b.admission ? <><strong>{b.admission.patientName}</strong>, {b.admission.uhid}<br />{b.admission.reason}<br /><span className="quiet small">{b.admission.doctorName}, since {when(b.admission.admittedAt)}</span></> : "–"}</td>
                        <td>{b.admission
                          ? <button className="btn plain" disabled={busy} onClick={() => discharge(b)}>Discharge</button>
                          : <button className="btn plain" disabled={busy} onClick={() => setInService(b, !b.inService)}>{b.inService ? "Take out of use" : "Put back in use"}</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </>
          );
        }}
      </Load>
      <AdmitForm beds={inOrder(beds.data || []).filter((b) => b.inService && !b.admission)} onStart={() => setDone(null)} onDone={(a) => { setDone(`${a.patientName} is admitted to ${a.ward}, bed ${a.bedNo}.`); beds.reload(); window.scrollTo(0, 0); }} onFail={beds.reload} />
      <BedForm wards={[...new Set((beds.data || []).map((b) => b.ward))]} onAdded={beds.reload} />
      <section>
        <h2>Last discharges</h2>
        <Load from={discharged} empty="Nobody has been discharged yet.">
          {(list) => <ul className="list">{list.map((a) => <li key={a.id}><strong>{a.patientName}</strong>, {a.uhid}. {a.ward}, bed {a.bedNo}<br /><span className="quiet">{when(a.admittedAt)} to {when(a.dischargedAt)}. {a.reason}</span></li>)}</ul>}
        </Load>
      </section>
    </>
  );
}

const EMPTY = { bedId: "", doctorId: "", reason: "" };
function AdmitForm({ beds, onStart, onDone, onFail }) {
  const doctors = (useLoad("/admin/doctors").data || []).filter((d) => d.verified && d.enabled);
  const [search, setSearch] = useState("");
  const [found, setFound] = useState(null);
  const [patient, setPatient] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const { busy, error, run } = useAction();
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const find = (e) => {
    e.preventDefault();
    onStart();
    setPatient(null);
    setFound(null);
    run(async () => setFound(await api.get(`/admin/patients?search=${encodeURIComponent(search)}`)));
  };
  const admit = (e) => {
    e.preventDefault();
    run(async () => {
      try {
        const saved = await api.post("/admin/admissions", { patientId: patient.id, bedId: Number(form.bedId), doctorId: Number(form.doctorId), reason: form.reason });
        setSearch(""); setFound(null); setPatient(null); setForm(EMPTY);
        onDone(saved);
      } catch (problem) {
        onFail();
        throw problem;
      }
    });
  };
  return (
    <section>
      <h2>Admit a patient</h2>
      <form className="row end" onSubmit={find} style={{ marginBottom: "1rem" }}>
        <Field label="Patient name or UHID"><input required minLength={2} maxLength={160} value={search} onChange={(e) => setSearch(e.target.value)} /></Field>
        <button className="btn plain" disabled={busy}>Find patient</button>
      </form>
      {found && !found.length && <p>No patient found. A new patient must register first.</p>}
      {found?.length > 0 && (
        <fieldset style={{ border: 0, padding: 0, margin: "0 0 1rem" }}>
          <legend><strong>Choose the patient. Check the date of birth with them.</strong></legend>
          {found.map((p) => (
            <label key={p.id} className="choice">
              <input type="radio" name="patient" disabled={p.admitted} checked={patient?.id === p.id} onChange={() => setPatient(p)} />
              <span>{p.fullName}, {p.uhid}, born {p.dateOfBirth.split("-").reverse().join("/")}{p.gender && `, ${p.gender}`}{p.admitted && " (already admitted)"}</span>
            </label>
          ))}
          {found.length === 10 && <p className="quiet">Only the first 10 are shown. Write more of the name, or the UHID.</p>}
        </fieldset>
      )}
      <Problem error={error} />
      {patient && (beds.length ? (
        <form className="narrow" onSubmit={admit}>
          <Field label="Bed"><select name="bedId" required value={beds.some((b) => String(b.id) === form.bedId) ? form.bedId : ""} onChange={change}><option value="">Choose</option>{beds.map((b) => <option key={b.id} value={b.id}>{b.ward}, bed {b.bedNo}</option>)}</select></Field>
          <Field label="Doctor in charge"><select name="doctorId" required value={form.doctorId} onChange={change}><option value="">Choose</option>{doctors.map((d) => <option key={d.id} value={d.id}>{d.fullName}, {d.department}</option>)}</select></Field>
          <Field label="Reason"><textarea name="reason" required maxLength={1000} value={form.reason} onChange={change} /></Field>
          <button className="btn" disabled={busy}>Admit {patient.fullName}</button>
        </form>
      ) : <p>There is no free bed.</p>)}
    </section>
  );
}

function BedForm({ wards, onAdded }) {
  const [ward, setWard] = useState("");
  const [bedNo, setBedNo] = useState("");
  const { busy, error, run } = useAction();
  const add = (e) => {
    e.preventDefault();
    run(async () => { await api.post("/admin/beds", { ward, bedNo }); setBedNo(""); onAdded(); });
  };
  return (
    <section>
      <h2>Add a bed</h2>
      <Problem error={error} />
      <form className="row end" onSubmit={add}>
        <Field label="Ward"><input required maxLength={80} list="wards" value={ward} onChange={(e) => setWard(e.target.value)} /></Field>
        <datalist id="wards">{wards.map((w) => <option key={w} value={w} />)}</datalist>
        <Field label="Bed number"><input required maxLength={20} value={bedNo} onChange={(e) => setBedNo(e.target.value)} /></Field>
        <button className="btn plain" disabled={busy}>Add bed</button>
      </form>
    </section>
  );
}
