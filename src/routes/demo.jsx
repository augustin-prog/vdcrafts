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
  const withExample = example === "1" && EXAMPLE_TEMPLATE_IDS.includes(template.id);

  const project = useMemo(
    () => ({
      title: template.title,
      content: withExample ? template.build({ mapId: map }) : blankDocFor(template.id, { mapId: map }),
    }),
    [template, map, withExample],
  );

  return (
    <div>
      <EditorApp
        key={withExample ? "example" : "blank"}
        project={project}
        localMode
        insertCategory={INSERT_CATEGORY[template.id] || "all"}
        onBack={() => navigate({ to: "/" })}
        onSignup={() => navigate({ to: "/register" })}
      />
      {EXAMPLE_TEMPLATE_IDS.includes(template.id) ? (
        <button
          type="button"
          onClick={() =>
            navigate({
              to: "/demo",
              search: { template: template.id, map, example: withExample ? undefined : "1" },
            })
          }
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