// Change the hospital name here. Every page uses it.
export const HOSPITAL_NAME = "E-Medical";

// "demo" uses sample data in the browser. "real" calls the backend.
export const DEMO_MODE = (process.env.NEXT_PUBLIC_API_MODE || "demo") !== "real";
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";
