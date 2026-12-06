import { createFileRoute } from "@tanstack/react-router";
import { RegisterPage } from "@/components/auth/RegisterPage";

export const Route = createFileRoute("/register")({
  ssr: false,
  head: () => ({ meta: [{ name: "robots", content: "noindex, follow" }] }),
  validateSearch: (search) => ({
    // Adresse pré-remplie : ouvre directement l'étape du code de confirmation.
    email: typeof search.email === "string" ? search.email : undefined,
    returnTo: typeof search.returnTo === "string" ? search.returnTo : undefined,
  }),
  component: RegisterPage,
});