"use client";
import { showDate } from "@/lib/format";
import { useLang } from "@/lib/lang";

export const VITALS = {
  BP_SYSTOLIC: ["Blood pressure, upper", "mmHg"], BP_DIASTOLIC: ["Blood pressure, lower", "mmHg"],
  PULSE: ["Pulse", "per minute"], OXYGEN: ["Oxygen", "%"], TEMPERATURE: ["Temperature", "°C"],
};

// A small line chart made with SVG, so no chart library is needed
export default function VitalsChart({ readings, type }) {
  const { t, lang } = useLang();
  const points = readings.filter((r) => r.type === type).slice(-10);
  if (!points.length) return <p className="quiet">{t("No readings yet.")}</p>;
  const values = points.map((p) => p.value);
  const low = Math.min(...values) - 5;
  const high = Math.max(...values) + 5;
  // x() and y() turn a reading into a place on the drawing
  const x = (i) => (points.length === 1 ? 320 : 40 + (i * 560) / (points.length - 1));
  const y = (value) => 170 - ((value - low) / (high - low)) * 130;
  const [label, unit] = VITALS[type];
  return (
    <figure style={{ margin: 0 }}>
      <svg className="chart" viewBox="0 0 640 210" role="img" aria-label={`${t(label)}: ${values.join(", ")} ${unit}`}>
        <line x1="20" x2="620" y1="176" y2="176" stroke="var(--line)" />
        <polyline fill="none" stroke="var(--ink)" strokeWidth="2.5" points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")} />
        {points.map((p, i) => (
          <g key={p.id}>
            <circle cx={x(i)} cy={y(p.value)} r="5" fill="var(--ink)" />
            <text x={x(i)} y={y(p.value) - 12} textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--text)">{p.value}</text>
            {(i === 0 || i === points.length - 1) && <text x={x(i)} y="198" textAnchor={points.length === 1 ? "middle" : i === 0 ? "start" : "end"} fontSize="14" fill="var(--quiet)">{showDate(p.recordedAt, lang)}</text>}
          </g>
        ))}
      </svg>
      <figcaption className="quiet">{t(label)} ({unit})</figcaption>
    </figure>
  );
}
