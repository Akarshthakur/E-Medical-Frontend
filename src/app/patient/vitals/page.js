"use client";
import { useState } from "react";
import { Field, Load, Problem, useAction, useLoad } from "@/components/ui";
import VitalsChart, { VITALS } from "@/components/VitalsChart";
import { api } from "@/lib/api";
import { useLang } from "@/lib/lang";

export default function VitalsPage() {
  const { t } = useLang();
  const me = useLoad("/patients/me").data;
  const readings = useLoad(me && `/patients/${me.id}/vitals`);
  const [form, setForm] = useState({});
  const [type, setType] = useState("BP_SYSTOLIC");
  const [result, setResult] = useState(null);
  const { busy, error, run } = useAction();
  const save = (e) => {
    e.preventDefault();
    setResult(null);
    const list = Object.entries(form).filter(([, v]) => v !== "").map(([key, v]) => ({ type: key, value: Number(v) }));
    run(async () => {
      setResult(await api.post("/vitals", { readings: list }));
      setForm({});
      readings.reload();
    });
  };
  return (
    <>
      <h1>{t("Vitals")}</h1>
      <section>
        <h2>{t("Add today's readings")}</h2>
        <form onSubmit={save}>
          <div className="facts" style={{ maxWidth: 800 }}>
            {Object.entries(VITALS).map(([key, [label, unit]]) => (
              <Field key={key} label={`${t(label)} (${unit})`}><input type="number" step={key === "TEMPERATURE" ? "0.1" : "1"} value={form[key] ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></Field>
            ))}
          </div>
          <Problem error={error} />
          <button className="btn" disabled={busy}>{t("Save readings")}</button>
        </form>
        <div aria-live="polite" style={{ marginTop: "1rem" }}>
          {result && !result.alerts.length && <div className="note good">{t("Saved. These readings are inside the set limits.")}</div>}
          {result?.alerts.length > 0 && (
            <div className="note bad">
              <p><strong>{t("Saved. Some readings are outside the set limits:")}</strong></p>
              <ul>{result.alerts.map((a) => <li key={a.type}>{t(VITALS[a.type][0])}: {a.value} ({t("limit")} {a.low}–{a.high})</li>)}</ul>
              <p style={{ marginTop: ".5rem" }}>{t("Measure again and contact a doctor. If you feel very unwell, call 112.")}</p>
            </div>
          )}
        </div>
      </section>
      <section>
        <h2>{t("History")}</h2>
        <div className="narrow"><Field label={t("Show")}><select value={type} onChange={(e) => setType(e.target.value)}>{Object.entries(VITALS).map(([key, [label]]) => <option key={key} value={key}>{t(label)}</option>)}</select></Field></div>
        <Load from={readings}>{(list) => <VitalsChart readings={list} type={type} />}</Load>
      </section>
    </>
  );
}
