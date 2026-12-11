import { useState, useRef } from "react";
import { Loader2, Send, Check } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { sendContactMessage } from "@/lib/server-fns";
import { CONTACT_REPLY_NOTICE } from "@/lib/contact-info";
import ContactChallenge from "./ContactChallenge";

const field =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-[13px] text-foreground outline-none transition-colors focus:border-primary";

const topics = ["Question", "Signaler un bug", "Suggestion", "Données personnelles"];

export default function ContactForm() {
  const sendContact = useServerFn(sendContactMessage);
  const [form, setForm] = useState({ name: "", email: "", topic: "Question", message: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [challengeToken, setChallengeToken] = useState("");
  const [challengeVersion, setChallengeVersion] = useState(0);
  const submitting = useRef(false);
  const [error,setError]=useState("");
  const emailValid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const messageValid=form.message.trim().length>=10;

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (submitting.current || !challengeToken) return;
    if (!emailValid || !messageValid) {
      setError("Indiquez une adresse e-mail valide et un message d’au moins 10 caractères.");
      return;
    }
    submitting.current = true;
    setError("");
    setSending(true);
    try {
      const result = await sendContact({ data: {
        name: form.name.trim(),
        email: form.email.trim(),
        topic: form.topic,
        message: form.message.trim(),
        challengeToken,
      } });
      if (!result?.sent) { setError(result?.error || "L’envoi a échoué. Vérifiez le formulaire et réessayez."); return; }
      setForm({ name: "", email: "", topic: "Question", message: "" });
      setSent(true);
    } catch {
      setError("L’envoi a échoué. Vos champs sont conservés : refaites la vérification et réessayez.");
    } finally {
      submitting.current = false;
      setChallengeToken("");
      setChallengeVersion(v => v + 1);
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 shadow-card">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-success/12 text-success">
          <Check className="h-4 w-4" strokeWidth={2.6} />
        </span>
        <p className="mt-3 text-[14px] font-bold text-foreground">Message envoyé</p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
          Merci, le message est bien arrivé. {CONTACT_REPLY_NOTICE} Une réponse vous sera adressée à
          l'adresse indiquée.
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mt-4 rounded-md border border-border px-3 py-1.5 text-[12px] font-semibold transition-colors hover:bg-muted"
        >
          Écrire un autre message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[11.5px] font-semibold text-foreground">Nom (facultatif)</span>
          <input value={form.name} maxLength={120} onChange={set("name")} className={field} autoComplete="name" />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11.5px] font-semibold text-foreground">Adresse e-mail</span>
          <input
            value={form.email}
            maxLength={254}
            onChange={set("email")}
            className={field}
            type="email"
            required
            autoComplete="email"
            aria-invalid={form.email.length>0&&!emailValid}
            aria-describedby="contact-email-help"
          />
          <span id="contact-email-help" className="mt-1 block text-xs text-muted-foreground">{form.email&&!emailValid?"Saisissez une adresse complète, par exemple nom@exemple.fr.":"Adresse à laquelle nous vous répondrons."}</span>
        </label>
      </div>

      <label className="mt-3 block">
        <span className="mb-1 block text-[11.5px] font-semibold text-foreground">Sujet</span>
        <select value={form.topic} onChange={set("topic")} className={field}>
          {topics.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </select>
      </label>

      <label className="mt-3 block">
        <span className="mb-1 block text-[11.5px] font-semibold text-foreground">Message</span>
        <textarea
          value={form.message}
          onChange={set("message")}
          rows={6}
          minLength={10}
          maxLength={5000}
          required
          className={`${field} resize-y leading-relaxed`}
          aria-describedby="contact-message-help"
          placeholder="Décrivez votre question ou le problème rencontré."
        />
        <span id="contact-message-help" className="mt-1 block text-xs text-muted-foreground">{form.message.trim().length}/5000 caractères · 10 minimum</span>
      </label>

      <ContactChallenge key={challengeVersion} onToken={setChallengeToken} />

      {error&&<p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <div className="mt-4 flex flex-col gap-3">
        <p className="max-w-xs text-[11px] leading-snug text-muted-foreground">
          L'adresse indiquée sert uniquement à vous répondre. Aucune inscription à une liste de diffusion.
        </p>
        {!challengeToken&&!sending&&<p className="text-xs text-muted-foreground">Terminez la vérification ci-dessus pour pouvoir envoyer le message.</p>}
        <button
          type="submit"
          disabled={sending || !challengeToken}
          className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          {sending ? "Envoi…" : "Envoyer le message"}
        </button>
      </div>
    </form>
  );
}