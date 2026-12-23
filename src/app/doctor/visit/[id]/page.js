"use client";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Field, Load, Problem, Status, useAction, useLoad } from "@/components/ui";
import VitalsChart from "@/components/VitalsChart";
import { api } from "@/lib/api";
import { money, showDate } from "@/lib/format";

export default function VisitPage() {
  const visit = useLoad(`/appointments/${useParams().id}`);
  return <Load from={visit}>{(v) => <Visit visit={v} reload={visit.reload} />}</Load>;
}

function Visit({ visit, reload }) {
  const router = useRouter();
  const base = `/patients/${visit.patientId}`;
  const patient = useLoad(base);
  const papers = useLoad(`${base}/prescriptions`);
  const orders = useLoad(`${base}/lab-orders`);
  const records = useLoad(`${base}/records`);
  const vitals = useLoad(`${base}/vitals`);
  const { busy, error, run } = useAction();
  const open = visit.status === "IN_CONSULTATION";
  const current = papers.data?.find((p) => p.appointmentId === visit.id);
  const finish = () => {
    if (!current && !window.confirm("Finish without a prescription?")) return;
    run(async () => { await api.patch(`/appointments/${visit.id}/status`, { status: "COMPLETED" }); router.push("/doctor"); });
  };
  return (
    <>
      <div className="between" style={{ marginBottom: "1rem" }}>
        <div><h1>{visit.patientName}</h1><span className="quiet">Token {visit.tokenNo}. {visit.reason}</span></div>
        <div className="row"><Status value={visit.status} />{open && <button className="btn" disabled={busy} onClick={finish}>Finish visit</button>}</div>
      </div>
      <Problem error={error} />
      <Load from={patient}>
        {(p) => (
          <>
            <dl className="facts">
              <div><dt>UHID</dt><dd className="num">{p.uhid}</dd></div>
              <div><dt>Date of birth</dt><dd className="num">{p.dateOfBirth.split("-").reverse().join("/")}</dd></div>
              <div><dt>Gender</dt><dd>{p.gender || "–"}</dd></div>
              <div><dt>Blood group</dt><dd>{p.bloodGroup || "–"}</dd></div>
            </dl>
            <div className={p.allergies.length ? "note bad" : "note"}>
              {p.allergies.length ? <><strong>Allergic to:</strong> {p.allergies.map((a) => a.genericName).join(", ")}</> : "No allergies recorded. Ask the patient to confirm."}
            </div>
          </>
        )}
      </Load>
      {open && papers.data && !current && <PrescriptionForm visit={visit} onSaved={() => { papers.reload(); reload(); }} />}
      {current && <section><h2>Prescription for this visit</h2><Paper paper={current} /></section>}
      {open && <LabForm visit={visit} orders={orders} />}
      <section>
        <h2>Lab reports</h2>
        <Load from={orders} empty="No lab tests.">
          {(list) => (
            <ul className="list">
              {list.map((o) => (
                <li key={o.id} className="between">
                  <div><strong>{o.testName}</strong><br /><span className="quiet">{showDate(o.createdAt)}</span></div>
                  <div className="row"><Status value={o.status} />{o.status === "REPORTED" && <button className="btn plain" onClick={() => run(() => api.download(`/lab-orders/${o.id}/report`, o.fileName))}>Download</button>}</div>
                </li>
              ))}
            </ul>
          )}
        </Load>
      </section>
      <section>
        <h2>Files from the patient</h2>
        <Load from={records} empty="The patient has not uploaded any files.">
          {(list) => <ul className="list">{list.map((r) => <li key={r.id} className="between"><div><strong>{r.fileName}</strong><br /><span className="quiet">{r.type}, {showDate(r.uploadedAt)}</span></div><button className="btn plain" onClick={() => run(() => api.download(`/records/${r.id}/file`, r.fileName))}>Download</button></li>)}</ul>}
        </Load>
      </section>
      <section>
        <h2>Upper blood pressure</h2>
        <Load from={vitals}>{(list) => <VitalsChart readings={list} type="BP_SYSTOLIC" />}</Load>
      </section>
      <section>
        <h2>Earlier prescriptions</h2>
        {papers.data && (papers.data.filter((p) => p !== current).length ? <ul className="list">{papers.data.filter((p) => p !== current).map((p) => <li key={p.id}><Paper paper={p} /></li>)}</ul> : <p className="quiet">None.</p>)}
      </section>
    </>
  );
}

