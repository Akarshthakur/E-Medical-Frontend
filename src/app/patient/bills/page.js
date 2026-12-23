"use client";
import { Load, Problem, Status, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { money, showDate } from "@/lib/format";
import { useLang } from "@/lib/lang";

export default function BillsPage() {
  const { t, lang } = useLang();
  const bills = useLoad("/bills/me");
  const { busy, error, run } = useAction();
  return (
    <>
      <h1>{t("Bills")}</h1>
      <p>{t("Test payment only. No real money is taken.")}</p>
      <Problem error={error} />
      <Load from={bills} empty="No bills yet. A bill appears after the doctor finishes your visit.">
        {(list) => (
          <ul className="list">
            {list.map((b) => (
              <li key={b.id} className="between">
                <div>
                  <h3>{money(b.total)}</h3>
                  {b.visit.doctor.fullName}, {showDate(b.visit.startTime, lang)}<br />
                  <span className="quiet">{t("Doctor")} {money(b.consultationFee)}, {t("Lab")} {money(b.labTotal)}, {t("Medicines")} {money(b.medicineTotal)}</span>
                </div>
                <div className="row"><Status value={b.status} />
                  {b.status === "UNPAID" && <button className="btn" disabled={busy} onClick={() => run(async () => { await api.post(`/bills/${b.id}/pay`); bills.reload(); })}>{t("Pay")} {money(b.total - b.paidAmount)}</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Load>
    </>
  );
}
