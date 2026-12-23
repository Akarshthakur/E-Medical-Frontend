"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Field, Load, Problem, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { PAYMENT_ENABLED } from "@/lib/config";
import { addDays, dayKey, money, showDate, showTime } from "@/lib/format";
import { useLang } from "@/lib/lang";

export default function BookPage() {
  return <Suspense><Book /></Suspense>; // useSearchParams needs Suspense in Next.js
}

function Book() {
  const { t, lang } = useLang();
  const [filter, setFilter] = useState({ departmentId: useSearchParams().get("department") || "", name: "", maxFee: "" });
  const [doctor, setDoctor] = useState(null);
  const [date, setDate] = useState(dayKey());
  const [slot, setSlot] = useState(null);
  const [reason, setReason] = useState("");
  const [booked, setBooked] = useState(null);
  const departments = useLoad("/departments");
  const doctors = useLoad(`/doctors?${new URLSearchParams(filter)}`);
  const slots = useLoad(doctor && `/doctors/${doctor.id}/slots?date=${date}`);
  const { busy, error, run, setError } = useAction();

  const change = (e) => { setFilter({ ...filter, [e.target.name]: e.target.value }); setDoctor(null); setSlot(null); };
  const book = (e) => {
    e.preventDefault();
    run(async () => {
      try {
        setBooked(await api.post("/appointments", { slotId: slot.id, reason }));
      } catch (problem) {
        // Someone else was faster: load the free slots again
        if (problem.code === "SLOT_TAKEN") { setSlot(null); slots.reload(); }
        throw problem;
      }
    });
  };

  if (booked) return (
    <>
      <h1>{t("Visit booked")}</h1>
      <div className="slip" style={{ maxWidth: 460, marginBottom: "1.5rem" }}>
        <strong>{booked.doctor.fullName}</strong><br />{showDate(booked.startTime, lang)}, {showTime(booked.startTime)}
        <div className="slip-numbers"><div className="now">{t("Your token")}<strong>{booked.tokenNo}</strong></div></div>
        <p>UHID: {booked.uhid}</p>
      </div>
      <Link className="btn" href="/patient/visits">{t("See my visits")}</Link>
    </>
  );

  return (
    <>
      <h1>{t("Book a visit")}</h1>
      <div className="row end" style={{ marginBottom: "1.5rem" }}>
        <Field label={t("Department")}>
          <select name="departmentId" value={filter.departmentId} onChange={change}>
            <option value="">{t("All departments")}</option>
            {departments.data?.map((d) => <option key={d.id} value={d.id}>{t(d.name)}</option>)}
          </select>
        </Field>
        <Field label={t("Doctor's name")}><input name="name" value={filter.name} onChange={change} /></Field>
        {PAYMENT_ENABLED && <Field label={t("Highest fee (₹)")}><input name="maxFee" type="number" min="0" value={filter.maxFee} onChange={change} /></Field>}
      </div>
      <Load from={doctors} empty={PAYMENT_ENABLED ? "No doctor matches. Try another department or a higher fee." : "No doctor matches. Try another department or name."}>
        {(list) => (
          <ul className="list">
            {list.map((d) => (
              <li key={d.id}>
                <div className="between">
                  <div><h3>{d.fullName}</h3>{t(d.department)}. {d.qualification}{PAYMENT_ENABLED && <>. {t("Fee")} {money(d.fee)}</>}</div>
                  <button className="btn plain" aria-expanded={doctor?.id === d.id} onClick={() => { setDoctor(doctor?.id === d.id ? null : d); setSlot(null); setError(null); }}>
                    {doctor?.id === d.id ? t("Close") : t("See times")}
                  </button>
                </div>
                {doctor?.id === d.id && (
                  <div style={{ marginTop: "1rem" }}>
                    <div className="slots" role="group" aria-label={t("Date")}>
                      {Array.from({ length: 7 }, (_, i) => addDays(dayKey(), i)).map((day) => (
                        <button key={day} className="slot" aria-pressed={day === date} onClick={() => { setDate(day); setSlot(null); }}>{showDate(day, lang)}</button>
                      ))}
                    </div>
                    <h3 style={{ margin: "1rem 0 .5rem" }}>{t("Free times")}</h3>
                    <Load from={slots} empty="No free time on this day. Choose another day.">
                      {(times) => (
                        <div className="slots">
                          {times.map((s) => <button key={s.id} className="slot" aria-pressed={slot?.id === s.id} onClick={() => setSlot(s)}>{showTime(s.startTime)}</button>)}
                        </div>
                      )}
                    </Load>
                    <div style={{ marginTop: "1rem" }}><Problem error={error} /></div>
                    {slot && (
                      <form className="narrow" onSubmit={book}>
                        <Field label={t("Reason for the visit")}><input required maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
                        <button className="btn" disabled={busy}>{t("Book")} {showDate(slot.startTime, lang)}, {showTime(slot.startTime)}</button>
                      </form>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Load>
    </>
  );
}
