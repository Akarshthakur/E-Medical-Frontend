"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, Load, Problem, Status, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { dayKey, showDate, showTime } from "@/lib/format";

export default function DoctorQueue() {
  const router = useRouter();
  const [date, setDate] = useState(dayKey());
  const me = useLoad("/doctors/me");
  const visits = useLoad(`/appointments/me?date=${date}`, 15000);
  const { busy, error, run } = useAction();
  const change = (visit, status) =>
    run(async () => {
      await api.patch(`/appointments/${visit.id}/status`, { status });
      if (status === "IN_CONSULTATION") router.push(`/doctor/visit/${visit.id}`);
      else visits.reload();
    });
  return (
    <>
      <div className="between" style={{ marginBottom: "1.25rem" }}>
        <h1>{date === dayKey() ? "Today's queue" : `Queue for ${showDate(date)}`}</h1>
        <Field label="Date"><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
      </div>
      {me.data && !me.data.verified && <div className="note">Your account is waiting for the admin. Patients cannot find you until it is verified.</div>}
      <Problem error={error} />
      <Load from={visits} empty="No patients on this day. Add time slots so patients can book.">
        {(all) => {
          const list = all.filter((v) => v.status !== "CANCELLED");
          const busyNow = list.some((v) => v.status === "IN_CONSULTATION");
          return (
            <div className="scroll">
              <table>
                <thead><tr><th>Token</th><th>Time</th><th>Patient</th><th>Reason</th><th>Status</th><th><span hidden>Actions</span></th></tr></thead>
                <tbody>
                  {list.map((v) => (
                    <tr key={v.id}>
                      <td><strong style={{ fontSize: "1.5rem" }}>{v.tokenNo}</strong></td>
                      <td style={{ whiteSpace: "nowrap" }}>{showTime(v.startTime)}</td>
                      <td><strong>{v.patientName}</strong><br /><span className="quiet small">{v.uhid}</span></td>
                      <td>{v.reason}</td>
                      <td><Status value={v.status} /></td>
                      <td>
                        <div className="row" style={{ flexWrap: "nowrap", justifyContent: "flex-end" }}>
                          {v.status === "BOOKED" && date <= dayKey() && (
                            <>
                              <button className="btn" disabled={busy || busyNow} onClick={() => change(v, "IN_CONSULTATION")}>Call in</button>
                              <button className="btn plain" disabled={busy} onClick={() => window.confirm(`Mark ${v.patientName} as absent?`) && change(v, "NO_SHOW")}>Absent</button>
                            </>
                          )}
                          {["IN_CONSULTATION", "COMPLETED"].includes(v.status) && <Link className={v.status === "COMPLETED" ? "btn plain" : "btn"} href={`/doctor/visit/${v.id}`}>{v.status === "COMPLETED" ? "View" : "Continue"}</Link>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {busyNow && <p className="quiet" style={{ marginTop: "1rem" }}>Finish the current visit to call the next patient.</p>}
            </div>
          );
        }}
      </Load>
    </>
  );
}
