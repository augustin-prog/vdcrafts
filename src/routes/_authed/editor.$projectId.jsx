import { record } from "@/lib/install-app";
import { useCallback, useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, ArrowLeft } from "lucide-react";
import { saveProjectContent, getMyProject } from "@/lib/project-fns";
import EditorApp from "@/components/editor/EditorApp";
import { isTrashed } from "@/lib/trash";

export const Route = createFileRoute("/_authed/editor/$projectId")({
  head: () => ({ meta: [{ title: "Éditeur — VDCrafts" }] }),
  component: EditorPage,
});

function EditorPage() {
  const { projectId } = Route.useParams();
  const navigate = useNavigate();
  const saveProject = useServerFn(saveProjectContent);
  const getProject = useServerFn(getMyProject);
  const [project, setProject] = useState(null);
  const [error, setError] = useState(false);
  const handleSave = useCallback(async (patch) => {
    await saveProject({ data: { id: projectId, title: patch.title, content: patch.content, page_count: patch.page_count } });
    record("saved", 1);
  }, [saveProject, projectId]);

  useEffect(() => {
    let alive = true;
    getProject({ data: { id: projectId } })
      .then((p) => {
        if (!alive) return;
        if (!p || isTrashed(p)) setError(true);
        else setProject(p);
      })
      .catch(() => {
        if (alive) setError(true);
      });
    return () => {
      alive = false;
    };
  }, [projectId, getProject]);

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
      key={projectId}
      onSave={handleSave}
      onBack={() => navigate({ to: "/dashboard" })}
    />
  );
}