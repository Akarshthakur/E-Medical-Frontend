"use client";
import Header from "@/components/Header";
import { Load, useLoad } from "@/components/ui";
import { showDate, showTime } from "@/lib/format";
import { useLang } from "@/lib/lang";

export default function BloodPage() {
  const { t, lang } = useLang();
  const stock = useLoad("/blood-stock");
  return (
    <>
      <Header />
      <main className="wrap" style={{ paddingTop: "2rem", paddingBottom: "3rem" }}>
        <h1>{t("Blood availability")}</h1>
        <p style={{ margin: ".5rem 0 1.5rem" }}>{t("Stock changes quickly. Call the hospital to confirm before you travel.")}</p>
        <Load from={stock}>
          {(rows) => {
            const latest = rows.map((r) => r.updatedAt).sort().at(-1);
            return (
              <>
                <div className="blood">
                  {rows.map((r) => (
                    <div key={r.id} className={r.units ? "" : "none"}>
                      <strong>{r.bloodGroup}</strong>
                      {r.units ? `${r.units} ${t("units")}` : t("Not available")}
                    </div>
                  ))}
                </div>
                <p className="quiet" style={{ marginTop: "1rem" }}>{t("Last updated")}: {showDate(latest, lang)}, {showTime(latest)}</p>
              </>
            );
          }}
        </Load>
      </main>
    </>
  );
}
