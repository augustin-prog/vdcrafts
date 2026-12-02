import { useNavigate } from "@tanstack/react-router";
import {
  FilePlus2,
  Globe2,
  Map as MapIcon,
  PenTool,
  Landmark,
  FlaskConical,
  Brain,
  Timer,
  ChartColumn,
  Table2,
  Ruler,
  Network,
  MousePointerClick,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/AuthContext";
import { useLang } from "@/lib/i18n/LanguageContext";

/**
 * Choix du type de support ouvert par le bouton « Créer ».
 * Connecté : le support est créé depuis Mon espace avec le modèle choisi.
 * Sinon : le modèle s'ouvre dans l'essai libre, sans compte.
 */
export const CREATE_TYPES = [
  { template: "blank", fr: "Support vierge", en: "Blank file", hintFr: "Page blanche, tous les outils", hintEn: "Empty page, all tools", icon: FilePlus2 },
  { template: "geo-sketch", fr: "Croquis", en: "Sketch", hintFr: "Dessin libre et annotations", hintEn: "Free drawing and notes", icon: PenTool },
  { template: "world", fr: "Carte du monde", en: "World map", hintFr: "Fond vectoriel, territoires", hintEn: "Vector base map", icon: Globe2 },
  { template: "france", fr: "Carte de France", en: "Map of France", hintFr: "Régions et départements", hintEn: "Regions and departments", icon: MapIcon },
  { template: "history", fr: "Carte historique", en: "Historical map", hintFr: "Fonds documentés par période", hintEn: "Documented period maps", icon: Landmark },
  { template: "science", fr: "Schéma scientifique", en: "Science diagram", hintFr: "Symboles et simulations", hintEn: "Symbols and simulations", icon: FlaskConical },
  { template: "geometry", fr: "Géométrie", en: "Geometry", hintFr: "Figures et mesures", hintEn: "Shapes and measurements", icon: Ruler },
  { template: "chart", fr: "Graphique", en: "Chart", hintFr: "Données et séries", hintEn: "Data and series", icon: ChartColumn },
  { template: "data", fr: "Tableau", en: "Table", hintFr: "Grille de données", hintEn: "Data grid", icon: Table2 },
  { template: "mindmap", fr: "Carte mentale", en: "Mind map", hintFr: "Idées reliées", hintEn: "Linked ideas", icon: Brain },
  { template: "orgchart", fr: "Organigramme", en: "Flowchart", hintFr: "Cases et connexions", hintEn: "Boxes and links", icon: Network },
  { template: "timeline", fr: "Frise chronologique", en: "Timeline", hintFr: "Étapes datées", hintEn: "Dated steps", icon: Timer },
  { template: "interactive", fr: "Support interactif", en: "Interactive file", hintFr: "Boutons, QCM, animations", hintEn: "Buttons, quizzes, animations", icon: MousePointerClick },
];

export default function CreateTypeDialog({ open, onClose }) {
  const { isAuthenticated } = useAuth();
  const { lang } = useLang();
  const navigate = useNavigate();
  const L = (fr, en) => (lang === "en" ? en : fr);

  const choose = (template) => {
    onClose();
    if (isAuthenticated) {
      navigate({ to: "/dashboard", search: { create: "1", template } });
    } else {
      navigate({ to: "/demo", search: { template } });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-[15px] font-bold">{L("Que voulez-vous créer ?", "What do you want to create?")}</DialogTitle>
          <DialogDescription className="text-[12px] text-muted-foreground">
            {isAuthenticated
              ? L("Choisissez un type de support : il s'ouvre directement dans l'éditeur.", "Pick a type: it opens straight in the editor.")
              : L("Choisissez un type de support : l'essai libre s'ouvre sans compte.", "Pick a type: the free trial opens without an account.")}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-1 grid max-h-[60vh] gap-2 overflow-y-auto sm:grid-cols-2">
          {CREATE_TYPES.map((type) => (
            <button
              key={type.template}
              type="button"
              onClick={() => choose(type.template)}
              className="flex items-start gap-2.5 rounded-lg border border-border p-2.5 text-left transition-colors hover:border-primary/40 hover:bg-accent/60"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brand-cyan/12 text-brand-cyan-ink">
                <type.icon className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0">
                <span className="block text-[12.5px] font-bold text-foreground">{L(type.fr, type.en)}</span>
                <span className="block text-[11px] leading-snug text-muted-foreground">{L(type.hintFr, type.hintEn)}</span>
              </span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}