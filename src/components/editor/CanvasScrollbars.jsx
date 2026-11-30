import { useRef } from "react";

const THICK = 8;
const INSET = 10;

/**
 * Barres de défilement du plan de travail : elles apparaissent dès que la vue
 * zoomée déborde de la page et se manipulent comme celles d'un navigateur.
 */
export default function CanvasScrollbars({ view, setView, rect, width, height }) {
  const drag = useRef(null);
  if (!view) return null;

  const overflowX = view.w < width - 0.5;
  const overflowY = view.h < height - 0.5;
  if (!overflowX && !overflowY) return null;

  const trackX = Math.max(rect.width - INSET * 2, 1);
  const trackY = Math.max(rect.height - INSET * 2 - THICK, 1);

  const start = (axis) => (event) => {
    event.preventDefault();
    event.stopPropagation();
    drag.current = { axis, start: axis === "x" ? event.clientX : event.clientY, from: view };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const move = (axis) => (event) => {
    const current = drag.current;
    if (!current || current.axis !== axis) return;
    event.stopPropagation();
    const delta = (axis === "x" ? event.clientX : event.clientY) - current.start;
    const total = axis === "x" ? width : height;
    const visible = axis === "x" ? current.from.w : current.from.h;
    const track = axis === "x" ? trackX : trackY;
    const next = current.from[axis] + (delta / track) * total;
    setView({ ...current.from, [axis]: Math.max(0, Math.min(total - visible, next)) });
  };

  const end = () => {
    drag.current = null;
  };

  const thumbStyle = (axis) => {
    const total = axis === "x" ? width : height;
    const visible = axis === "x" ? view.w : view.h;
    const size = Math.min(100, (visible / total) * 100);
    const pos = Math.min(100 - size, Math.max(0, (view[axis] / total) * 100));
    return axis === "x" ? { left: `${pos}%`, width: `${size}%` } : { top: `${pos}%`, height: `${size}%` };
  };

  const thumbProps = (axis) => ({
    role: "scrollbar",
    "aria-orientation": axis === "x" ? "horizontal" : "vertical",
    "aria-valuenow": Math.round((view[axis] / (axis === "x" ? width : height)) * 100),
    tabIndex: -1,
    onPointerDown: start(axis),
    onPointerMove: move(axis),
    onPointerUp: end,
    onPointerCancel: end,
  });

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {overflowX ? (
        <div
          className="pointer-events-auto absolute rounded-full bg-foreground/5"
          style={{ left: INSET, right: INSET, bottom: 4, height: THICK }}
        >
          <div
            {...thumbProps("x")}
            className="absolute inset-y-0 cursor-grab rounded-full bg-foreground/25 transition-colors hover:bg-brand-cyan/70 active:cursor-grabbing"
            style={thumbStyle("x")}
          />
        </div>
      ) : null}
      {overflowY ? (
        <div
          className="pointer-events-auto absolute rounded-full bg-foreground/5"
          style={{ top: INSET, bottom: INSET + THICK, right: 4, width: THICK }}
        >
          <div
            {...thumbProps("y")}
            className="absolute inset-x-0 cursor-grab rounded-full bg-foreground/25 transition-colors hover:bg-brand-cyan/70 active:cursor-grabbing"
            style={thumbStyle("y")}
          />
        </div>
      ) : null}
    </div>
  );
}