import { Link } from "@tanstack/react-router";
import { Lock, LogIn, Mail } from "lucide-react";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, GoogleButton, OrDivider, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaScreen } from "@/components/auth/MfaParts";
import { authErrorText, isEmailNotVerified } from "@/lib/authErrors";
import { loginWithMfa } from "@/lib/authMfa";
import { returnToSearch, safeReturnTo } from "@/lib/authReturnTo";

// Message affiché pour les refus les plus fréquents, dans la langue de l'application.
function loginMessage(text) {
  if (isEmailNotVerified(text)) {
    return "Votre adresse e-mail n'est pas encore confirmée. Saisissez le code à 6 chiffres reçu à l'inscription.";
  }
  if (/invalid email or password/i.test(text)) return "E-mail ou mot de passe incorrect.";
  if (/too many|rate limit|trop de/i.test(text)) return "Trop de tentatives. Patientez une minute, puis réessayez.";
  return text;
}

// The /login page. ?returnTo= (or the platform's ?from_url=) is where the visitor
// goes after signing in — the login gate and the MCP consent page send people here with it.
export function LoginPage() {
  const returnTo = safeReturnTo();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notVerified, setNotVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setNotVerified(false);
    setBusy(true);
    try {
      const result = await loginWithMfa(email, password);
      if (result.mfa_required) {
        setMfaChallenge(result);
        return;
      }
      // A hard redirect: the app re-initializes with the new session.
      window.location.href = returnTo;
    } catch (err) {
      const text = authErrorText(err, "Connexion impossible. Réessayez.");
      setNotVerified(isEmailNotVerified(text));
      setError(loginMessage(text));
      setBusy(false);
    }
  }

  // The second sign-in step (authenticator app or text message) replaces the whole page.
  if (mfaChallenge) return <MfaScreen><MfaFlow challenge={mfaChallenge} returnTo={returnTo} /></MfaScreen>;

  return (
    <AuthLayout icon={LogIn} title="Connexion" subtitle="Retrouvez vos supports et vos projets">
      <GoogleButton returnTo={returnTo} onError={(message) => setError(loginMessage(authErrorText({ message }, message)))} />
      <OrDivider />
      <AuthError>{error}</AuthError>
      {notVerified ? (
        <Link
          to="/register"
          search={{ email, ...returnToSearch(returnTo) }}
          className="mb-4 flex h-11 w-full items-center justify-center rounded-md border border-primary/40 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
        >
          Saisir mon code de confirmation
        </Link>
      ) : null}
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-email">E-mail</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-email" type="email" autoComplete="email" autoFocus placeholder="vous@exemple.fr" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Mot de passe</Label>
            <AuthLink to="/forgot-password" returnTo={returnTo} className="text-xs text-primary hover:underline">
              Mot de passe oublié ?
            </AuthLink>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-password" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="Connexion…">
          Se connecter
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Pas encore de compte ?{" "}
        <AuthLink to="/register" returnTo={returnTo}>
          Créer un compte
        </AuthLink>
      </p>
    </AuthLayout>
  );
}