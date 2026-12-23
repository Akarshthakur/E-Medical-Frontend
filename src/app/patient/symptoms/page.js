"use client";
import Link from "next/link";
import { useState } from "react";
import { Field, Problem, useAction } from "@/components/ui";
import { api } from "@/lib/api";
import { useLang } from "@/lib/lang";

export default function SymptomsPage() {
  const { t } = useLang();
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const { busy, error, run } = useAction();
  const check = (e) => {
    e.preventDefault();
    setResult(null);
    run(async () => setResult(await api.post("/symptoms/check", { text })));
  };
  return (
    <>
      <h1>{t("Find a department")}</h1>
      <form className="narrow" onSubmit={check}>
        <Field label={t("How do you feel?")}><textarea required maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Example: fever and cough for two days")} /></Field>
        <Problem error={error} />
        <button className="btn" disabled={busy}>{t("Suggest departments")}</button>
      </form>
      <div aria-live="assertive" style={{ marginTop: "1.5rem" }}>
        {result?.emergency && (
          <div className="note bad">
            <h2>{t("This may be an emergency")}</h2>
            <p>{t("Call 112 now or go to the nearest hospital. Do not wait for an online booking.")}</p>
            <p>{t("If you are thinking about harming yourself, you can also call Tele-MANAS on 14416 at any time.")}</p>
          </div>
        )}
        {result && (
          <section>
            <h2>{result.matched ? t("Departments that may help") : t("We could not match your words. Start here:")}</h2>
            <ul className="list" style={{ maxWidth: 560 }}>
              {result.departments.map((d) => (
                <li key={d.id} className="between"><strong>{t(d.name)}</strong><Link className="btn plain" href={`/patient/book?department=${d.id}`}>{t("See doctors")}</Link></li>
              ))}
            </ul>
            <p className="quiet" style={{ marginTop: "1rem" }}>{t("This is not a diagnosis. It only matches words to a department. A doctor must examine you.")}</p>
          </section>
        )}
      </div>
    </>
  );
}
