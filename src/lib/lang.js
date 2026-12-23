"use client";
// Hindi and English for patient pages.
// Pages write t("Book a visit"). In Hindi, t() looks up the sentence in hindi.js.
// If a translation is missing, the English text is shown.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { hindi } from "./hindi";

const LangContext = createContext(null);
export const useLang = () => useContext(LangContext);

export function LangProvider({ children }) {
  const [lang, change] = useState("en");
  useEffect(() => {
    if (localStorage.getItem("emedical-lang") === "hi") change("hi");
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang; // helps screen readers speak correctly
  }, [lang]);
  const setLang = (next) => {
    localStorage.setItem("emedical-lang", next);
    change(next);
  };
  const t = useCallback((text) => (lang === "hi" && hindi[text]) || text, [lang]);
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}
