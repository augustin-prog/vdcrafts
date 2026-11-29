import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { listRessources } from "@/lib/server-fns";

export const Route = createFileRoute("/guide")({
  loader: () => listRessources(),
  head: () => ({
    meta: [
      { title: "Créer une carte ou un schéma pédagogique : le guide VDCraft" },
      {
        name: "description",
        content:
          "Méthode en sept étapes pour concevoir une carte, un croquis ou un schéma pédagogique lisible : choix du message, fond de carte fiable, calques, figurés, étapes animées, test en projection et export.",
      },
    ],
  }),
  component: GuidePage,
});

const steps = [
  {
    title: "1. Choisir le message avant l'image",
    text: "Un support efficace porte une idée principale, pas cinq. Écrivez d'abord la phrase que l'élève doit retenir, puis demandez-vous quelle forme la rend évidente : une répartition, un flux, une évolution dans le temps ou une organisation interne. Le choix du type de document découle de cette phrase, jamais l'inverse.",
  },
  {
    title: "2. Partir d'un fond de carte fiable",
    text: "Utilisez un fond vectoriel dont les contours sont vérifiés : Natural Earth pour le monde et l'Europe, les contours de l'IGN pour la France. Un fond exact évite les erreurs de localisation qui décrédibilisent tout le raisonnement, et les territoires restent des objets sélectionnables que l'on peut colorer un par un.",
  },
  {
    title: "3. Construire par calques",
    text: "Un calque par famille d'information : le fond administratif, les figurés de relief, les flux, les étiquettes, les annotations. On peut alors masquer une couche pour faire apparaître une seule variable, ou verrouiller le fond avant de déplacer les figurés. Cette organisation rend aussi les corrections beaucoup plus rapides.",
  },
  {
    title: "4. Limiter le nombre de figurés",
    text: "Trois à cinq classes suffisent pour une légende lisible. Une taille de cercle proportionnelle, une épaisseur de flèche croissante et une gamme de couleurs ordonnée racontent déjà l'essentiel. Chaque figuré doit avoir une entrée de légende : un symbole non expliqué est un symbole décoratif.",
  },
  {
    title: "5. Scénariser en étapes",
    text: "Une carte qui se construit devant la classe se comprend mieux qu'une carte achevée. Découpez la démonstration en étapes : le cadre, puis les données brutes, puis les figurés, puis la conclusion. Chaque étape mémorise la scène, ce qui permet de revenir en arrière sans reconstruire le document.",
  },
  {
    title: "6. Ajouter des interactions utiles",
    text: "Un clic sur une ville pour ouvrir sa fiche, un bouton pour révéler un flux, un survol pour afficher une valeur. L'interaction sert la démonstration et ne doit jamais cacher une information indispensable derrière une manipulation que personne ne fera.",
  },
  {
    title: "7. Tester en projection, puis exporter",
    text: "Vérifiez la lisibilité à la taille réelle d'un vidéoprojecteur : contrastes, taille des étiquettes, épaisseur des traits. Exportez ensuite selon l'usage : PNG pour un espace numérique de travail, PDF pour l'impression, SVG pour une retouche graphique, fichier projet pour réutiliser le support, lien de partage pour une version interactive.",
  },
];

function GuidePage() {
  const ressources = Route.useLoaderData() || [];

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[820px] px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Guide</p>
        <h1 className="mt-2 text-[1.9rem] font-extrabold leading-tight tracking-[-0.03em] text-foreground sm:text-[2.2rem]">
          Créer une carte ou un schéma pédagogique : le guide
        </h1>
        <p className="mt-4 text-[14px] leading-relaxed text-foreground/80">
          Un support visuel réussi ne dépend pas du talent graphique, mais de trois choix : un message unique
          par vue, une hiérarchie visuelle nette et des données exactes. La méthode ci-dessous décrit comment
          construire une carte, un croquis ou un schéma scientifique qui reste lisible au fond d'une classe et
          qui résiste à la photocopie.
        </p>

        <div className="mt-8 space-y-6">
          {steps.map((step) => (
            <section key={step.title}>
              <h2 className="text-[1.02rem] font-bold tracking-[-0.015em] text-foreground">{step.title}</h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-foreground/80">{step.text}</p>
            </section>
          ))}
        </div>

        {ressources.length ? (
          <section className="mt-10">
            <h2 className="text-[1.1rem] font-bold tracking-[-0.02em] text-foreground">
              Sources de données et ressources utiles
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-foreground/75">
              Des fournisseurs de données cartographiques et des bibliothèques pédagogiques à consulter pour
              préparer un support.
            </p>
            <ul className="mt-4 space-y-2.5">
              {ressources.map((item) => (
                <li key={item.id} className="rounded-lg border border-border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-foreground">{item.title}</p>
                      <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                      <p className="mt-2 flex flex-wrap gap-1.5">
                        {item.subject ? (
                          <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">
                            {item.subject}
                          </span>
                        ) : null}
                        {item.level ? (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {item.level}
                          </span>
                        ) : null}
                      </p>
                    </div>
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-[11.5px] font-semibold text-foreground transition-colors hover:bg-muted"
                      >
                        Ouvrir <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="mt-10 flex flex-wrap gap-2">
          <Link
            to="/demo"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            Mettre la méthode en pratique <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/register"
            className="inline-flex h-9 items-center rounded-md border border-border px-4 text-[12.5px] font-semibold transition-colors hover:bg-muted"
          >
            Créer un compte
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}