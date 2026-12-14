import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { ThemeProvider } from "next-themes";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import AssistantWidget from "@/components/assistant/AssistantWidget";
import { AuthProvider } from "@/lib/AuthContext";
import { LanguageProvider, useLang } from "@/lib/i18n/LanguageContext";
import { Base44Scripts } from "base44:document";
import appCss from "@/index.css?url";

export const Route = createRootRoute({
  // Per-page <title>/meta come from each route's head(); this is the shared base.
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "VDCrafts — Where ideas come to life." },
      {
        name: "description",
        content:
          "VDCrafts : éditeur pédagogique pour créer des cartes, croquis, schémas et supports interactifs, puis les présenter en classe.",
      },
      { name: "theme-color", content: "#101827" },
      { property: "og:site_name", content: "VDCrafts" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "icon", type: "image/png", sizes: "512x512", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/favicon.png" },
      { rel: "stylesheet", href: appCss },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent,
});

function SkipToContent() {
  const { lang } = useLang();
  return <a className="skip-to-content" href="#main-content" onClick={event => {
    const target = document.querySelector("main, [role='main']") || document.querySelector("h1");
    if (!target) { event.preventDefault(); return; }
    event.preventDefault();
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({preventScroll:true});
    target.scrollIntoView({block:"nearest",behavior:"auto"});
  }}>{lang==="en" ? "Skip to content" : "Aller au contenu"}</a>;
}

function RootComponent() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      <LanguageProvider>
        <AuthProvider>
          <SkipToContent />
          <Outlet />
          <AssistantWidget />
          <Toaster />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

// The document. There is no index.html: the server renders <html> from here.
function RootDocument({ children }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      {/* data-react-root: the builder's preview bridge looks for #root and falls back to this. */}
      <body data-react-root="true">
        {children}
        <Base44Scripts />
        <Scripts />
      </body>
    </html>
  );
}