import { createFileRoute, Link } from "@tanstack/react-router";
import { Lock, Mail, Server, Settings2, Sparkles, Trash2 } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { useLang } from "@/lib/i18n/LanguageContext";

export const Route = createFileRoute("/confidentialite")({
  head: () => ({
    meta: [
      { title: "Confidentialité — VDCrafts" },
      {
        name: "description",
        content:
          "Quelles données VDCrafts conserve, où elles sont hébergées, comment fonctionne le partage privé, ce que fait l'assistant et comment télécharger ou supprimer vos données.",
      },
      { property: "og:url", content: "https://vdcrafts.com/confidentialite" },
    ],
    links: [{ rel: "canonical", href: "https://vdcrafts.com/confidentialite" }],
  }),
  component: PrivacyPage,
});

const SECTIONS = [
  {
    icon: Server,
    title: { fr: "Données conservées", en: "Data we store" },
    items: [
      { fr: "Compte : adresse e-mail, nom affiché et rôle, fournis à l'inscription ou à la connexion.", en: "Account: email address, display name and role, provided at sign-up or sign-in." },
      { fr: "Supports : le contenu de vos projets, leurs titres, dossiers, matières, tags et réglages de partage.", en: "Content: your project content, titles, folders, subjects, tags and sharing settings." },
      { fr: "Messages de contact : le nom, l'adresse et le message envoyés depuis la page Contact.", en: "Contact messages: the name, address and message sent from the Contact page." },
      { fr: "Protection anti-robot : Cloudflare Turnstile traite des signaux techniques du navigateur et de la connexion pour vérifier les envois du formulaire. VDCrafts lui transmet le jeton de vérification, pas le contenu du message.", en: "Bot protection: Cloudflare Turnstile processes technical browser and connection signals to verify contact form submissions. VDCrafts sends it the verification token, not the message content." },
      { fr: "Préférences locales : langue, thème, préférences de l'assistant, conservées dans votre navigateur.", en: "Local preferences: language, theme and assistant preferences, stored in your browser." },
    ],
  },
  {
    icon: Server,
    title: { fr: "Hébergement", en: "Hosting" },
    items: [
      { fr: "L'application et ses données sont hébergées par la plateforme Base44, qui fournit l'authentification, la base de données et le stockage.", en: "The app and its data are hosted by the Base44 platform, which provides authentication, database and storage." },
      { fr: "Les fichiers que vous importez restent liés à votre compte et ne sont pas rendus publics par défaut.", en: "Files you import stay linked to your account and are not made public by default." },
    ],
  },
  {
    icon: Lock,
    title: { fr: "Partage et accès", en: "Sharing and access" },
    items: [
      { fr: "Un support est privé par défaut : seul votre compte peut l'ouvrir.", en: "A file is private by default: only your account can open it." },
      { fr: "Un lien de partage est révocable, peut expirer à une date choisie et peut être limité à certaines adresses e-mail.", en: "A share link is revocable, can expire on a chosen date and can be limited to specific email addresses." },
      { fr: "Les permissions sont vérifiées côté serveur, y compris lorsqu'une adresse directe est ouverte.", en: "Permissions are checked server-side, including when a direct address is opened." },
    ],
  },
  {
    icon: Sparkles,
    title: { fr: "Assistant Vizio et Crafta", en: "Vizio and Crafta assistant" },
    items: [
      { fr: "L'assistant répond d'abord avec les réponses enregistrées, sans appel à l'IA ni crédit d'intégration.", en: "The assistant answers first with recorded answers, with no AI call and no integration credit." },
      { fr: "Un appel à l'IA n'a lieu que si aucune réponse enregistrée ne correspond et que les quotas le permettent.", en: "An AI call only happens when no recorded answer matches and quotas allow it." },
      { fr: "L'historique et la mémoire sont désactivés par défaut ; vous pouvez les activer et les effacer dans les paramètres.", en: "History and memory are off by default; you can enable and clear them in settings." },
    ],
  },
  {
    icon: Lock,
    title: { fr: "Publicités de démonstration", en: "Demo advertisements" },
    items: [{ fr: "Les bannières de démonstration Pontvale sont intégrées à VDCrafts. Elles ne chargent aucune régie publicitaire et ne transmettent aucune donnée à des annonceurs. Aucune publicité rémunérée n’est activée.", en: "Pontvale demo banners are built into VDCrafts. They load no advertising network and transmit no data to advertisers. Paid advertising is not enabled." }],
  },
  {
    icon: Settings2,
    title: { fr: "Vos droits", en: "Your rights" },
    items: [
      { fr: "Télécharger vos données depuis les paramètres, sous forme de fichier JSON.", en: "Download your data from settings as a JSON file." },
      { fr: "Supprimer vos supports et vos préférences depuis les paramètres, avec confirmation.", en: "Delete your files and preferences from settings, with confirmation." },
      { fr: "Demander la suppression du compte depuis la page Contact : elle est traitée par l'équipe.", en: "Request account deletion from the Contact page: it is handled by the team." },
    ],
  },
];

