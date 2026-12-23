"use client";
import { useState } from "react";
import { Load, Problem, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { showDate, showTime } from "@/lib/format";

export default function AdminBlood() {
  const stock = useLoad("/blood-stock");
  const [units, setUnits] = useState({});
  const [saved, setSaved] = useState(null);
  const { busy, error, run } = useAction();
  const save = (e, group) => {
    e.preventDefault();
    // encodeURIComponent keeps the + in "A+" safe inside a web address
    run(async () => { await api.patch(`/admin/blood-stock/${encodeURIComponent(group)}`, { units: Number(units[group]) }); setSaved(group); setUnits({ ...units, [group]: undefined }); stock.reload(); });
  };
  return (
    <>
      <h1>Blood stock</h1>
      <p>Everyone can see these numbers on the blood availability page.</p>
      <Problem error={error} />
      {saved && <div className="note good" role="status">{saved} updated.</div>}
      <Load from={stock}>
        {(rows) => (
          <div className="scroll">
            <table style={{ maxWidth: 640 }}>
              <thead><tr><th>Group</th><th>Units</th><th>Last updated</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}><td><strong>{r.bloodGroup}</strong></td>
                    <td><form className="row" style={{ flexWrap: "nowrap" }} onSubmit={(e) => save(e, r.bloodGroup)}><input type="number" min="0" required aria-label={`Units of ${r.bloodGroup}`} style={{ width: 90 }} value={units[r.bloodGroup] ?? r.units} onChange={(e) => setUnits({ ...units, [r.bloodGroup]: e.target.value })} /><button className="btn plain" disabled={busy || units[r.bloodGroup] === undefined}>Save</button></form></td>
                    <td className="quiet">{showDate(r.updatedAt)}, {showTime(r.updatedAt)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Load>
    </>
  );
}
