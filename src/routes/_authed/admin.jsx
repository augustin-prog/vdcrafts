import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Activity, ArrowLeft, Download, Inbox, Loader2, ShieldCheck, SlidersHorizontal, Users } from "lucide-react";
import { toast } from "sonner";
import Logo from "@/components/brand/Logo";
import ThemeToggle from "@/components/ui/theme-toggle";
import LanguageSwitcher from "@/components/site/LanguageSwitcher";
import QuotasEditor from "@/components/admin/QuotasEditor";
import UsersTable from "@/components/admin/UsersTable";
import AdminStatsPanel from "@/components/admin/AdminStatsPanel";
import ContactMessages from "@/components/admin/ContactMessages";
import TemporaryImageExport from "@/components/admin/TemporaryImageExport";
import { adminGetOverview, adminSetUserPlan, adminUpdateConfig } from "@/lib/billing-fns";
import { adminListMessages, adminSetMessageStatus } from "@/lib/admin-messages-fns";
import { useLang } from "@/lib/i18n/LanguageContext";
import { buildLegacyIdentityExport } from "@/lib/migration-user-export";

export const Route = createFileRoute("/_authed/admin")({
  head: () => ({ meta: [{ title: "Administration — VDCrafts" }] }),
  component: AdminPage,
});

const SECTIONS = [
  { id: "offres", fr: "Offres et quotas", en: "Plans and quotas", icon: SlidersHorizontal },
  { id: "messages", fr: "Messages", en: "Messages", icon: Inbox },
  { id: "comptes", fr: "Comptes", en: "Accounts", icon: Users },
  { id: "abonnements", fr: "Abonnements", en: "Subscriptions", icon: ShieldCheck },
  { id: "consommation", fr: "Consommation IA", en: "AI usage", icon: Activity },
];