function PrivacyPage() {
  const { lang, tx } = useLang();

  return (
    <PageShell
      eyebrow={lang === "en" ? "Privacy" : "Confidentialité"}
      title={lang === "en" ? "Your data, plainly explained." : "Vos données, expliquées simplement."}
      intro={
        lang === "en"
          ? "This page describes only what the application actually does today. Nothing here is a promise about a service that does not exist."
          : "Cette page décrit uniquement ce que l'application fait réellement aujourd'hui. Rien ici ne promet un service qui n'existe pas."
      }
      wide
    >
      <div className="grid gap-4 md:grid-cols-2">
        {SECTIONS.map((section) => (
          <section key={tx(section.title)} className="rounded-xl border border-border bg-card p-5 shadow-card">
            <h2 className="flex items-center gap-2 text-[13px] font-bold text-foreground">
              <section.icon className="h-4 w-4 text-brand-cyan-ink" />
              {tx(section.title)}
            </h2>
            <ul className="mt-2.5 space-y-1.5">
              {section.items.map((item) => (
                <li key={tx(item)} className="flex gap-2 text-[12px] leading-relaxed text-muted-foreground">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-cyan" />
                  {tx(item)}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="flex items-center gap-2 text-[13px] font-bold text-foreground">
            <Trash2 className="h-4 w-4 text-destructive" /> {lang === "en" ? "Deletion and retention" : "Suppression et conservation"}
          </h2>
          <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
            {lang === "en"
              ? "Deleted files go to the trash and can be restored. The trash is emptied automatically after the retention period you choose in settings, 30 days by default. Permanent deletion is confirmed before it happens."
              : "Les supports supprimés vont dans la corbeille et peuvent être restaurés. La corbeille est vidée automatiquement après la durée de conservation choisie dans les paramètres, 30 jours par défaut. La suppression définitive est confirmée avant d'être appliquée."}
          </p>
          <Link to="/settings" className="mt-3 inline-flex text-[12px] font-semibold text-primary hover:underline">
            {lang === "en" ? "Open settings" : "Ouvrir les paramètres"}
          </Link>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="flex items-center gap-2 text-[13px] font-bold text-foreground">
            <Mail className="h-4 w-4 text-brand-violet-ink" /> {lang === "en" ? "Contact" : "Contact"}
          </h2>
          <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
            {lang === "en"
              ? "For any privacy request, use the contact form and choose the topic “Personal data”. No response time is guaranteed."
              : "Pour toute demande liée aux données personnelles, utilisez le formulaire de contact et choisissez le sujet « Données personnelles ». Aucun délai de réponse n'est garanti."}
          </p>
          <Link to="/contact" className="mt-3 inline-flex h-8 items-center rounded-md bg-primary px-3 text-[11.5px] font-semibold text-primary-foreground">
            {lang === "en" ? "Contact the team" : "Écrire à l'équipe"}
          </Link>
        </div>
      </div>
    </PageShell>
  );
}