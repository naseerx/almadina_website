import { useState } from "react";
import type { Lang } from "@/lib/installments";

const STORAGE_KEY = "admin-lang";

// Storage can be blocked (private windows, strict settings); the switch still
// works then, it just isn't remembered.
function readSaved(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "ur";
  } catch {
    return "ur";
  }
}

/** Admin language, Urdu by default, remembered on this device. */
export function useAdminLang() {
  const [lang, setLangState] = useState<Lang>(readSaved);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not remembered; see above.
    }
  };

  return { lang, setLang };
}
