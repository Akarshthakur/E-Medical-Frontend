"use client";
import { useState } from "react";
import { Load, Problem, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { PAYMENT_ENABLED } from "@/lib/config";
import { money, showDate } from "@/lib/format";

export default function PharmacyPage() {
  const papers = useLoad("/pharmacy/prescriptions?status=ISSUED", 15000);
  const [given, setGiven] = useState(null);
  const { busy, error, run } = useAction();
  const give = (p) => {
    setGiven(null);
    run(async () => { await api.post(`/pharmacy/prescriptions/${p.id}/dispense`); setGiven(p.visit.patientName); papers.reload(); });
  };
  return (
    <>
      <h1>Prescriptions to fill</h1>
      <Problem error={error} />
      {given && <div className="note good" role="status">Medicines given to {given}. {PAYMENT_ENABLED ? "Stock and bill are updated." : "Stock is updated."}</div>}
      <Load from={papers} empty="No prescriptions are waiting. New ones from doctors appear here.">
        {(list) => (
          <ul className="list">
            {list.map((p) => (
              <li key={p.id}>
                <div className="between"><div><h3>{p.visit.patientName}</h3><span className="quiet">{p.visit.uhid}. {p.visit.doctor.fullName}, {showDate(p.createdAt)}</span></div>
                  <button className="btn" disabled={busy} onClick={() => give(p)}>Give medicines</button></div>
                <div className="scroll">
                  <table>
                    <thead><tr><th>Medicine</th><th>How to take</th><th>Give</th><th>In stock</th><th>Price</th></tr></thead>
                    <tbody>{p.items.map((i) => <tr key={i.id}><td>{i.medicineName}</td><td>{i.dosage}</td><td><strong>{i.quantity}</strong></td><td>{i.stock < i.quantity ? <span className="status red">{i.stock}, not enough</span> : i.stock}</td><td>{money(i.unitPrice * i.quantity)}</td></tr>)}</tbody>
                  </table>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Load>
    </>
  );
}
