import { useAdminLang } from "@/hooks/useAdminLang";

/** English / اردو buttons for the admin area. */
export default function LanguageSwitch() {
  const { lang, setLang } = useAdminLang();

  return (
    <div
      role="group"
      aria-label={lang === "ur" ? "زبان" : "Language"}
      dir="ltr"
      className="flex rounded-lg border border-white/20 overflow-hidden"
    >
      {(["en", "ur"] as const).map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-pressed={lang === option}
          onClick={() => setLang(option)}
          className={`flex-1 h-9 px-3 flex items-center justify-center text-sm transition-colors ${
            option === "ur" ? "[font-family:'Noto_Nastaliq_Urdu',serif]" : "font-sans"
          } ${lang === option ? "bg-primary text-white font-semibold" : "text-white/60 hover:text-white hover:bg-white/5"}`}
        >
          {option === "ur" ? "اردو" : "English"}
        </button>
      ))}
    </div>
  );
}
