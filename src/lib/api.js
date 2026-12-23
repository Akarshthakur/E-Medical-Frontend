// The ONLY file that talks to the server.
// Pages call api.get("/appointments/me") and do not care
// if the answer comes from demo data or from Spring Boot.
import { API_URL, DEMO_MODE } from "./config";
import { ApiError } from "./errors";
import { clearSession, getSession } from "./session";

// The token expired or the account was disabled, so ask the user to log in again
function logOut() {
  clearSession();
  window.location.href = "/login";
}

async function call(method, path, { body, file, wantFile } = {}) {
  const token = getSession()?.token;

  if (DEMO_MODE) {
    const { handle } = await import("./demo/server");
    try {
      return await handle(method, path, { body, file, token });
    } catch (problem) {
      if (problem.status === 401 && token) logOut();
      throw problem;
    }
  }

  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (file) {
    // Files are sent as form data, not JSON
    payload = new FormData();
    payload.append("file", file);
    for (const [key, value] of Object.entries(body || {})) payload.append(key, value);
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(API_URL + path, { method, headers, body: payload });
  } catch {
    throw new ApiError(0, "OFFLINE", "Cannot reach the server. Check that the backend is running.");
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    if (response.status === 401 && token) {
      logOut();
    }
    throw new ApiError(
      response.status,
      problem.code || "ERROR",
      problem.message || "Something went wrong. Try again.",
      problem.details
    );
  }
  if (wantFile) return response.blob();
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export const api = {
  get: (path) => call("GET", path),
  post: (path, body = {}) => call("POST", path, { body }),
  patch: (path, body = {}) => call("PATCH", path, { body }),
  upload: (path, file, body) => call("POST", path, { file, body }),

  // Downloads a file and saves it on the user's device
  async download(path, name) {
    const blob = await call("GET", path, { wantFile: true });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  },
};
