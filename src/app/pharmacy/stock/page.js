"use client";
import { useState } from "react";
import { Load, Problem, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { money } from "@/lib/format";

export default function StockPage() {
  const medicines = useLoad("/medicines");
  const [add, setAdd] = useState({});
  const { busy, error, run } = useAction();
  const save = (e, m) => {
    e.preventDefault();
    run(async () => { await api.patch(`/pharmacy/medicines/${m.id}/stock`, { add: Number(add[m.id]) }); setAdd({ ...add, [m.id]: "" }); medicines.reload(); });
  };
  return (
    <>
      <h1>Medicine stock</h1>
      <Problem error={error} />
      <Load from={medicines}>
        {(list) => (
          <div className="scroll">
            <table>
              <thead><tr><th>Medicine</th><th>Price each</th><th>In stock</th><th>Units received</th></tr></thead>
              <tbody>
                {list.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.name}</strong><br /><span className="quiet small">{m.genericName}</span></td>
                    <td>{money(m.unitPrice)}</td>
                    <td>{m.stock} {m.stock <= m.reorderLevel && <span className="status yellow">Low, order again</span>}</td>
                    <td><form className="row" style={{ flexWrap: "nowrap" }} onSubmit={(e) => save(e, m)}><input type="number" min="1" required aria-label={`Units of ${m.name} received`} style={{ width: 100 }} value={add[m.id] || ""} onChange={(e) => setAdd({ ...add, [m.id]: e.target.value })} /><button className="btn plain" disabled={busy}>Add</button></form></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Load>
    </>
  );
}
