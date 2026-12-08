// Native structured response from Base44, with legacy text support.
export function parsePresentationReply(result) {
  if (result && typeof result === "object" && Array.isArray(result.pages)) return result;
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
  if (!generated || !Array.isArray(generated.pages) || generated.pages.length !== pages.length) return false;
  const pageResults = new Map();
  for (const page of generated.pages) {
    if (!page || typeof page.id !== "string" || !Array.isArray(page.elements) || pageResults.has(page.id)) return false;
    pageResults.set(page.id, page);
  }
  for (const page of pages) {
    const proposed = pageResults.get(page.id);
    const editable = page.elements.filter(element => !element.locked && element.visible !== false);
    if (!proposed || proposed.elements.length !== editable.length) return false;
    const ids = new Set();
    for (const element of proposed.elements) {
      if (!element || typeof element.id !== "string" || ids.has(element.id)) return false;
      if (!["x", "y", "w", "h"].every(key => typeof element[key] === "number" && Number.isFinite(element[key]))) return false;
      if (element.w <= 0 || element.h <= 0) return false;
      ids.add(element.id);
    }
    if (editable.some(element => !ids.has(element.id))) return false;
  }
  return true;
}

export const layoutResponseSchema = {
  "type": "object",
  "properties": {
    "pages": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "id": {
            "type": "string"
          },
          "background": {
            "type": "string"
          },
          "elements": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "id": {
                  "type": "string"
                },
                "x": {
                  "type": "number"
                },
                "y": {
                  "type": "number"
                },
                "w": {
                  "type": "number"
                },
                "h": {
                  "type": "number"
                },
                "style": {
                  "type": "object",
                  "properties": {
                    "fill": {
                      "type": "string"
                    },
                    "stroke": {
                      "type": "string"
                    },
                    "textColor": {
                      "type": "string"
                    },
                    "strokeWidth": {
                      "type": "number"
                    },
                    "fontSize": {
                      "type": "number"
                    },
                    "fontWeight": {
                      "type": "string"
                    },
                    "italic": {
                      "type": "boolean"
                    },
                    "align": {
                      "type": "string"
                    },
                    "fontFamily": {
                      "type": "string"
                    },
                    "radius": {
                      "type": "number"
                    }
                  }
                }
              },
              "required": [
                "id",
                "x",
                "y",
                "w",
                "h"
              ]
            }
          }
        },
        "required": [
          "id",
          "elements"
        ]
      }
    }
  },
  "required": [
    "pages"
  ]
};
