// Accept both non-streaming TanStack AI response shapes and validate the layout IDs.
export function parsePresentationReply(result) {
  const text = typeof result === "string" ? result : result?.text;
  if (typeof text !== "string" || !text.trim() || text.length > 2000000) return null;
  const raw = text.trim();
  const candidates = [raw];
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) candidates.push(fenced[1].trim());
  const first = raw.indexOf("{"), last = raw.lastIndexOf("}");
  if (first >= 0 && last > first) candidates.push(raw.slice(first, last + 1));
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && Array.isArray(parsed.pages)) return parsed;
    } catch { /* Try the next supported response format. */ }
  }
  return null;
}

export function hasCompleteLayout(generated, pages) {
  if (!generated || generated.pages.length !== pages.length) return false;
  const pageResults = new Map();
  for (const page of generated.pages) {
    if (!page || typeof page.id !== "string" || !Array.isArray(page.elements) || pageResults.has(page.id)) return false;
    pageResults.set(page.id, page);
  }
  for (const page of pages) {
    const proposed = pageResults.get(page.id);
    if (!proposed || proposed.elements.length !== page.elements.length) return false;
    const ids = new Set();
    for (const element of proposed.elements) {
      if (!element || typeof element.id !== "string" || ids.has(element.id)) return false;
      ids.add(element.id);
    }
    if (page.elements.some(element => !ids.has(element.id))) return false;
  }
  return true;
}
