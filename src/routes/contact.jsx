import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, LifeBuoy } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import ContactForm from "@/components/site/ContactForm";
import { CONTACT_REPLY_NOTICE } from "@/lib/contact-info";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contacter VDCrafts — question, bug ou suggestion" },
      {
        name: "description",
        content: `Une question sur VDCrafts, un bug à signaler ou une suggestion ? Écrivez-nous depuis le formulaire de contact. ${CONTACT_REPLY_NOTICE}`,
      },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[820px] px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Contact</p>
        <h1 className="mt-2 text-[1.9rem] font-extrabold leading-tight tracking-[-0.03em] text-foreground sm:text-[2.2rem]">
          Contacter VDCrafts
        </h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-foreground/80">
          Une question sur l'éditeur, un bug à signaler, une suggestion d'amélioration ou une demande
          concernant vos données : le formulaire ci-dessous est le moyen le plus direct de nous joindre.
          Décrivez ce que vous faisiez et ce qui s'est passé, cela accélère beaucoup le diagnostic.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-3.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={2} />
            <div>
              <p className="text-[12.5px] font-semibold text-foreground">Traitement du message</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
                Le message est enregistré et notifié par e-mail aux administrateurs. {CONTACT_REPLY_NOTICE}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-3.5">
            <LifeBuoy className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={2} />
            <div>
              <p className="text-[12.5px] font-semibold text-foreground">Avant d'écrire</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
                Le <Link to="/guide" className="font-semibold text-primary hover:underline">guide de création</Link>{" "}
                répond aux questions les plus fréquentes sur les calques, les figurés et les exports.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <ContactForm />
        </div>

        <p className="mt-6 text-[11.5px] leading-relaxed text-muted-foreground">
          Pour une demande liée à un compte, précisez l'adresse e-mail utilisée pour vous connecter : cela
          permet de retrouver les supports concernés sans échange supplémentaire. Les messages sont conservés
          le temps du traitement de la demande.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}