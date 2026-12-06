import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { useLang } from "@/lib/i18n/LanguageContext";

export const Route = createFileRoute("/mentions-legales")({
  head: () => ({
    meta: [
      { title: "Mentions légales — VDCrafts" },
      {
        name: "description",
        content:
          "Éditeur, hébergement, propriété intellectuelle, sources cartographiques et limites de responsabilité de la plateforme VDCrafts.",
      },
      { property: "og:url", content: "https://vdcrafts.base44.app/mentions-legales" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.base44.app/mentions-legales" }],
  }),
  component: LegalPage,
});

const SECTIONS = [
  {
    title: { fr: "Éditeur", en: "Publisher" },
    text: {
      fr: "VDCrafts est un projet de plateforme de création visuelle et interactive. Les informations d'identification légale complètes de l'éditeur (raison sociale, adresse, numéro d'immatriculation) ne sont pas publiées dans l'application à ce jour. Elles peuvent être demandées depuis la page Contact.",
      en: "VDCrafts is a visual and interactive creation platform project. The publisher's full legal identification (company name, address, registration number) is not published in the application today. It can be requested from the Contact page.",
    },
  },
  {
    title: { fr: "Hébergement", en: "Hosting" },
    text: {
      fr: "L'application est hébergée et opérée sur la plateforme Base44, qui fournit l'authentification, la base de données, le stockage des fichiers et la diffusion du site.",
      en: "The application is hosted and operated on the Base44 platform, which provides authentication, database, file storage and site delivery.",
    },
  },
  {
    title: { fr: "Propriété intellectuelle", en: "Intellectual property" },
    text: {
      fr: "Les supports que vous créez restent votre propriété. L'interface, le code et les éléments graphiques propres à VDCrafts ne peuvent pas être réutilisés sans autorisation. Les fonds de cartes conservent leurs licences d'origine, rappelées ci-dessous.",
      en: "The content you create remains yours. The VDCrafts interface, code and graphic elements may not be reused without permission. Map backgrounds keep their original licences, listed below.",
    },
  },
  {
    title: { fr: "Sources cartographiques", en: "Map data sources" },
    text: {
      fr: "Natural Earth (domaine public) pour le monde et l'Europe ; données ouvertes de l'IGN sous licence ouverte pour les fonds français ; sources documentées pour les cartes historiques. Les fonds importés par l'utilisateur restent sous sa responsabilité et sous la licence de leur auteur.",
      en: "Natural Earth (public domain) for the world and Europe; IGN open data under an open licence for French backgrounds; documented sources for historical maps. Backgrounds imported by the user remain their responsibility and under their author's licence.",
    },
  },
  {
    title: { fr: "Limites de responsabilité", en: "Limitation of liability" },
    text: {
      fr: "VDCrafts met à disposition un outil de création. Les contenus produits, les choix de représentation et les interprétations restent ceux de leurs auteurs. La plateforme ne garantit pas l'exactitude d'un support créé par un utilisateur, ni la disponibilité continue du service.",
      en: "VDCrafts provides a creation tool. Produced content, representation choices and interpretations remain those of their authors. The platform does not guarantee the accuracy of a user-created file, nor uninterrupted availability of the service.",
    },
  },
  {
    title: { fr: "Contact", en: "Contact" },
    text: {
      fr: "Toute question relative à ces mentions, à un contenu ou à un droit peut être adressée via le formulaire de contact. Aucun délai de réponse n'est garanti.",
      en: "Any question about this notice, a content item or a right can be sent through the contact form. No response time is guaranteed.",
    },
  },
];

function LegalPage() {
  const { lang, tx } = useLang();

  return (
    <PageShell
      eyebrow={lang === "en" ? "Legal notice" : "Mentions légales"}
      title={lang === "en" ? "Legal notice." : "Mentions légales."}
      intro={
        lang === "en"
          ? "Only information that is actually available is published here. Nothing is invented to fill a legal template."
          : "Seules les informations réellement disponibles sont publiées ici. Rien n'est inventé pour remplir un modèle juridique."
      }
    >
      <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-4">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-brand-yellow-ink" />
        <p className="text-[12px] leading-relaxed text-foreground/80">
          {lang === "en"
            ? "The publisher's legal identifiers must be completed by the publisher before public launch. They are not fabricated here."
            : "Les informations d'identification légale de l'éditeur doivent être complétées par l'éditeur avant la mise en ligne publique. Elles ne sont pas inventées ici."}
        </p>
      </div>

      <div className="space-y-3">
        {SECTIONS.map((section) => (
          <section key={tx(section.title)} className="rounded-xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-[14px] font-bold tracking-tight text-foreground">{tx(section.title)}</h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{tx(section.text)}</p>
          </section>
        ))}
      </div>

      <p className="mt-5 text-[11.5px] text-muted-foreground">
        <Link to="/confidentialite" className="font-semibold text-primary hover:underline">
          {lang === "en" ? "Privacy page" : "Page confidentialité"}
        </Link>
      </p>
    </PageShell>
  );
}