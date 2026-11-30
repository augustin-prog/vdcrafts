import { useLang } from "@/lib/i18n/LanguageContext";
import { cn } from "@/lib/utils";

/** Sélecteur de langue visible, mémorisé dans le navigateur. */
export default function LanguageSwitcher({ className, compact = false }) {
  const { lang, langs, setLang, t } = useLang();
  return (
    <div
      role="group"
      aria-label={t("nav.language")}
      className={cn("inline-flex items-center rounded-md border border-border bg-card p-0.5", className)}
    >
      {langs.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setLang(item.id)}
          aria-pressed={lang === item.id}
          title={item.label}
          className={cn(
            "rounded px-1.5 py-1 text-[10.5px] font-bold uppercase tracking-wide transition-colors",
            lang === item.id
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {compact ? item.short : item.label}
        </button>
      ))}
    </div>
  );
}