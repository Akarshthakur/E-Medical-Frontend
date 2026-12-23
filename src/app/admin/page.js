"use client";
import Link from "next/link";
import { Load, useLoad } from "@/components/ui";
import { PAYMENT_ENABLED } from "@/lib/config";
import { money } from "@/lib/format";

export default function AdminPage() {
  const dashboard = useLoad("/admin/dashboard", 30000);
  return (
    <>
      <h1>Dashboard</h1>
      <Load from={dashboard}>
        {(d) => {
          const most = Math.max(1, ...d.byDepartment.map((x) => x.count));
          return (
            <>
              <dl className="facts big">
                <div><dt>Visits today</dt><dd>{d.todayVisits}</dd></div>
                <div><dt>Still waiting</dt><dd>{d.waiting}</dd></div>
                <div><dt>Patients registered</dt><dd>{d.patients}</dd></div>
                {PAYMENT_ENABLED && <div><dt>Money received (test)</dt><dd>{money(d.income)}</dd></div>}
              </dl>
              {d.doctorsToVerify > 0 && <div className="note between"><span>{d.doctorsToVerify} doctor{d.doctorsToVerify > 1 ? "s are" : " is"} waiting for verification.</span><Link className="btn plain" href="/admin/doctors">Check doctors</Link></div>}
              <div className="two" style={{ marginTop: "2rem" }}>
                <section>
                  <h2>All visits by department</h2>
                  <div className="bars">{d.byDepartment.map((x) => <div key={x.name}><span>{x.name}</span><i style={{ width: `${(x.count / most) * 100}%` }} /><strong>{x.count}</strong></div>)}</div>
                </section>
                <section>
                  <h2>Low medicine stock</h2>
                  {d.lowStock.length ? <ul className="list">{d.lowStock.map((m) => <li key={m.id} className="between"><span>{m.name}</span><span className="status yellow">{m.stock} left</span></li>)}</ul> : <p>All medicines are above their order level.</p>}
                </section>
              </div>
            </>
          );
        }}
      </Load>
    </>
  );
}
