"use client";
// Small pieces used on many pages
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useLang } from "@/lib/lang";

// Loads data when a page opens. every = repeat after this many milliseconds.
// path can be null, which means "do not load yet".
export function useLoad(path, every) {
  const [state, setState] = useState({ data: null, error: null });
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!path) return;
    let active = true; // stops an old, slow answer from replacing a new one
    const load = () =>
      api.get(path)
        .then((data) => active && setState({ data, error: null, path }))
        .catch((error) => active && setState((old) => ({ data: old.path === path ? old.data : null, error, path })));
    load();
    const timer = every && setInterval(load, every);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [path, every, round]);

  const reload = useCallback(() => setRound((n) => n + 1), []);
  const fresh = state.path === path;
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, reload };
}

// Runs a button action. It stops double clicks and keeps the error message.
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const run = async (work) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      return await work();
    } catch (problem) {
      setError(problem);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run, setError };
}

export function Problem({ error }) {
  const { t } = useLang();
  return error ? <div className="note bad" role="alert">{t(error.message)}</div> : null;
}

// Shows an error, a loading text, an empty text, or the content
export function Load({ from, empty, children }) {
  const { t } = useLang();
  if (from.error && !from.data) return <Problem error={from.error} />;
  if (!from.data) return <p className="quiet">{t("Loading…")}</p>;
  if (Array.isArray(from.data) && !from.data.length && empty) return <p className="quiet">{t(empty)}</p>;
  return children(from.data);
}

export function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

const STATUS = {
  BOOKED: ["Booked", ""], IN_CONSULTATION: ["With the doctor", "yellow"], COMPLETED: ["Completed", "green"],
  CANCELLED: ["Cancelled", "red"], NO_SHOW: ["Did not come", "red"],
  ORDERED: ["Report pending", "yellow"], REPORTED: ["Report ready", "green"],
  PAID: ["Paid", "green"], UNPAID: ["Not paid", "yellow"],
  ISSUED: ["Collect medicines", "yellow"], DISPENSED: ["Medicines given", "green"],
};
export function Status({ value }) {
  const { t } = useLang();
  const [label, colour] = STATUS[value] || [value, ""];
  return <span className={`status ${colour}`}>{t(label)}</span>;
}

export function TokenSlip({ title, now, mine, children }) {
  const { t } = useLang();
  return (
    <div className="slip">
      <strong>{title}</strong>
      <div className="slip-numbers" aria-live="polite">
        <div className="now">{t("Now serving")}<strong>{now ?? "–"}</strong></div>
        <div>{t("Your token")}<strong>{mine}</strong></div>
      </div>
      <p>{children}</p>
    </div>
  );
}
