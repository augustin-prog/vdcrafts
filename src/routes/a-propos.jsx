import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MapPin, ShieldCheck, Users } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

export const Route = createFileRoute("/a-propos")({
  head: () => ({
    meta: [
      { title: "À propos de VDCraft — éditeur de cartes et de schémas pédagogiques" },
      {
        name: "description",
        content:
          "VDCraft est un éditeur en ligne pour créer des cartes, croquis et schémas pédagogiques interactifs. Découvrez ce que fait l'outil, à qui il s'adresse et comment il est développé.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[820px] px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-[11px] font-bold uppercase tracking-wider text-primary">À propos</p>
        <h1 className="mt-2 text-[1.9rem] font-extrabold leading-tight tracking-[-0.03em] text-foreground sm:text-[2.2rem]">
          À propos de VDCraft
        </h1>
        <p className="mt-4 text-[14px] leading-relaxed text-foreground/80">
          VDCraft est un éditeur en ligne pour créer des cartes, des croquis et des schémas pédagogiques
          interactifs, puis les présenter en classe. L'objectif est simple : permettre à une personne qui
          ne connaît rien au graphisme de produire en quelques minutes un support clair, exact et animé.
        </p>

        <section className="mt-9">
          <h2 className="text-[1.1rem] font-bold tracking-[-0.02em] text-foreground">
            Ce que fait VDCraft
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-foreground/80">
            On part d'un fond de carte vectoriel (monde, Europe, France par régions et départements) ou
            d'une page blanche. On ajoute des figurés ponctuels, linéaires et de surface : cercles
            proportionnels, hachures, flèches courbes, flux, ports, aéroports. Chaque élément est un objet
            sélectionnable, déplaçable et modifiable, organisé en calques avec visibilité, verrouillage et
            transparence. Les territoires d'une carte se colorent individuellement au clic. On relie ensuite
            les objets entre eux : un clic sur une ville ouvre sa fiche, un bouton révèle un flux, une étape
            fait évoluer la scène.
          </p>
        </section>

        <section className="mt-7">
          <h2 className="text-[1.1rem] font-bold tracking-[-0.02em] text-foreground">
            À qui s'adresse VDCraft
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-foreground/80">
            L'outil est pensé pour les enseignants d'histoire-géographie et de sciences, les formateurs, les
            étudiants et les auteurs de supports de vulgarisation. Il sert aussi à toute personne qui doit
            expliquer une information spatiale ou un mécanisme : un compte rendu de terrain, un schéma
            fonctionnel, une carte de flux. Aucune connaissance en logiciel graphique, en code ou en
            cartographie n'est nécessaire. Le mode démonstration s'ouvre sans compte, avec un modèle complet.
          </p>
        </section>

        <section className="mt-7">
          <h2 className="text-[1.1rem] font-bold tracking-[-0.02em] text-foreground">
            Les données cartographiques
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-foreground/80">
            Les fonds fournis reposent sur des données vectorielles vérifiées, jamais sur une génération
            approximative : Natural Earth, dans le domaine public, pour le monde et l'Europe, et les contours
            de l'IGN sous licence ouverte pour la France. Des fonds GeoJSON et SVG peuvent être importés pour
            travailler sur un territoire précis.
          </p>
        </section>

        <section className="mt-7">
          <h2 className="text-[1.1rem] font-bold tracking-[-0.02em] text-foreground">
            Qui développe VDCraft
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-foreground/80">
            VDCraft est un projet indépendant, conçu et développé par son auteur. Il n'appartient à aucun
            éditeur scolaire, ne dépend d'aucun financement publicitaire et ne revend aucune donnée. Les
            créations restent la propriété de ceux qui les réalisent et restent exportables à tout moment en
            image, en PDF, en SVG ou en fichier projet.
          </p>
        </section>

        <section className="mt-7">
          <h2 className="text-[1.1rem] font-bold tracking-[-0.02em] text-foreground">
            Ce que VDCraft ne fait pas
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-foreground/80">
            VDCraft n'est ni un service de cartographie en temps réel, ni un générateur d'images par
            intelligence artificielle. Il ne remplace pas un logiciel de SIG professionnel : il privilégie la
            clarté d'un support de cours plutôt que la lourdeur d'une analyse spatiale.
          </p>
        </section>

        <div className="mt-9 grid gap-3 sm:grid-cols-3">
          {[
            { icon: MapPin, title: "Fonds vérifiés", text: "Natural Earth et IGN, licence ouverte." },
            { icon: Users, title: "Sans prérequis", text: "Aucun code, aucun logiciel à installer." },
            { icon: ShieldCheck, title: "Vos créations", text: "Exportables, jamais revendues." },
          ].map((item) => (
            <div key={item.title} className="rounded-lg border border-border bg-card p-4">
              <item.icon className="h-4 w-4 text-primary" strokeWidth={2} />
              <p className="mt-2 text-[12.5px] font-semibold text-foreground">{item.title}</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-9 flex flex-wrap gap-2">
          <Link
            to="/demo"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            Ouvrir la démo <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/guide"
            className="inline-flex h-9 items-center rounded-md border border-border px-4 text-[12.5px] font-semibold transition-colors hover:bg-muted"
          >
            Lire le guide de création
          </Link>
          <Link
            to="/contact"
            className="inline-flex h-9 items-center rounded-md border border-border px-4 text-[12.5px] font-semibold transition-colors hover:bg-muted"
          >
            Nous contacter
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}