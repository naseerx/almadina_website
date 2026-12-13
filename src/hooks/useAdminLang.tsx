import { createContext, useContext, useState, ReactNode } from "react";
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

interface AdminLangValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  isUrdu: boolean;
  /** Spread on a page or dialog root: sets language, direction and font. */
  root: { lang: Lang; dir: "rtl" | "ltr" };
  rootClass: string;
}

const AdminLangContext = createContext<AdminLangValue | undefined>(undefined);

/** Admin language: Urdu by default, remembered on this device. */
export function AdminLangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readSaved);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not remembered; see above.
    }
  };

  const isUrdu = lang === "ur";

  return (
    <AdminLangContext.Provider
      value={{
        lang,
        setLang,
        isUrdu,
        root: { lang, dir: isUrdu ? "rtl" : "ltr" },
        rootClass: isUrdu ? "urdu" : "admin-en font-sans",
      }}
    >
      {children}
    </AdminLangContext.Provider>
  );
}

export function useAdminLang() {
  const ctx = useContext(AdminLangContext);
  if (!ctx) throw new Error("useAdminLang must be used within an AdminLangProvider");
  return ctx;
}
