"use client";
import { useState } from "react";
import { Load, Problem, Status, useAction, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { showDate } from "@/lib/format";

export default function LabPage() {
  const orders = useLoad("/lab-orders", 15000);
  return (
    <>
      <h1>Test orders</h1>
      <Load from={orders}>
        {(all) => {
          const pending = all.filter((o) => o.status === "ORDERED");
          const done = all.filter((o) => o.status === "REPORTED").reverse();
          return (
            <>
              <section>
                <h2>Waiting for a report ({pending.length})</h2>
                {pending.length ? <ul className="list">{pending.map((o) => <Order key={o.id} order={o} onDone={orders.reload} />)}</ul> : <p>No tests are waiting. New orders from doctors appear here.</p>}
              </section>
              <section>
                <h2>Finished</h2>
                <ul className="list">{done.map((o) => <li key={o.id} className="between"><div><strong>{o.testName}</strong><br />{o.patientName}, {o.uhid}</div><Status value={o.status} /></li>)}</ul>
              </section>
            </>
          );
        }}
      </Load>
    </>
  );
}

function Order({ order, onDone }) {
  const [file, setFile] = useState(null);
  const { busy, error, run } = useAction();
  const upload = (e) => {
    e.preventDefault();
    // Check the name first: a report in the wrong account is a serious mistake
    if (!window.confirm(`Upload "${file.name}" for ${order.patientName}, ${order.uhid}?`)) return;
    run(async () => { await api.upload(`/lab-orders/${order.id}/report`, file); onDone(); });
  };
  return (
    <li>
      <div className="between">
        <div><strong>{order.testName}</strong><br />{order.patientName}, {order.uhid}<br /><span className="quiet">Ordered by {order.doctorName}, {showDate(order.createdAt)}</span></div>
        <form className="row" onSubmit={upload}>
          <input type="file" required accept=".pdf" aria-label={`PDF report for ${order.patientName}`} style={{ width: 250 }} onChange={(e) => setFile(e.target.files[0])} />
          <button className="btn" disabled={busy}>Upload report</button>
        </form>
      </div>
      <Problem error={error} />
    </li>
  );
}
