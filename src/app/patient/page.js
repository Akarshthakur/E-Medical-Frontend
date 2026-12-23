"use client";
import Link from "next/link";
import { Load, Status, TokenSlip, useLoad } from "@/components/ui";
import { dayKey, showDate, showTime } from "@/lib/format";
import { useLang } from "@/lib/lang";

export default function PatientHome() {
  const { t, lang } = useLang();
  const profile = useLoad("/patients/me");
  const visits = useLoad("/appointments/me", 15000);
  return (
    <>
      <Load from={profile}>
        {(p) => (
          <div style={{ marginBottom: "1.5rem" }}>
            <h1>{t("Hello")}, {p.fullName}</h1>
            <p className="quiet">UHID: <strong className="num">{p.uhid}</strong></p>
          </div>
        )}
      </Load>
      <Load from={visits}>
        {(list) => {
          const open = list.filter((v) => ["BOOKED", "IN_CONSULTATION"].includes(v.status));
          const today = open.filter((v) => v.slotDate === dayKey());
          const later = open.filter((v) => v.slotDate > dayKey());
          return (
            <>
              {today.map((v) => <LiveQueue key={v.id} visit={v} />)}
              <section>
                <h2>{t("Upcoming visits")}</h2>
                {later.length ? (
                  <ul className="list">
                    {later.map((v) => (
                      <li key={v.id} className="between">
                        <div><strong>{v.doctor.fullName}</strong>, {t(v.doctor.department)}<br />{showDate(v.startTime, lang)}, {showTime(v.startTime)}. {t("Token")} {v.tokenNo}</div>
                        <Status value={v.status} />
                      </li>
                    ))}
                  </ul>
                ) : <p>{t("You have no visits after today.")}</p>}
                <Link className="btn" href="/patient/book" style={{ marginTop: "1rem" }}>{t("Book a visit")}</Link>
              </section>
            </>
          );
        }}
      </Load>
    </>
  );
}

// Asks the server for the queue every 15 seconds. This is called polling.
function LiveQueue({ visit }) {
  const { t } = useLang();
  const queue = useLoad(`/doctors/${visit.doctor.id}/queue?date=${visit.slotDate}`, 15000);
  const before = queue.data?.waiting.filter((token) => token < visit.tokenNo).length;
  let message = t("Loading…");
  if (visit.status === "IN_CONSULTATION") message = t("It is your turn. Please go in.");
  else if (before === 0) message = t("You are next. Please stay near the room.");
  else if (before === 1) message = t("1 patient is waiting before you.");
  else if (before > 1) message = t("{n} patients are waiting before you.").replace("{n}", before);
  return (
    <section style={{ maxWidth: 520 }}>
      <TokenSlip title={`${visit.doctor.fullName}, ${showTime(visit.startTime)}`} now={queue.data?.nowServing} mine={visit.tokenNo}>{message}</TokenSlip>
      <p className="quiet small" style={{ marginTop: ".5rem" }}>{t("Updates every 15 seconds.")}</p>
    </section>
  );
}
