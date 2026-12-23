// Change the hospital name here. Every page uses it.
export const HOSPITAL_NAME = "E-Medical";

// Payment is off by default: every service is free, so fees and bills are hidden.
// To turn it on, set this AND the backend's PAYMENT_ENABLED to true.
export const PAYMENT_ENABLED = process.env.NEXT_PUBLIC_PAYMENT_ENABLED === "true";

// "demo" uses sample data in the browser. "real" calls the backend.
export const DEMO_MODE = (process.env.NEXT_PUBLIC_API_MODE || "demo") !== "real";
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";
