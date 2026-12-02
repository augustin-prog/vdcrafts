import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, LogIn, UserPlus, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";
import { cn } from "@/lib/utils";

/**
 * Bouton principal « Essayer VDCrafts ».
 * Connecté : ouvre directement la création. Sinon : propose le mode invité
 * ou la création d'un compte gratuit.
 */
export default function TryButton({ className, label, align = "left" }) {
  const { t } = useLang();
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const [open, setOpen] = useState(false);
  const text = label || t("nav.try");

  if (isLoadingAuth) {
    return <span className={cn("inline-block h-10 w-40 animate-pulse rounded-md bg-muted", className)} />;
  }

  if (isAuthenticated) {
    return (
      <Link
        to="/dashboard"
        search={{ create: "1" }}
        className={cn(
          "inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90",
          className,
        )}
      >
        <Sparkles className="h-4 w-4" /> {t("nav.create")}
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90",
          className,
        )}
      >
        {text} <ArrowRight className="h-4 w-4" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[15px] font-bold">{t("try.title")}</DialogTitle>
            <DialogDescription className="text-[12px] text-muted-foreground">{t("try.text")}</DialogDescription>
          </DialogHeader>
          <div className={cn("mt-1 space-y-2", align === "center" ? "text-center" : "")}>
            <Link
              to="/demo"
              onClick={() => setOpen(false)}
              className="flex items-start gap-3 rounded-lg border border-brand-cyan/35 bg-brand-cyan/5 p-3 transition-colors hover:bg-brand-cyan/10"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand-cyan/15 text-brand-cyan-ink">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="min-w-0 text-left">
                <span className="block text-[12.5px] font-bold text-foreground">{t("try.guest")}</span>
                <span className="block text-[11px] text-muted-foreground">{t("try.guestHint")}</span>
              </span>
            </Link>
            <Link
              to="/register"
              onClick={() => setOpen(false)}
              className="flex items-start gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/40 hover:bg-accent/50"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand-violet/12 text-brand-violet-ink">
                <UserPlus className="h-4 w-4" />
              </span>
              <span className="min-w-0 text-left">
                <span className="block text-[12.5px] font-bold text-foreground">{t("try.account")}</span>
                <span className="block text-[11px] text-muted-foreground">{t("try.accountHint")}</span>
              </span>
            </Link>
            <p className="pt-1 text-center text-[11px] text-muted-foreground">
              <Link to="/login" onClick={() => setOpen(false)} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                <LogIn className="h-3 w-3" /> {t("nav.login")}
              </Link>
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}