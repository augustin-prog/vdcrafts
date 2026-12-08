import { useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getMyProjectCount } from "@/lib/project-fns";
import { useAuth } from "@/lib/AuthContext";

/**
 * Bouton d'entrée vers la création.
 * - visiteur : ouvre directement l'éditeur (mode invité), sans inscription ;
 * - utilisateur connecté sans support : « Créer mon premier support » ouvre
 *   directement la création dans Mon espace ;
 * - utilisateur connecté avec au moins un support : « Créer un nouveau support ».
 */
export default function CreateSupportButton({ className }) {
  const { isAuthenticated, isLoadingAuth, user } = useAuth();
  const navigate = useNavigate();
  const [count, setCount] = useState(null);
  const getCount = useServerFn(getMyProjectCount);

  useEffect(() => {
    if (!isAuthenticated) {
      setCount(null);
      return undefined;
    }
    let alive = true;
    setCount(null);
    getCount()
      .then((total) => {
        if (alive) setCount(typeof total === "number" ? total : null);
      })
      .catch(() => {
        if (alive) setCount(null);
      });
    return () => {
      alive = false;
    };
  }, [isAuthenticated, user?.id, getCount]);

  const label = isLoadingAuth
    ? "Créer un support"
    : !isAuthenticated
      ? "Créer un support"
      : count === 0
        ? "Créer mon premier support"
        : count === null
          ? "Créer un support"
          : "Créer un nouveau support";

  const go = () => {
    if (isAuthenticated) navigate({ to: "/dashboard", search: { create: "1" } });
    else navigate({ to: "/demo", search: { template: "blank" } });
  };

  return (
    <button
      type="button"
      onClick={go}
      className={
        className ||
        "inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
      }
    >
      {label}
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}