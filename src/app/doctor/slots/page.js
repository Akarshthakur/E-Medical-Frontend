"use client";
import { useState } from "react";
import { Field, Load, Problem, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { dayKey, showDate, showTime } from "@/lib/format";

export default function SlotsPage() {
  const [form, setForm] = useState({ date: dayKey(), from: "17:00", to: "19:00", minutes: 15 });
  const [added, setAdded] = useState(null);
  const slots = useLoad(`/doctors/me/slots?date=${form.date}`);
  const { busy, error, run } = useAction();
  const change = (e) => { if (e.target.value) setForm({ ...form, [e.target.name]: e.target.value }); };
  const save = (e) => {
    e.preventDefault();
    setAdded(null);
    run(async () => { setAdded((await api.post("/doctors/me/slots", form)).length); slots.reload(); });
  };
  return (
    <>
      <h1>My time slots</h1>
      <form className="row end" onSubmit={save} style={{ marginBottom: "1rem" }}>
        <Field label="Date"><input name="date" type="date" min={dayKey()} value={form.date} onChange={change} /></Field>
        <Field label="From"><input name="from" type="time" value={form.from} onChange={change} /></Field>
        <Field label="To"><input name="to" type="time" value={form.to} onChange={change} /></Field>
        <Field label="Minutes per visit">
          <select name="minutes" value={form.minutes} onChange={change}>{[10, 15, 20, 30].map((m) => <option key={m}>{m}</option>)}</select>
        </Field>
        <button className="btn" disabled={busy}>Add slots</button>
      </form>
      <Problem error={error} />
      {added && <div className="note good" role="status">Added {added} slots.</div>}
      <h2 style={{ marginTop: "1.5rem" }}>{showDate(form.date)}</h2>
      <Load from={slots} empty="No slots on this day yet.">
        {(list) => <div className="slots">{list.map((s) => <span key={s.id} className={`slot ${s.booked ? "taken" : ""}`} style={{ cursor: "default" }}>{showTime(s.startTime)}<br /><span className="small">Token {s.tokenNo}{s.booked ? ", booked" : ""}</span></span>)}</div>}
      </Load>
    </>
  );
}
