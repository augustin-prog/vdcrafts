import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight, Copy, Loader2, Presentation as PresentationIcon, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { getSharedProject } from "@/lib/server-fns";
import { createProject } from "@/lib/project-fns";
import Presentation from "@/components/editor/Presentation";
import ElementRenderer from "@/components/editor/ElementRenderer";

export const Route = createFileRoute("/p/$token")({
  ssr: false,
  head: () => ({ meta: [{ title: "Support partagé — VDCrafts" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }] }),
  component: SharedPage,
});

function StaticPage({ doc, pageIndex, setPageIndex }) {
  const page = doc.pages[pageIndex];
  const width = doc.settings.width;
  const height = doc.settings.height;

  return (
    <div className="flex min-h-screen flex-col bg-[#101827]">
      <div className="flex items-center gap-2 px-4 py-2 text-white/70">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/40">Consultation</span>
        <span className="ml-auto text-[11px]">
          {page.name} · {pageIndex + 1}/{doc.pages.length}
        </span>
      </div>
      <div className="flex flex-1 items-center justify-center p-4">
        <svg viewBox={`0 0 ${width} ${height}`} className="max-h-[78vh] w-full max-w-5xl rounded-lg shadow-2xl">
          <rect width={width} height={height} fill={page.background || "#ffffff"} />
          {page.layers.map((layer) => (
            <g key={layer.id} opacity={layer.opacity ?? 1} style={{ display: layer.visible === false ? "none" : undefined }}>
              {page.elements
                .filter((el) => el.layerId === layer.id && el.visible !== false)
                .map((el) => (
                  <ElementRenderer key={el.id} el={el} />
                ))}
            </g>
          ))}
        </svg>
      </div>
      <div className="flex items-center justify-center gap-3 pb-6">
        <button
          type="button"
          onClick={() => setPageIndex(Math.max(0, pageIndex - 1))}
          disabled={pageIndex === 0}
          className="rounded-full bg-white/10 p-2 text-white/70 disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setPageIndex(Math.min(doc.pages.length - 1, pageIndex + 1))}
          disabled={pageIndex === doc.pages.length - 1}
          className="rounded-full bg-white/10 p-2 text-white/70 disabled:opacity-30"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function SharedPage() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const { isAuthenticated, navigateToLogin } = useAuth();
  const createProjectFn = useServerFn(createProject);
  const [shared, setShared] = useState(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [denied, setDenied] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const [presenting, setPresenting] = useState(false);
  const [copying, setCopying] = useState(false);

  useEffect(() => {
    let alive = true;
    getSharedProject({ data: { token } })
      .then((res) => {
        if (!alive) return;
        if (!res) setMissing(true);
        else if (res.error) {
          setDenied(res.error);
          setMissing(true);
        } else setShared(res);
      })
      .catch(() => alive && setMissing(true))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [token]);

  const doc = shared?.content;
  const isPresentable = shared?.share_mode === "present" || shared?.share_mode === "edit";

  const duplicate = useCallback(async () => {
    if (!isAuthenticated) {
      navigateToLogin();
      return;
    }
    if (!shared?.allow_copy || !doc) return;
    setCopying(true);
    try {
      const created = await createProjectFn({
        data: {
          title: `${shared.title} (copie)`,
          content: JSON.parse(JSON.stringify(doc)),
          page_count: doc.pages?.length || 1,
          cover_color: shared.cover_color,
          allow_copy: true,
        },
      });
      toast.success("Support dupliqué dans votre espace");
      navigate({ to: "/editor/$projectId", params: { projectId: created.id } });
    } catch (err) {
      toast.error(err?.message || "La duplication a échoué");
    } finally {
      setCopying(false);
    }
  }, [isAuthenticated, navigateToLogin, shared, doc, navigate, createProjectFn]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center gap-2 bg-[#101827] text-xs text-white/60">
        <Loader2 className="h-4 w-4 animate-spin" /> Chargement du support…
      </div>
    );
  }

  if (missing || !doc) {
    const title =
      denied === "expired"
        ? "Ce lien de partage a expiré."
        : denied === "restricted"
          ? "Ce lien est réservé à certaines adresses."
          : "Ce lien de partage n'est plus valide.";
    const text =
      denied === "expired"
        ? "Demandez au propriétaire un nouveau lien ou une nouvelle date d'expiration."
        : denied === "restricted"
          ? isAuthenticated
            ? "Votre adresse n'est pas dans la liste des personnes autorisées par le propriétaire."
            : "Connectez-vous avec une adresse autorisée par le propriétaire pour ouvrir ce support."
          : "Le propriétaire a peut-être désactivé le partage. Demandez-lui un nouveau lien.";
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <p className="text-sm font-bold">{title}</p>
        <p className="max-w-sm text-xs text-muted-foreground">{text}</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {denied === "restricted" && !isAuthenticated ? (
            <button
              type="button"
              onClick={() => navigateToLogin()}
              className="rounded-lg border border-border px-3 py-2 text-xs font-bold hover:bg-muted"
            >
              Se connecter
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => navigate({ to: "/" })}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Découvrir VDCrafts
          </button>
        </div>
      </div>
    );
  }

  if (presenting && isPresentable) {
    return (
      <Presentation
        doc={doc}
        title={shared.title}
        onExit={() => setPresenting(false)}
        onSaveChanges={() => setPresenting(false)}
      />
    );
  }

  return (
    <div className="relative">
      <div className="absolute right-4 top-3 z-10 flex items-center gap-2">
        {shared.allow_copy ? (
          <button
            type="button"
            onClick={duplicate}
            disabled={copying}
            className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur hover:bg-white/20"
          >
            {copying ? <Loader2 className="h-3 w-3 animate-spin" /> : <Copy className="h-3 w-3" />}
            Dupliquer dans mon espace
          </button>
        ) : null}
        {isPresentable ? (
          <button
            type="button"
            onClick={() => setPresenting(true)}
            className="flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground"
          >
            <PresentationIcon className="h-3 w-3" /> Lancer la présentation
          </button>
        ) : null}
      </div>
      <StaticPage doc={doc} pageIndex={Math.min(pageIndex, doc.pages.length - 1)} setPageIndex={setPageIndex} />
    </div>
  );
}