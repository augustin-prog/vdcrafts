import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2, ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import EditorApp from "@/components/editor/EditorApp";

export const Route = createFileRoute("/_authed/editor/$projectId")({
  head: () => ({ meta: [{ title: "Éditeur — EduCroquis" }] }),
  component: EditorPage,
});

function EditorPage() {
  const { projectId } = Route.useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    base44.entities.Project.get(projectId)
      .then((p) => {
        if (alive) setProject(p);
      })
      .catch(() => {
        if (alive) setError(true);
      });
    return () => {
      alive = false;
    };
  }, [projectId]);

  if (error) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <p className="text-sm font-bold">Ce support est introuvable ou ne vous appartient pas.</p>
        <button
          type="button"
          onClick={() => navigate({ to: "/dashboard" })}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Retour à mes supports
        </button>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex h-screen items-center justify-center gap-2 bg-background text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Ouverture du support…
      </div>
    );
  }

  return (
    <EditorApp
      project={project}
      onSave={async (patch) => {
        await base44.entities.Project.update(project.id, patch);
      }}
      onBack={() => navigate({ to: "/dashboard" })}
    />
  );
}