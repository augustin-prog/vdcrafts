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

// Match the editor's effective visibility and locking, including parent layers.
export function isLayoutEditable(element, page) {
  const layer = Array.isArray(page.layers) ? page.layers.find(l => l?.id === element.layerId) : undefined;
  return !element.locked && element.visible !== false && !layer?.locked && layer?.visible !== false;
}

// Fit the actual rotated rectangle rather than just its unrotated frame.
export function safeLayoutGeometry(element, proposed, width, height) {
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const ow = Number(element.w), oh = Number(element.h);
  let w = clamp(proposed.w, 12, width), h = clamp(proposed.h, 12, height);
  if ((element.lockRatio || ["image", "line", "draw"].includes(element.type)) && ow > 0 && oh > 0 && Number.isFinite(ow) && Number.isFinite(oh)) {
    const k = Math.min(w / ow, h / oh);
    w = ow * k;
    h = oh * k;
  }
  const theta = ((Number(element.rotation) || 0) % 360) * Math.PI / 180;
  const c = Math.abs(Math.cos(theta)), s = Math.abs(Math.sin(theta));
  const k = Math.min(1, width / (w*c+h*s), height / (w*s+h*c));
  w *= k; h *= k;
  const hw = (w*c+h*s)/2, hh = (w*s+h*c)/2;
  const x = clamp(proposed.x + w/2, hw, Math.max(hw,width-hw))-w/2;
  const y = clamp(proposed.y + h/2, hh, Math.max(hh,height-hh))-h/2;
  const geometry = {x,y,w,h};
  if (["line","draw"].includes(element.type) && Array.isArray(element.points) && ow > 0 && oh > 0 && Number.isFinite(ow) && Number.isFinite(oh)) {
    geometry.points = element.points.map(p => ({...p,x:p.x*w/ow,y:p.y*h/oh}));
  }
  return geometry;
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
    const editable = page.elements.filter(element => isLayoutEditable(element, page));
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
