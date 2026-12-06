import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordPage } from "@/components/auth/ForgotPasswordPage";

export const Route = createFileRoute("/forgot-password")({ ssr: false, head: () => ({ meta: [{ name: "robots", content: "noindex, follow" }] }), component: ForgotPasswordPage });