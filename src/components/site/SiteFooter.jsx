import { Link } from "@tanstack/react-router";
import Logo from "@/components/brand/Logo";

export default function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo size={28} />
          <p className="mt-3 max-w-xs text-[12px] leading-relaxed text-muted-foreground">
            Éditeur pédagogique pour créer des cartes, croquis et schémas interactifs, puis les
            présenter en classe.
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Produit</p>
          <ul className="mt-2.5 space-y-1.5 text-[12px]">
            <li>
              <a href="#fonctionnalites" className="text-foreground/80 hover:text-brand-cyan-ink">
                Fonctionnalités
              </a>
            </li>
            <li>
              <a href="#cartes" className="text-foreground/80 hover:text-brand-cyan-ink">
                Fonds de cartes
              </a>
            </li>
            <li>
              <Link to="/demo" className="text-foreground/80 hover:text-brand-cyan-ink">
                Éditeur de démonstration
              </Link>
            </li>
            <li>
              <Link to="/register" className="text-foreground/80 hover:text-brand-cyan-ink">
                Créer un compte
              </Link>
            </li>
            <li>
              <Link to="/guide" className="text-foreground/80 hover:text-brand-cyan-ink">
                Guide de création
              </Link>
            </li>
            <li>
              <Link to="/a-propos" className="text-foreground/80 hover:text-brand-cyan-ink">
                À propos
              </Link>
            </li>
            <li>
              <Link to="/contact" className="text-foreground/80 hover:text-brand-cyan-ink">
                Contact
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Données</p>
          <ul className="mt-2.5 space-y-1.5 text-[12px] text-muted-foreground">
            <li>Natural Earth (domaine public)</li>
            <li>IGN — licence ouverte</li>
            <li>Fonds importables : GeoJSON, SVG</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-1 px-4 py-3 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>VDCraft — éditeur pédagogique</span>
          <span>Les créations restent votre propriété. Thème clair et sombre au choix.</span>
        </div>
      </div>
    </footer>
  );
}