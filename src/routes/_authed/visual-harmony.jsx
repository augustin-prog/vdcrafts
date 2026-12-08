import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Layers3, Palette, Sparkles, WandSparkles } from "lucide-react";

export const Route = createFileRoute("/_authed/visual-harmony")({
  head: () => ({ meta: [{ title: "Mise en forme IA — VDCrafts" }] }),
  component: AIPresentationPage,
});

function AIPresentationPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground transition hover:text-foreground">
          <ArrowRight className="h-3.5 w-3.5 rotate-180" /> Retour à mes présentations
        </Link>
        <div className="mt-10 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-[11px] font-bold text-primary"><Sparkles className="h-3.5 w-3.5" /> VDCrafts AI Designer</span>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-foreground sm:text-5xl">Votre présentation, entièrement repensée par l'IA.</h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">L'IA analyse toutes les diapositives de votre support et crée une mise en page complète et cohérente : composition, alignements, hiérarchie visuelle, couleurs, typographies et dimensions des éléments.</p>
          <Link to="/dashboard" className="mt-7 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90">
            Choisir une présentation <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            { icon: Layers3, title: "Tout le support", text: "Toutes les pages sont retravaillées ensemble pour garder une vraie continuité visuelle." },
            { icon: Palette, title: "Une direction artistique", text: "Choisissez un style professionnel, moderne, ludique, minimaliste ou pédagogique." },
            { icon: CheckCircle2, title: "Vos contenus préservés", text: "Textes, images, graphiques et données restent intacts. Seule la mise en forme change." },
          ].map((item) => (
            <article key={item.title} className="rounded-2xl border border-border bg-card p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><item.icon className="h-5 w-5" /></span>
              <h2 className="mt-4 text-sm font-extrabold text-foreground">{item.title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{item.text}</p>
            </article>
          ))}
        </div>

        <div className="mt-7 rounded-2xl border border-border bg-muted/30 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <WandSparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <h2 className="text-sm font-bold text-foreground">Comment lancer la mise en forme ?</h2>
              <ol className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
                <li>1. Ouvrez une présentation depuis « Mes supports ».</li>
                <li>2. Cliquez sur « IA Design » dans la barre d'outils de l'éditeur.</li>
                <li>3. Choisissez un style et ajoutez vos consignes si besoin.</li>
                <li>4. L'IA réorganise l'ensemble du support. Vous pouvez ensuite annuler avec Ctrl+Z.</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
