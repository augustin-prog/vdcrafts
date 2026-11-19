import { useMemo } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import EditorApp from "@/components/editor/EditorApp";
import { templateById } from "@/lib/editor/templates";

export const Route = createFileRoute("/demo")({
  ssr: false,
  head: () => ({ meta: [{ title: "Démo — EduCroquis" }] }),
  component: DemoPage,
});

function DemoPage() {
  const navigate = useNavigate();
  const project = useMemo(
    () => ({
      title: "Démo — Croquis de géographie",
      content: templateById("geo-sketch").build(),
    }),
    [],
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