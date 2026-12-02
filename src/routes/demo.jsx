import { useMemo } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import EditorApp from "@/components/editor/EditorApp";
import { templateById } from "@/lib/editor/templates";

export const Route = createFileRoute("/demo")({
  ssr: false,
  validateSearch: (search) => ({
    template: typeof search.template === "string" ? search.template : undefined,
    map: typeof search.map === "string" ? search.map : undefined,
  }),
  head: () => ({ meta: [{ title: "Essai libre — VDCrafts" }] }),
  component: DemoPage,
});

/**
 * Éditeur invité : chaque entrée ouvre le support ou l'outil demandé
 * (`?template=blank|world|france|europe|geo-sketch|history|interactive|…`
 * et `?map=` pour le fond de la carte à animer), sans authentification.
 */
function DemoPage() {
  const navigate = useNavigate();
  const { template: templateParam, map } = Route.useSearch();
  const template = templateById(templateParam || "geo-sketch");

  const project = useMemo(
    () => ({
      title: template.title,
      content: template.build({ mapId: map }),
    }),
    [template, map],
  );

  return (
    <EditorApp
      project={project}
      localMode
      onBack={() => navigate({ to: "/" })}
      onSignup={() => navigate({ to: "/register" })}
    />
  );
}