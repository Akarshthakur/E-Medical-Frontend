"use client";
import { useParams } from "next/navigation";
import { Load, useLoad } from "@/components/ui";
import { HOSPITAL_NAME } from "@/lib/config";
import { showDate } from "@/lib/format";
import { useLang } from "@/lib/lang";

export default function PrescriptionPage() {
  const { t, lang } = useLang();
  const paper = useLoad(`/prescriptions/${useParams().id}`);
  return (
    <Load from={paper}>
      {(p) => (
        <article style={{ maxWidth: 760 }}>
          <div className="between" style={{ borderBottom: "3px solid var(--ink)", paddingBottom: ".75rem", marginBottom: "1rem" }}>
            <div><h1>{t("Prescription")}</h1>{HOSPITAL_NAME}</div>
            <div><strong>{p.visit.doctor.fullName}</strong><br />{p.visit.doctor.qualification}</div>
          </div>
          <dl className="facts">
            <div><dt>{t("Patient")}</dt><dd>{p.visit.patientName}</dd></div>
            <div><dt>UHID</dt><dd className="num">{p.visit.uhid}</dd></div>
            <div><dt>{t("Date")}</dt><dd>{showDate(p.createdAt, lang)}</dd></div>
            <div><dt>{t("Diagnosis")}</dt><dd>{p.diagnosis}</dd></div>
          </dl>
          <div className="scroll">
            <table>
              <thead><tr><th>{t("Medicine")}</th><th>{t("How to take")}</th><th>{t("Days")}</th><th>{t("Quantity")}</th></tr></thead>
              <tbody>{p.items.map((i) => <tr key={i.id}><td><strong>{i.medicineName}</strong></td><td>{i.dosage}</td><td>{i.days}</td><td>{i.quantity}</td></tr>)}</tbody>
            </table>
          </div>
          {p.advice && <p style={{ marginTop: "1rem" }}><strong>{t("Advice")}:</strong> {p.advice}</p>}
          <button className="btn no-print" style={{ marginTop: "1rem" }} onClick={() => window.print()}>{t("Print or save as PDF")}</button>
        </article>
      )}
    </Load>
  );
}
