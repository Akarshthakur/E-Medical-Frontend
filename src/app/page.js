"use client";
import Link from "next/link";
import Header from "@/components/Header";
import { Load, TokenSlip, useLoad } from "@/components/ui";
import { HOSPITAL_NAME, PAYMENT_ENABLED } from "@/lib/config";
import { useLang } from "@/lib/lang";

export default function HomePage() {
  const { t } = useLang();
  const departments = useLoad("/departments");
  return (
    <>
      <Header />
      <main>
        <div className="hero">
          <div className="wrap">
            <div>
              <h1>{t("Book your OPD visit. Watch the queue from home.")}</h1>
              <p className="lead">{t("Choose a doctor and time, get your token, and leave home when your turn is near.")}</p>
              <div className="row">
                <Link className="btn" href="/patient/book">{t("Book a visit")}</Link>
                <Link className="btn plain" href="/patient/symptoms">{t("Which doctor do I need?")}</Link>
              </div>
            </div>
            <TokenSlip title={t("Example token slip")} now={4} mine={7}>{t("2 patients are waiting before you.")}</TokenSlip>
          </div>
        </div>
        <div className="wrap">
          <div className="note bad"><strong>{t("Medical emergency?")}</strong> {t("Do not book online. Call 112 or go to the nearest hospital now.")}</div>
          <div className="two">
            <section>
              <h2>{t("Departments")}</h2>
              <Load from={departments}>{(list) => <ul className="dept">{list.map((d) => <li key={d.id}>{t(d.name)}</li>)}</ul>}</Load>
            </section>
            <section>
              <h2>{t("How a visit works")}</h2>
              <ol className="steps">
                <li>{t("Register once and get your UHID, one number for all your visits.")}</li>
                <li>{t("Pick a department, doctor and time.")}</li>
                <li>{t("Follow your token on your phone.")}</li>
                <li>{t(PAYMENT_ENABLED ? "See your prescription, lab reports and bill in your account." : "See your prescription and lab reports in your account.")}</li>
              </ol>
            </section>
          </div>
        </div>
      </main>
      <footer><div className="wrap">{HOSPITAL_NAME}. {t("Student project. Not a real hospital.")}</div></footer>
    </>
  );
}
