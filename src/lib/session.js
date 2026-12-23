// Remembers who is logged in.
// sessionStorage belongs to ONE browser tab, so you can log in as a patient
// in one tab and as a doctor in another tab at the same time.
const KEY = "emedical-session";

export function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}
export function saveSession(session) {
  sessionStorage.setItem(KEY, JSON.stringify(session));
}
export function clearSession() {
  sessionStorage.removeItem(KEY);
}

// The first page each role sees after login
export const HOME = {
  PATIENT: "/patient",
  DOCTOR: "/doctor",
  LAB: "/lab",
  PHARMACIST: "/pharmacy",
  ADMIN: "/admin",
};
