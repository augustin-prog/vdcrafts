import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

/** Table des comptes : rôle applicatif et offre d'abonnement restent distincts. */
export default function UsersTable({ users = [], subscriptions = [], counters = [], onSetPlan, busyKey, lang = "fr" }) {
  const L = (fr, en) => (lang === "en" ? en : fr);
  const [draft, setDraft] = useState({});

  const subByUser = useMemo(() => {
    const map = new Map();
    subscriptions.forEach((row) => map.set(row.user_id, row));
    return map;
  }, [subscriptions]);

  const counterByUser = useMemo(() => {
    const map = new Map();
    counters.filter((row) => row.scope === "user").forEach((row) => map.set(row.user_id, row));
    return map;
  }, [counters]);

  const valueFor = (user) => {
    const subscription = subByUser.get(user.id);
    const status = subscription?.status;
    const active = status === "active" || status === "trialing";
    return {
      plan: draft[user.id]?.plan ?? (active && subscription?.plan === "plus" ? "plus" : "free"),
      status: draft[user.id]?.status ?? (active ? "active" : status === "past_due" ? "past_due" : "active"),
      subscription,
      usage: counterByUser.get(user.id),
    };
  };

  return (
    <div className="thin-scrollbar overflow-x-auto">
      <table className="w-full min-w-[640px] text-left">
        <thead>
          <tr className="text-[10px] uppercase tracking-wider text-muted-foreground">
            <th className="py-1.5 pr-2 font-bold">{L("Compte", "Account")}</th>
            <th className="px-2 py-1.5 font-bold">{L("Rôle", "Role")}</th>
            <th className="px-2 py-1.5 font-bold">{L("Offre", "Plan")}</th>
            <th className="px-2 py-1.5 font-bold">{L("Statut", "Status")}</th>
            <th className="px-2 py-1.5 font-bold">{L("IA ce mois", "AI this month")}</th>
            <th className="px-2 py-1.5 font-bold" />
          </tr>
        </thead>
        <tbody>
          {users.slice(0, 200).map((user) => {
            const current = valueFor(user);
            const key = `${user.id}-${current.plan}-${current.status}`;
            return (
              <tr key={user.id} className="border-t border-border/60">
                <td className="max-w-[200px] py-1.5 pr-2">
                  <p className="truncate text-[11px] font-semibold text-foreground">{user.full_name || user.email}</p>
                  <p className="truncate text-[10px] text-muted-foreground">{user.email}</p>
                </td>
                <td className="px-2 py-1.5">
                  <span
                    className={
                      user.role === "admin"
                        ? "rounded-full bg-brand-violet/12 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-brand-violet-ink"
                        : "rounded-full bg-muted px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-muted-foreground"
                    }
                  >
                    {user.role || "user"}
                  </span>
                </td>
                <td className="px-2 py-1.5">
                  <select
                    value={current.plan}
                    onChange={(event) =>
                      setDraft((prev) => ({ ...prev, [user.id]: { ...current, plan: event.target.value } }))
                    }
                    aria-label={`${L("Offre", "Plan")} ${user.email}`}
                    className="h-7 rounded border border-border bg-background px-1 text-[10.5px]"
                  >
                    <option value="free">Free</option>
                    <option value="plus">Plus</option>
                  </select>
                </td>
                <td className="px-2 py-1.5">
                  <select
                    value={current.status}
                    onChange={(event) =>
                      setDraft((prev) => ({ ...prev, [user.id]: { ...current, status: event.target.value } }))
                    }
                    aria-label={`${L("Statut", "Status")} ${user.email}`}
                    className="h-7 rounded border border-border bg-background px-1 text-[10.5px]"
                  >
                    <option value="active">active</option>
                    <option value="past_due">past_due</option>
                    <option value="canceled">canceled</option>
                    <option value="refunded">refunded</option>
                  </select>
                </td>
                <td className="px-2 py-1.5 text-[10.5px] text-muted-foreground">
                  {current.usage?.ai_generations || 0}
                  {current.usage?.blocked ? ` · ${current.usage.blocked} ${L("refus", "denied")}` : ""}
                </td>
                <td className="px-2 py-1.5 text-right">
                  <button
                    type="button"
                    onClick={() => onSetPlan(user.id, { plan: current.plan, status: current.status })}
                    disabled={busyKey === key}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[10.5px] font-semibold hover:bg-muted disabled:opacity-50"
                  >
                    {busyKey === key ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                    {L("Appliquer", "Apply")}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}