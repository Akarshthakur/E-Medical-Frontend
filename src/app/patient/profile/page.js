"use client";
import { useState } from "react";
import { Field, Load, Problem, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { useLang } from "@/lib/lang";

export default function ProfilePage() {
  const { t } = useLang();
  const profile = useLoad("/patients/me");
  const medicines = useLoad("/medicines");
  const [name, setName] = useState("");
  const { busy, error, run } = useAction();
  const add = (e) => {
    e.preventDefault();
    run(async () => { await api.post("/patients/me/allergies", { genericName: name }); setName(""); profile.reload(); });
  };
  return (
    <>
      <h1>{t("Profile and allergies")}</h1>
      <Load from={profile}>
        {(p) => (
          <>
            <dl className="facts">
              <div><dt>{t("Full name")}</dt><dd>{p.fullName}</dd></div>
              <div><dt>UHID</dt><dd className="num">{p.uhid}</dd></div>
              <div><dt>{t("Date of birth")}</dt><dd className="num">{p.dateOfBirth.split("-").reverse().join("/")}</dd></div>
              <div><dt>{t("Blood group")}</dt><dd>{p.bloodGroup || "–"}</dd></div>
            </dl>
            <section className="narrow">
              <h2>{t("Medicine allergies")}</h2>
              <p>{t("The doctor gets a warning if a prescribed medicine is on this list. Tell your doctor about your allergies too.")}</p>
              {p.allergies.length ? <ul style={{ marginBottom: "1rem" }}>{p.allergies.map((a) => <li key={a.id}><strong>{a.genericName}</strong></li>)}</ul> : <p>{t("No allergies added.")}</p>}
              <form onSubmit={add}>
                <Problem error={error} />
                <Field label={t("Medicine's generic name")}><input required list="generic-names" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ibuprofen" /></Field>
                <datalist id="generic-names">{medicines.data?.map((m) => <option key={m.id} value={m.genericName} />)}</datalist>
                <button className="btn" disabled={busy}>{t("Add allergy")}</button>
              </form>
            </section>
          </>
        )}
      </Load>
    </>
  );
}