function Paper({ paper }) {
  return (
    <>
      <p><strong>{paper.diagnosis}</strong>, {showDate(paper.createdAt)}, {paper.visit.doctor.fullName}</p>
      <ul>{paper.items.map((i) => <li key={i.id}>{i.medicineName}: {i.dosage}, {i.days} days, quantity {i.quantity}</li>)}</ul>
      {paper.advice && <p style={{ marginTop: ".5rem" }}>Advice: {paper.advice}</p>}
      {paper.allergyOverrideReason && <p className="note bad">Allergy warning was accepted. Reason: {paper.allergyOverrideReason}</p>}
    </>
  );
}

const EMPTY_ROW = { medicineId: "", dosage: "", days: "", quantity: "" };
function PrescriptionForm({ visit, onSaved }) {
  const medicines = useLoad("/medicines").data || [];
  const [diagnosis, setDiagnosis] = useState("");
  const [advice, setAdvice] = useState("");
  const [rows, setRows] = useState([{ ...EMPTY_ROW, key: 0 }]);
  const [reason, setReason] = useState("");
  const { busy, error, run, setError } = useAction();
  const allergy = error?.code === "ALLERGY";
  const change = (key, name, value) => {
    setRows(rows.map((r) => (r.key === key ? { ...r, [name]: value } : r)));
    if (allergy) { setError(null); setReason(""); } // a new medicine needs a new check
  };
  const save = (e) => {
    e.preventDefault();
    run(async () => {
      await api.post("/prescriptions", {
        appointmentId: visit.id, diagnosis, advice, allergyOverrideReason: reason,
        items: rows.map((r) => ({ medicineId: Number(r.medicineId), dosage: r.dosage, days: Number(r.days), quantity: Number(r.quantity) })),
      });
      onSaved();
    });
  };
  return (
    <section>
      <h2>Write prescription</h2>
      <form onSubmit={save}>
        <Field label="Diagnosis"><input required value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} /></Field>
        {rows.map((r) => (
          <div key={r.key} className="medicine-row">
            <Field label="Medicine"><select required value={r.medicineId} onChange={(e) => change(r.key, "medicineId", e.target.value)}><option value="">Choose</option>{medicines.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.stock} in stock)</option>)}</select></Field>
            <Field label="How to take"><input required placeholder="1 tablet after food, twice a day" value={r.dosage} onChange={(e) => change(r.key, "dosage", e.target.value)} /></Field>
            <Field label="Days"><input required type="number" min="1" max="365" value={r.days} onChange={(e) => change(r.key, "days", e.target.value)} /></Field>
            <Field label="Quantity"><input required type="number" min="1" max="1000" value={r.quantity} onChange={(e) => change(r.key, "quantity", e.target.value)} /></Field>
            <button type="button" className="btn plain" disabled={rows.length === 1} onClick={() => setRows(rows.filter((x) => x.key !== r.key))}>Remove</button>
          </div>
        ))}
        <button type="button" className="link" onClick={() => setRows([...rows, { ...EMPTY_ROW, key: Math.max(...rows.map((r) => r.key)) + 1 }])}>Add another medicine</button>
        <Field label="Advice (optional)"><textarea value={advice} onChange={(e) => setAdvice(e.target.value)} /></Field>
        <Problem error={error} />
        {allergy && <Field label="Change the medicine, or write why it is still needed"><input required value={reason} onChange={(e) => setReason(e.target.value)} /></Field>}
        <button className="btn" disabled={busy}>{allergy ? "Save with this reason" : "Save prescription"}</button>
      </form>
    </section>
  );
}

function LabForm({ visit, orders }) {
  const tests = useLoad("/lab-tests").data || [];
  const [test, setTest] = useState("");
  const { busy, error, run } = useAction();
  const save = (e) => {
    e.preventDefault();
    run(async () => { await api.post("/lab-orders", { appointmentId: visit.id, labTestId: Number(test) }); setTest(""); orders.reload(); });
  };
  return (
    <section>
      <h2>Order a lab test</h2>
      <Problem error={error} />
      <form className="row end" onSubmit={save}>
        <Field label="Test"><select required value={test} onChange={(e) => setTest(e.target.value)}><option value="">Choose</option>{tests.map((x) => <option key={x.id} value={x.id}>{x.name}, {money(x.price)}</option>)}</select></Field>
        <button className="btn plain" disabled={busy}>Order test</button>
      </form>
    </section>
  );
}