function AdminPage() {
  const { user } = Route.useRouteContext();
  const { lang } = useLang();
  const navigate = useNavigate();
  const overview = useServerFn(adminGetOverview);
  const updateConfig = useServerFn(adminUpdateConfig);
  const setPlan = useServerFn(adminSetUserPlan);
  const listMessages = useServerFn(adminListMessages);
  const setMessageStatus = useServerFn(adminSetMessageStatus);

  const [data, setData] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [messageBusy, setMessageBusy] = useState("");

  const L = (fr, en) => (lang === "en" ? en : fr);
  const isAdmin = user?.role === "admin";

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [overviewData, messageList] = await Promise.all([overview(), listMessages()]);
      setData(overviewData);
      setMessages(Array.isArray(messageList) ? messageList : []);
    } catch (err) {
      setError(err?.message || L("Accès refusé", "Access denied"));
    } finally {
      setLoading(false);
    }
  }, [overview, listMessages, lang]);

  useEffect(() => {
    if (isAdmin) reload();
    else setLoading(false);
  }, [isAdmin, reload]);

  const usersById = useMemo(() => {
    const map = new Map();
    (data?.users || []).forEach((row) => map.set(row.id, row));
    return map;
  }, [data]);

  const saveQuotas = async ({ plans, ai, billing }) => {
    setBusy("config");
    try {
      await updateConfig({ data: { plans, ai, billing } });
      toast.success(L("Quotas enregistrés", "Quotas saved"));
      await reload();
    } catch (err) {
      toast.error(err?.message || L("Enregistrement impossible", "Save failed"));
    } finally {
      setBusy("");
    }
  };

  const applyPlan = async (userId, values) => {
    const key = `${userId}-${values.plan}-${values.status}`;
    setBusy(key);
    try {
      await setPlan({ data: { user_id: userId, plan: values.plan, status: values.status } });
      toast.success(L("Offre mise à jour", "Plan updated"));
      await reload();
    } catch (err) {
      toast.error(err?.message || L("Modification impossible", "Update failed"));
    } finally {
      setBusy("");
    }
  };

  const toggleMessage = async (row) => {
    const status = row.status === "traite" ? "nouveau" : "traite";
    setMessageBusy(row.id);
    try {
      await setMessageStatus({ data: { id: row.id, status } });
      setMessages((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? {
                ...item,
                status,
                handled_at: status === "traite" ? new Date().toISOString() : "",
                handled_by: status === "traite" ? user.email || "" : "",
              }
            : item,
        ),
      );
    } catch (err) {
      toast.error(err?.message || L("Modification impossible", "Update failed"));
    } finally {
      setMessageBusy("");
    }
  };

  const exportLegacyIds = () => {
    if (!isAdmin || loading || error || !data?.users?.length) return;
    try {
      const payload = buildLegacyIdentityExport(data.users);
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "VDCrafts-identifiants-migration.json";
      document.body.appendChild(link);
      try {
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      toast.error(L("Export impossible : vérifiez les identifiants des comptes.", "Export failed: check account identities."));
    }
  };

  const untreated = messages.filter((row) => row.status !== "traite").length;

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-sm rounded-xl border border-border bg-card p-6 text-center shadow-card">
          <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <h1 className="mt-3 text-[14px] font-bold text-foreground">{L("Accès réservé", "Restricted access")}</h1>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
            {L(
              "Cet espace est réservé aux administrateurs. Les contrôles sont aussi appliqués côté serveur.",
              "This space is reserved for administrators. Checks are also enforced server-side.",
            )}
          </p>
          <button
            type="button"
            onClick={() => navigate({ to: "/dashboard" })}
            className="mt-4 h-8 rounded-md border border-border px-3 text-[11.5px] font-semibold hover:bg-muted"
          >
            {L("Retour à mon espace", "Back to my space")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="flex h-14 items-center gap-3 border-b border-border bg-card px-3 sm:px-5">
        <button
          type="button"
          onClick={() => navigate({ to: "/dashboard" })}
          className="flex h-8 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> {L("Mon espace", "My space")}
        </button>
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" />
        <span className="hidden sm:block">
          <Logo size={24} />
        </span>
        <span className="ml-auto" />
        <LanguageSwitcher compact className="hidden sm:inline-flex" />
        <ThemeToggle className="h-8 w-8" />
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="text-[1.5rem] font-extrabold tracking-[-0.025em] text-foreground">
          {L("Administration", "Administration")}
        </h1>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {L(
            "Offres, quotas, abonnements, consommation et incidents. Le rôle administrateur et l'offre Free/Plus sont deux informations distinctes.",
            "Plans, quotas, subscriptions, usage and incidents. The administrator role and the Free/Plus plan are two separate pieces of information.",
          )}
        </p>

        <nav className="mt-4 flex flex-wrap gap-1.5">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-foreground/80 transition-colors hover:bg-accent"
            >
              <section.icon className="h-3 w-3" /> {L(section.fr, section.en)}
              {section.id === "messages" && untreated > 0 ? (
                <span className="rounded-full bg-primary px-1.5 text-[9px] font-bold text-primary-foreground">
                  {untreated}
                </span>
              ) : null}
            </a>
          ))}
        </nav>

        {loading ? (
          <div className="mt-6 space-y-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-24 animate-pulse rounded-xl border border-border bg-card" />
            ))}
          </div>
        ) : error ? (
          <p role="alert" className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-[11.5px] text-destructive">
            {error}
          </p>
        ) : data ? (
          <div className="mt-6 space-y-4">
            <TemporaryImageExport key={user.id} lang={lang} />
            <section id="offres" className="rounded-xl border border-border bg-card p-4 shadow-card">
              <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground">
                <SlidersHorizontal className="h-3.5 w-3.5 text-brand-cyan-ink" />
                {L("Offres et quotas", "Plans and quotas")}
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                {L(
                  "Les valeurs enregistrées ici sont relues et bornées par le serveur à chaque vérification de droit.",
                  "Values saved here are re-read and clamped by the server on every entitlement check.",
                )}
              </p>
              <div className="mt-3">
                <QuotasEditor config={data.config} onSave={saveQuotas} busy={busy === "config"} lang={lang} />
              </div>
            </section>

            <section id="messages" className="rounded-xl border border-border bg-card p-4 shadow-card">
              <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground">
                <Inbox className="h-3.5 w-3.5 text-brand-cyan-ink" />
                {L("Messages du formulaire de contact", "Contact form messages")}
                {untreated ? (
                  <span className="rounded-full bg-brand-yellow/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-brand-yellow-ink">
                    {untreated} {L("non traité(s)", "not handled")}
                  </span>
                ) : null}
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                {L(
                  "Chaque message est enregistré et notifié par e-mail aux administrateurs. Seuls les administrateurs peuvent lire ces messages.",
                  "Every message is stored and emailed to administrators. Only administrators can read these messages.",
                )}
              </p>
              <div className="mt-1">
                <ContactMessages
                  messages={messages}
                  onToggle={toggleMessage}
                  busyId={messageBusy}
                  lang={lang}
                />
              </div>
            </section>

            <section id="comptes" className="rounded-xl border border-border bg-card p-4 shadow-card">
              <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground">
                <Users className="h-3.5 w-3.5 text-brand-cyan-ink" />
                {L("Comptes, rôles et offres", "Accounts, roles and plans")}
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                {L(
                  "Modifier l'offre d'un compte ne change jamais son rôle applicatif, et inversement.",
                  "Changing an account's plan never changes its app role, and the reverse holds too.",
                )}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={exportLegacyIds}
                  disabled={!data.users?.length}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-[11px] font-semibold hover:bg-muted disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  {L("Exporter les identifiants (JSON)", "Export account IDs (JSON)")}
                </button>
                <span className="text-[10.5px] text-muted-foreground">
                  {L(`${data.users?.length || 0} comptes chargés · fichier privé, à comparer au total Base44`, `${data.users?.length || 0} loaded accounts · private file, compare with the Base44 total`)}
                </span>
              </div>
              <div className="mt-3">
                <UsersTable
                  users={data.users}
                  subscriptions={data.subscriptions}
                  counters={data.counters}
                  onSetPlan={applyPlan}
                  busyKey={busy}
                  lang={lang}
                />
              </div>
            </section>

            <section id="abonnements" className="rounded-xl border border-border bg-card p-4 shadow-card">
              <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-cyan-ink" />
                {L("Abonnements enregistrés", "Recorded subscriptions")}
              </h2>
              {data.subscriptions.length ? (
                <ul className="mt-2 divide-y divide-border">
                  {data.subscriptions.slice(0, 50).map((row) => (
                    <li key={row.id} className="flex flex-wrap items-center gap-2 py-1.5">
                      <span className="min-w-0 flex-1 truncate text-[11px] text-foreground">
                        {usersById.get(row.user_id)?.email || row.user_id}
                      </span>
                      <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold uppercase text-muted-foreground">
                        {row.plan}
                      </span>
                      <span
                        className={
                          row.status === "active"
                            ? "rounded-full bg-brand-green/12 px-1.5 py-0.5 text-[9px] font-bold uppercase text-brand-green-ink"
                            : row.status === "past_due"
                              ? "rounded-full bg-brand-orange/12 px-1.5 py-0.5 text-[9px] font-bold uppercase text-brand-orange-ink"
                              : "rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold uppercase text-muted-foreground"
                        }
                      >
                        {row.status}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {row.current_period_end
                          ? new Date(row.current_period_end).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR")
                          : "—"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {L("Aucun abonnement enregistré.", "No subscription recorded.")}
                </p>
              )}
            </section>

            <section id="consommation" className="rounded-xl border border-border bg-card p-4 shadow-card">
              <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground">
                <Activity className="h-3.5 w-3.5 text-brand-cyan-ink" />
                {L("Consommation IA du mois", "AI usage this month")}
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                {L(
                  `Période ${data.period}. Seuls les appels génératifs sont comptés ; la FAQ et les réponses enregistrées ne consomment rien.`,
                  `Period ${data.period}. Only generative calls are counted; the FAQ and recorded answers consume nothing.`,
                )}
              </p>
              {data.counters.length ? (
                <div className="thin-scrollbar mt-2 overflow-x-auto">
                  <table className="w-full min-w-[420px] text-left">
                    <thead>
                      <tr className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        <th className="py-1 pr-2 font-bold">{L("Compte", "Account")}</th>
                        <th className="px-2 py-1 font-bold">{L("Réponses", "Answers")}</th>
                        <th className="px-2 py-1 font-bold">{L("Crédits", "Credits")}</th>
                        <th className="px-2 py-1 font-bold">{L("Refus", "Denied")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.counters.map((row) => (
                        <tr key={row.id} className="border-t border-border/60">
                          <td className="max-w-[220px] truncate py-1 pr-2 text-[10.5px] text-foreground">
                            {row.scope === "global"
                              ? L("Total de l'application", "App total")
                              : usersById.get(row.user_id)?.email || row.user_id}
                          </td>
                          <td className="px-2 py-1 text-[10.5px] text-foreground">{row.ai_generations || 0}</td>
                          <td className="px-2 py-1 text-[10.5px] text-foreground">{row.ai_credits || 0}</td>
                          <td className="px-2 py-1 text-[10.5px] text-muted-foreground">{row.blocked || 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {L("Aucune consommation enregistrée.", "No usage recorded.")}
                </p>
              )}
            </section>

            <section className="rounded-xl border border-border bg-card p-4 shadow-card">
              <h2 className="text-[13px] font-bold text-foreground">
                {L("Statistiques, stockage et incidents", "Statistics, storage and incidents")}
              </h2>
              <div className="mt-3">
                <AdminStatsPanel
                  stats={data.stats}
                  counters={data.counters}
                  events={data.events}
                  invoices={data.invoices}
                  lang={lang}
                />
              </div>
            </section>

            {busy ? (
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" /> {L("Enregistrement…", "Saving…")}
              </p>
            ) : null}
          </div>
        ) : null}
      </main>
    </div>
  );
}