import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { isTrashed } from "@/lib/trash";
import { getOwnedProject } from "@/lib/project-access.server";
import { boundedContentBytes } from "./project-security.js";
import { loadConfig, aiDecision, recordAiGeneration } from "@/lib/billing/entitlements.server";
import { parsePresentationReply, hasCompleteLayout, layoutResponseSchema } from "./ai-presentation-response.js";

const Input = z.object({
  projectId: z.string().min(1).max(80),
  content: z.object({
    settings: z.object({ width: z.number().finite().min(12).max(100000), height: z.number().finite().min(12).max(100000) }).passthrough(),
    pages: z.array(z.object({
      id: z.string(),
      name: z.string().optional(),
      background: z.string().optional(),
      elements: z.array(z.record(z.string(), z.any())),
    }).passthrough()).min(1).max(40),
  }).passthrough(),
  style: z.enum(["professional", "modern", "playful", "minimal", "academic"]),
  instructions: z.string().max(800).optional(),
}).strict();

const HEX = /^#[0-9a-f]{6}$/i;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const validNumber = (value) => typeof value === "number" && Number.isFinite(value);

function safeStyle(style, original) {
  if (!style || typeof style !== "object" || Array.isArray(style)) return original;
  const next = { ...original };
  for (const key of ["fill", "stroke", "textColor"]) {
    if (typeof style[key] === "string" && (HEX.test(style[key]) || style[key] === "none" || style[key] === "transparent")) next[key] = style[key];
  }
  if (validNumber(style.strokeWidth)) next.strokeWidth = clamp(style.strokeWidth, 0, 12);
  if (validNumber(style.fontSize)) next.fontSize = clamp(style.fontSize, 8, 96);
  if (["400", "500", "600", "700", "800", "900"].includes(String(style.fontWeight))) next.fontWeight = String(style.fontWeight);
  if (typeof style.italic === "boolean") next.italic = style.italic;
  if (["left", "center", "right"].includes(style.align)) next.align = style.align;
  if (["Manrope, sans-serif", "Inter, sans-serif", "Arial, sans-serif", "Georgia, serif", "system-ui, sans-serif"].includes(style.fontFamily)) next.fontFamily = style.fontFamily;
  if (validNumber(style.radius)) next.radius = clamp(style.radius, 0, 48);
  return next;
}

