// All dates use Indian time, whatever the computer's own time zone is.
const ZONE = "Asia/Kolkata";

// 2026-12-23
export function dayKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date(date));
}
// Moves a day forward: addDays("2026-12-31", 1) is "2027-01-01"
export function addDays(day, count) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}
export function showDate(value, lang = "en") {
  const date = String(value).length === 10 ? new Date(`${value}T12:00:00+05:30`) : new Date(value);
  return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    timeZone: ZONE, weekday: "short", day: "numeric", month: "short",
  }).format(date);
}
export function showTime(value) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: ZONE, hour: "numeric", minute: "2-digit", hour12: true,
  }).format(new Date(value));
}
export function money(amount) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(amount);
}
