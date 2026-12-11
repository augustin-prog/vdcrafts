import { useMemo } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import EditorApp from "@/components/editor/EditorApp";
import { useLang } from "@/lib/i18n/LanguageContext";
import { EXAMPLE_TEMPLATE_IDS, blankDocFor, templateById } from "@/lib/editor/templates";

export const Route = createFileRoute("/demo")({
  ssr: false,
  validateSearch: (search) => ({
    template: typeof search.template === "string" ? search.template : undefined,
    map: typeof search.map === "string" ? search.map : undefined,
    example: search.example === "1" ? "1" : undefined,
  }),
  head: () => ({ meta: [{ title: "Essai libre — VDCrafts" }, { name: "robots", content: "noindex, follow" }] }),
  component: DemoPage,
});

/** Outil ouvert par défaut dans l'onglet « Insérer » selon le type choisi. */
const INSERT_CATEGORY = {
  chart: "data",
  data: "data",
  mindmap: "diagrams",
  orgchart: "diagrams",
  timeline: "diagrams",
  geometry: "geometry",
  science: "science",
  interactive: "interactive",
  world: "maps",
  france: "maps",
  europe: "maps",
  history: "maps",
  "geo-sketch": "maps",
};

/**
 * Éditeur invité : le type choisi ouvre l'outil correspondant sur une page
 * réellement vide. L'exemple reste un bouton facultatif, jamais imposé.
 */
function DemoPage() {
  const navigate = useNavigate();
  const { lang } = useLang();
  const { template: templateParam, map, example } = Route.useSearch();
  const template = templateById(templateParam || "blank");
  const withExample = template.ready || (example === "1" && EXAMPLE_TEMPLATE_IDS.includes(template.id));

  const project = useMemo(
    () => ({
      title: lang === "en" && template.titleEn ? template.titleEn : template.title,
      content: withExample ? template.build({ mapId: map, lang }) : blankDocFor(template.id, { mapId: map }),
    }),
    [template, map, withExample, lang],
  );

  return (
    <div>
      <EditorApp
        key={template.id + ":" + (withExample ? "example" : "blank")}
        project={project}
        localMode
        insertCategory={INSERT_CATEGORY[template.id] || "all"}
        onBack={() => { if (window.confirm(lang === "en" ? "Leave the demo? Export your project first if you want to keep it." : "Quitter la démo ? Exportez votre support avant de partir si vous souhaitez le conserver.")) navigate({ to: "/" }); }}
        onSignup={() => { if (window.confirm(lang === "en" ? "Create an account? Your demo project is not transferred automatically. Export it first to keep it." : "Créer un compte ? Votre support invité ne sera pas transféré automatiquement. Exportez-le d’abord pour le conserver.")) navigate({ to: "/register" }); }}
      />
      {EXAMPLE_TEMPLATE_IDS.includes(template.id) ? (
        <button
          type="button"
          onClick={() => {
            if (!window.confirm(lang === "en" ? "Replace the current demo project? Export it first to keep your work." : "Remplacer le support actuel ? Exportez-le d’abord pour conserver votre travail.")) return;
            navigate({
              to: "/demo",
              search: { template: template.id, map, example: withExample ? undefined : "1" },
            });
          }}
          className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[11.5px] font-semibold text-foreground shadow-pop transition-colors hover:bg-accent"
        >
          <Sparkles className="h-3.5 w-3.5 text-brand-violet" />
          {withExample
            ? lang === "en"
              ? "Start from a blank page"
              : "Repartir d'une page vide"
            : lang === "en"
              ? "Load an example (optional)"
              : "Charger un exemple (facultatif)"}
        </button>
      ) : null}
    </div>
  );
}