export const formatPresentationWithAI = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(Input)
  .handler(async ({ data, context }) => {
    try { boundedContentBytes(data.content); } catch { return {error:"Contenu invalide ou trop volumineux."}; }
    const base44 = context.getBase44();
    const project = await getOwnedProject(base44, context.user.id, data.projectId);
    if (isTrashed(project)) {
      throw Object.assign(new Error("Cette présentation n'est pas accessible."), { status: 403 });
    }

    const pages = data.content.pages;
    const elementsCount = pages.reduce((sum, page) => sum + page.elements.length, 0);
    if (elementsCount > 500) return { error: "Cette présentation contient trop d'éléments (maximum : 500)." };
    if (!pages.some(page => page.elements.some(element => !element.locked && element.visible !== false))) return { error: "Ajoutez ou déverrouillez des éléments visibles avant de lancer la mise en forme." };
    if (new Set(pages.map(page => page.id)).size !== pages.length || pages.some(page =>
      page.elements.some(element => typeof element.id !== "string" || !element.id) ||
      new Set(page.elements.map(element => element.id)).size !== page.elements.length
    )) return { error: "Les identifiants de cette présentation sont invalides." };

    // Applique le quota IA mensuel côté serveur à IA Design également.
    const config = await loadConfig(base44);
    const decision = await aiDecision(base44, { userId: context.user.id, config });
    if (!decision.allowed) {
      const messages = {
        user_quota: `Vous avez utilisé vos ${decision.limit} générations IA ce mois-ci. Passez à Pro pour bénéficier de 50 générations par mois.`,
        no_quota: "La génération IA n'est pas incluse dans votre offre actuelle.",
        budget: "Le budget IA mensuel est momentanément épuisé. Réessayez plus tard.",
        rate: "Trop de demandes IA en peu de temps. Réessayez dans une minute.",
        disabled: "La génération IA est temporairement désactivée.",
      };
      throw Object.assign(new Error(messages[decision.reason] || "Génération IA indisponible."), {
        status: 429,
        code: decision.reason,
        remaining: decision.remaining ?? 0,
      });
    }

    const summary = {
      title: project.title || "Présentation",
      canvas: { width: data.content.settings.width, height: data.content.settings.height },
      style: data.style,
      instructions: data.instructions || "",
      pages: pages.map((page, pageIndex) => ({
        id: page.id,
        index: pageIndex + 1,
        name: page.name || `Page ${pageIndex + 1}`,
        background: page.background || "#ffffff",
        elements: page.elements.map((element) => ({
          id: element.id,
          type: element.type,
          name: element.name || "",
          text: typeof element.text === "string" ? element.text.slice(0, 500) : "",
          x: element.x, y: element.y, w: element.w, h: element.h,
          rotation: element.rotation || 0,
          locked: Boolean(element.locked),
          visible: element.visible !== false,
          style: safeStyle(element.style, {}),
          dataTitle: element.chart?.title || element.table?.title || element.timeline?.title || "",
        })),
      })),
    };

    const prompt = `Tu es un directeur artistique expert en présentations pédagogiques et professionnelles. Ta mission : refaire entièrement la mise en page de TOUTES les diapositives fournies pour obtenir une présentation cohérente, lisible, soignée et visuellement forte.

RÈGLES ABSOLUES :
- Réponds uniquement avec un objet JSON valide, sans Markdown ni commentaire.
- Ne modifie jamais le texte, les données, les identifiants, les types, les images, les graphiques, les tableaux, les frises, les interactions, les animations ou le nombre d'éléments.
- Tu ne fournis que les positions, dimensions, styles visuels et fonds de page.
- Chaque identifiant de page doit apparaître exactement une fois.
- Fournis uniquement les éléments visibles et non verrouillés. Chaque identifiant de ces éléments doit apparaître exactement une fois dans sa page d'origine.
- Pour chaque élément, les quatre nombres x, y, w, h sont obligatoires, en pixels. Dans style, indique uniquement les propriétés que tu veux modifier. Une page sans élément modifiable contient elements: [].
- Conserve les proportions utiles des objets. Ne superpose pas les éléments, ne les fais pas sortir du canevas et prévois des marges régulières.
- Hiérarchise les titres, sous-titres, contenus et visuels. Utilise des tailles lisibles et un contraste élevé.
- Applique une identité visuelle commune à toutes les pages : palette courte, typographie cohérente, espacements et alignements réguliers.
- Les éléments verrouillés gardent exactement leur géométrie et leur style. Les éléments invisibles gardent leur géométrie.
- N'invente aucun contenu.

STYLE DEMANDÉ : ${data.style}
Consignes complémentaires du client : ${data.instructions || "Aucune."}

FORMAT DE SORTIE STRICT :
{"pages":[{"id":"ID_DE_PAGE","background":"#FFFFFF","elements":[{"id":"ID_EXISTANT","x":20,"y":20,"w":300,"h":80,"style":{"fill":"#FFFFFF","stroke":"#E5E7EB","strokeWidth":1,"textColor":"#17243C","fontSize":24,"fontWeight":"700","italic":false,"align":"left","fontFamily":"Manrope, sans-serif","radius":12}}]}]}

Taille du canevas : ${data.content.settings.width} × ${data.content.settings.height}. Chaque page doit être retravaillée. Voici les données :
${JSON.stringify(summary)}`;

    if (prompt.length > 300000) return { error: "La présentation est trop volumineuse pour une seule génération IA." };
    await recordAiGeneration(base44, { userId: context.user.id, config });

    // Native Base44 structured output: one request, no tools and no automatic retry.
    let result;
    try {
      result = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: layoutResponseSchema,
        add_context_from_internet: false,
      });
    } catch (error) {
      const status = Number(error?.status || error?.statusCode);
      // Do not log prompts, provider messages or project contents.
      console.warn("AI_DESIGN_V2_PROVIDER", Number.isInteger(status) ? status : "unknown");
      return { error: "Le service IA n’a pas pu générer la mise en page. Aucun changement appliqué. (DESIGN-V2-PROVIDER)" };
    }

    const generated = parsePresentationReply(result);
    if (!hasCompleteLayout(generated, pages)) {
      console.warn("AI_DESIGN_V2_INVALID_LAYOUT");
      return { error: "La proposition IA est invalide ou incomplète. Aucun changement appliqué. (DESIGN-V2-LAYOUT)" };
    }

    const pageResults = new Map(generated.pages.map((page) => [page.id, page]));
    const formattedPages = pages.map((page) => {
      const suggestion = pageResults.get(page.id);
      if (!suggestion || !Array.isArray(suggestion.elements)) throw new Error("Une page est absente de la proposition IA.");
      const suggestions = new Map(suggestion.elements.map((element) => [element.id, element]));
      const editable = page.elements.filter(element => !element.locked && element.visible !== false);
      if (suggestions.size !== editable.length || editable.some((element) => !suggestions.has(element.id))) {
        throw new Error("L'IA a modifié la liste des éléments. Aucun changement n'a été appliqué.");
      }
      const width = data.content.settings.width;
      const height = data.content.settings.height;
      const elements = page.elements.map((element) => {
        const proposed = suggestions.get(element.id);
        if (element.locked || element.visible === false) return element;
        const x = validNumber(proposed.x) ? proposed.x : element.x;
        const y = validNumber(proposed.y) ? proposed.y : element.y;
        const w = validNumber(proposed.w) ? proposed.w : element.w;
        const h = validNumber(proposed.h) ? proposed.h : element.h;
        const nextW = clamp(w, 12, width);
        const nextH = clamp(h, 12, height);
        return {
          ...element,
          x: clamp(x, 0, Math.max(0, width - nextW)),
          y: clamp(y, 0, Math.max(0, height - nextH)),
          w: nextW,
          h: nextH,
          style: safeStyle(proposed.style, element.style || {}),
        };
      });
      return {
        ...page,
        background: typeof suggestion.background === "string" && HEX.test(suggestion.background) ? suggestion.background : page.background,
        elements,
      };
    });

    return {
      content: { ...data.content, pages: formattedPages },
      summary: { pages: formattedPages.length, elements: elementsCount, style: data.style },
    };
  });
