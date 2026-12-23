"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Field, Load, Problem, Status, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { showDate } from "@/lib/format";
import { useLang } from "@/lib/lang";

export default function RecordsPage() {
  const { t, lang } = useLang();
  const me = useLoad("/patients/me").data;
  const reports = useLoad(me && `/patients/${me.id}/lab-orders`);
  const papers = useLoad(me && `/patients/${me.id}/prescriptions`);
  const records = useLoad(me && `/patients/${me.id}/records`);
  const { busy, error, run } = useAction();
  const [type, setType] = useState("Old report");
  const [file, setFile] = useState(null);
  const input = useRef(null);
  const upload = (e) => {
    e.preventDefault();
    run(async () => {
      await api.upload("/records", file, { type });
      setFile(null);
      input.current.value = "";
      records.reload();
    });
  };
  return (
    <>
      <h1>{t("Reports and records")}</h1>
      <Problem error={error} />
      <section>
        <h2>{t("Lab reports")}</h2>
        <Load from={reports} empty="No lab tests yet. Tests that your doctor orders appear here.">
          {(list) => (
            <ul className="list">
              {list.map((o) => (
                <li key={o.id} className="between">
                  <div><strong>{o.testName}</strong><br /><span className="quiet">{o.doctorName}, {showDate(o.createdAt, lang)}</span></div>
                  <div className="row"><Status value={o.status} />
                    {o.status === "REPORTED" && <button className="btn plain" disabled={busy} onClick={() => run(() => api.download(`/lab-orders/${o.id}/report`, o.fileName))}>{t("Download")}</button>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Load>
      </section>
      <section>
        <h2>{t("Prescriptions")}</h2>
        <Load from={papers} empty="No prescriptions yet.">
          {(list) => (
            <ul className="list">
              {list.map((p) => (
                <li key={p.id} className="between">
                  <div><strong>{p.visit.doctor.fullName}</strong>, {showDate(p.createdAt, lang)}<br /><span className="quiet">{p.items.map((i) => i.medicineName).join(", ")}</span></div>
                  <div className="row"><Status value={p.status} /><Link className="btn plain" href={`/patient/prescription/${p.id}`}>{t("Open")}</Link></div>
                </li>
              ))}
            </ul>
          )}
        </Load>
      </section>
      <section>
        <h2>{t("Files you uploaded")}</h2>
        <form className="row end" onSubmit={upload} style={{ marginBottom: "1rem" }}>
          <Field label={t("File (PDF, JPG or PNG, up to 5 MB)")}><input ref={input} type="file" required accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files[0])} /></Field>
          <Field label={t("Type")}>
            <select value={type} onChange={(e) => setType(e.target.value)}>{["Old report", "Scan", "Old prescription", "Other"].map((x) => <option key={x} value={x}>{t(x)}</option>)}</select>
          </Field>
          <button className="btn" disabled={busy}>{t("Upload")}</button>
        </form>
        <Load from={records} empty="No files yet. Upload old reports so your doctor can see them.">
          {(list) => (
            <ul className="list">
              {list.map((r) => (
                <li key={r.id} className="between">
                  <div style={{ overflowWrap: "anywhere" }}><strong>{r.fileName}</strong><br /><span className="quiet">{t(r.type)}, {showDate(r.uploadedAt, lang)}</span></div>
                  <button className="btn plain" disabled={busy} onClick={() => run(() => api.download(`/records/${r.id}/file`, r.fileName))}>{t("Download")}</button>
                </li>
              ))}
            </ul>
          )}
        </Load>
      </section>
    </>
  );
}
