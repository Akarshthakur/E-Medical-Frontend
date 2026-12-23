"use client";
import Link from "next/link";
import { Load, Problem, Status, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { showDate, showTime } from "@/lib/format";
import { useLang } from "@/lib/lang";

export default function VisitsPage() {
  const { t, lang } = useLang();
  const visits = useLoad("/appointments/me");
  const { busy, error, run } = useAction();
  const cancel = (visit) => {
    if (!window.confirm(t("Cancel this visit? Another patient can then take your time."))) return;
    run(async () => { await api.patch(`/appointments/${visit.id}/cancel`); visits.reload(); });
  };
  return (
    <>
      <h1>{t("My visits")}</h1>
      <Problem error={error} />
      <Load from={visits} empty="No visits yet. Book your first visit.">
        {(list) => (
          <ul className="list">
            {[...list].reverse().map((v) => (
              <li key={v.id} className="between">
                <div>
                  <h3>{v.doctor.fullName}</h3>
                  {showDate(v.startTime, lang)}, {showTime(v.startTime)}. {t("Token")} {v.tokenNo}<br />
                  <span className="quiet">{v.reason}</span>
                </div>
                <div className="row">
                  <Status value={v.status} />
                  {v.prescriptionId && <Link className="btn plain" href={`/patient/prescription/${v.prescriptionId}`}>{t("Prescription")}</Link>}
                  {v.status === "BOOKED" && new Date(v.startTime) > new Date() && <button className="btn danger" disabled={busy} onClick={() => cancel(v)}>{t("Cancel visit")}</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Load>
    </>
  );
}
