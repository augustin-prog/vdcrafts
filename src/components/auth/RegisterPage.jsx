import { useSearch } from "@tanstack/react-router";
import { Lock, Mail, UserPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaScreen } from "@/components/auth/MfaParts";
import { AuthError, AuthLink, GoogleButton, OrDivider, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { authErrorText, isExistingAccount, isUndeliverable } from "@/lib/authErrors";
import { safeReturnTo } from "@/lib/authReturnTo";

const isAlreadyVerified = (err) => err?.status === 400 && /already verified/i.test(err?.message ?? "");

// Message lisible pour les refus les plus fréquents du service.
function registerMessage(text) {
  if (isUndeliverable(text)) return "Cette adresse e-mail ne peut pas recevoir de messages. Vérifiez-la, puis réessayez.";
  if (/password/i.test(text) && /(short|least|weak|minimum|8)/i.test(text)) {
    return "Le mot de passe est trop court ou trop simple. Utilisez au moins 8 caractères.";
  }
  return text;
}

/**
 * The /register page: register → OTP → verifyOtp → setToken. Registration alone
 * does not sign the user in (the account is unverified), so the code step is never
 * skipped and loginViaEmailPassword is never called right after register.
 * Opened with ?email=… (from the login screen's "unconfirmed address" path), it
 * starts on the code step and sends a fresh code.
 */
export function RegisterPage() {
  const search = useSearch({ from: "/register" });
  const prefilledEmail = typeof search.email === "string" ? search.email : "";
  const returnTo = safeReturnTo();
  const [email, setEmail] = useState(prefilledEmail);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [step, setStep] = useState(prefilledEmail ? "otp" : "form");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState(null);
  const resent = useRef(false);

  // Arrivée depuis « Saisir mon code de confirmation » : un code neuf est envoyé,
  // l'ancien ayant expiré au bout de dix minutes.
  useEffect(() => {
    if (!prefilledEmail || resent.current) return;
    resent.current = true;
    base44.auth.resendOtp(prefilledEmail).catch(() => {});
  }, [prefilledEmail]);

  async function register(e) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Les deux mots de passe ne sont pas identiques.");
      return;
    }
    setBusy(true);
    try {
      await base44.auth.register({ email, password });
      setStep("otp");
    } catch (err) {
      const text = authErrorText(err, "La création du compte a échoué. Réessayez.");
      if (isExistingAccount(text)) setStep("account_exists");
      else setError(registerMessage(text));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await base44.auth.verifyOtp({ email, otpCode });
      if (result?.mfa_required) {
        setMfaChallenge(result);
        return;
      }
      if (result?.access_token) {
        base44.auth.setToken(result.access_token);
        window.location.href = returnTo;
        return;
      }
      // Pas de session renvoyée : la connexion se fait par la page de connexion.
      window.location.href = "/login";
    } catch (err) {
      // Verified server-side but the answer never arrived: the code is spent and
      // there is no token, so the only way forward is a normal sign-in.
      if (isAlreadyVerified(err)) setStep("account_exists");
      else setError(registerMessage(authErrorText(err, "Code de confirmation invalide. Réessayez.")));
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    try {
      await base44.auth.resendOtp(email);
      setStep("otp");
      toast("Nouveau code envoyé", { description: "Vérifiez votre boîte de réception et vos indésirables." });
    } catch (err) {
      if (isAlreadyVerified(err)) setStep("account_exists");
      else setError(registerMessage(authErrorText(err, "Impossible de renvoyer le code. Réessayez.")));
    }
  }

  // The account is verified; the second sign-in step replaces the whole page and finishes signing in.
  if (mfaChallenge) return <MfaScreen><MfaFlow challenge={mfaChallenge} returnTo={returnTo} /></MfaScreen>;

  if (step === "account_exists") {
    return (
      <AuthLayout icon={UserPlus} title="Créer un compte" subtitle="Un compte existe déjà">
        <p className="mb-4 text-sm text-muted-foreground">
          L'adresse <span className="font-medium text-foreground">{email}</span> est déjà enregistrée. Connectez-vous,
          ou demandez un nouveau code si elle n'a jamais été confirmée.
        </p>
        <AuthLink
          to="/login"
          returnTo={returnTo}
          className="mb-3 inline-flex h-12 w-full items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Se connecter
        </AuthLink>
        <button
          type="button"
          onClick={resend}
          className="h-11 w-full rounded-md border border-border text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          Recevoir un nouveau code
        </button>
      </AuthLayout>
    );
  }

  if (step === "otp") {
    return (
      <AuthLayout icon={UserPlus} title="Créer un compte" subtitle="Confirmez votre adresse e-mail">
        <form onSubmit={verify}>
          <p className="mb-4 text-sm text-muted-foreground">
            Nous avons envoyé un code à 6 chiffres à <span className="font-medium text-foreground">{email}</span>.
          </p>
          <AuthError>{error}</AuthError>
          <div className="mb-6 flex justify-center">
            <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <InputOTPSlot key={i} index={i} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <SubmitButton busy={busy} busyLabel="Vérification…" disabled={busy || otpCode.length < 6}>
            Confirmer
          </SubmitButton>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Code non reçu ?{" "}
            <button type="button" onClick={resend} className="font-medium text-primary hover:underline">
              Renvoyer le code
            </button>
          </p>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icon={UserPlus} title="Créer un compte" subtitle="Gratuit, sans carte bancaire">
      <GoogleButton returnTo={returnTo} onError={(message) => setError(registerMessage(authErrorText({ message }, message)))} />
      <OrDivider />
      <AuthError>{error}</AuthError>
      <form onSubmit={register} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="register-email">E-mail</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-email" type="email" autoComplete="email" autoFocus placeholder="vous@exemple.fr" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 pl-10" disabled={busy} required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-password">Mot de passe</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-password" type="password" autoComplete="new-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" disabled={busy} required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-confirm">Confirmer le mot de passe</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-confirm" type="password" autoComplete="new-password" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-12 pl-10" disabled={busy} required />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="Création…">
          Créer mon compte
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Déjà un compte ?{" "}
        <AuthLink to="/login" returnTo={returnTo}>
          Se connecter
        </AuthLink>
      </p>
    </AuthLayout>
  );
}