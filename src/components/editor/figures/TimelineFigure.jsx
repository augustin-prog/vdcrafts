import { formatTimelineDate, parseTimelineDate } from "@/lib/editor/dataModel";

const CATEGORY_COLORS = ["#2475ED", "#12CBE8", "#28C98B", "#FACC35", "#8B5CF6", "#FB923C", "#EC65B4"];

function niceStep(raw) {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / pow;
  const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return mult * pow;
}

function wrapText(text, max) {
  const words = String(text ?? "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  words.forEach((word) => {
    if (!line) line = word;
    else if (`${line} ${word}`.length <= max) line += ` ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  });
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

export default function TimelineFigure({ timeline = {}, w, h, style = {} }) {
  const events = Array.isArray(timeline.events) ? timeline.events : [];
  const categories = Array.isArray(timeline.categories) ? timeline.categories : [];
  const vertical = timeline.orientation === "vertical";
  const proportional = timeline.scale !== "free";
  const ink = style.textColor || "#0b1b33";
  const axisColor = timeline.lineColor || style.stroke || "#2475ED";
  const font = style.fontFamily || "Manrope, sans-serif";
  const fs = Math.max(8, Math.min(15, Math.min(w, h) / 28)) * (Number(timeline.fontScale) || 1);

  const parsed = events.map((event, index) => {
    const start = parseTimelineDate(event.start ?? event.year ?? "");
    const end = event.end ? parseTimelineDate(event.end) : { value: null };
    return { event, index, start: start.value, end: end.value, error: start.error };
  });
  const valid = parsed.filter((item) => item.start !== null);

  if (!valid.length) {
    return (
      <g>
        {timeline.title ? (
          <text x={fs} y={fs * 1.6} fontSize={fs * 1.1} fontWeight="800" fill={ink} fontFamily={font}>
            {timeline.title}
          </text>
        ) : null}
        <text x={w / 2} y={h / 2} textAnchor="middle" fontSize={fs} fill={ink} fillOpacity="0.55" fontFamily={font}>
          Saisissez au moins une date pour afficher la frise.
        </text>
      </g>
    );
  }

  const bounds = valid.flatMap((item) => (item.end !== null ? [item.start, item.end] : [item.start]));
  let min = Math.min(...bounds);
  let max = Math.max(...bounds);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const span = max - min;
  min -= span * 0.08;
  max += span * 0.08;

  const area = vertical
    ? { start: fs * 3, end: h - fs * 2.6 }
    : { start: fs * 2.4, end: w - fs * 2.4 };
  const axisAt = vertical ? Math.max(fs * 4.6, w * 0.32) : h * 0.52;

  const ratio = (value, index) => {
    if (!proportional) return valid.length > 1 ? index / (valid.length - 1) : 0.5;
    return (value - min) / (max - min);
  };
  const along = (value, index) => area.start + (area.end - area.start) * ratio(value, index);

  const unit = timeline.unit && timeline.unit !== "auto" ? timeline.unit : span > 400 ? "century" : span > 12 ? "year" : "day";
  const step = unit === "century" ? (span > 1200 ? 500 : span > 600 ? 200 : 100) : niceStep(span / 6);
  const ticks = [];
  for (let tick = Math.ceil(min / step) * step; tick <= max; tick += step) ticks.push(tick);

  const lanes = new Map();
  valid.forEach((item) => {
    const key = Math.round(ratio(item.start, item.index) * 160) / 160;
    const lane = lanes.get(key) || 0;
    lanes.set(key, lane + 1);
    item.position = ratio(item.start, item.index);
    item.lane = lane;
  });

  const colorFor = (event, index) => {
    const category = categories.find((c) => c.id === event.categoryId);
    if (category?.color) return category.color;
    if (event.color) return event.color;
    return CATEGORY_COLORS[index % CATEGORY_COLORS.length];
  };

  const markerSize = Math.max(3.4, fs * 0.42);

  return (
    <g>
      {timeline.title ? (
        <text x={fs * 1.2} y={fs * 1.7} fontSize={fs * 1.12} fontWeight="800" fill={ink} fontFamily={font}>
          {timeline.title}
        </text>
      ) : null}

      <line
        x1={vertical ? axisAt : area.start}
        y1={vertical ? area.start : axisAt}
        x2={vertical ? axisAt : area.end}
        y2={vertical ? area.end : axisAt}
        stroke={axisColor}
        strokeWidth={Math.max(1.6, fs * 0.16)}
        strokeLinecap="round"
      />
      <polygon
        points={
          vertical
            ? `${axisAt},${area.end + fs * 0.5} ${axisAt - fs * 0.36},${area.end} ${axisAt + fs * 0.36},${area.end}`
            : `${area.end + fs * 0.5},${axisAt} ${area.end},${axisAt - fs * 0.36} ${area.end},${axisAt + fs * 0.36}`
        }
        fill={axisColor}
      />

      {ticks.map((tick) => {
        const position = along(tick, 0);
        const label = formatTimelineDate(tick, unit);
        return (
          <g key={`tick${tick}`}>
            <line
              x1={vertical ? axisAt - fs * 0.35 : position}
              y1={vertical ? position : axisAt - fs * 0.35}
              x2={vertical ? axisAt + fs * 0.35 : position}
              y2={vertical ? position : axisAt + fs * 0.35}
              stroke={axisColor}
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            <text
              x={vertical ? axisAt - fs * 0.7 : position}
              y={vertical ? position + fs * 0.3 : axisAt - fs * 0.8}
              textAnchor={vertical ? "end" : "middle"}
              fontSize={fs * 0.72}
              fill={ink}
              fillOpacity="0.55"
              fontFamily={font}
            >
              {label}
            </text>
          </g>
        );
      })}

      {valid.map((item) => {
        const { event } = item;
        const color = colorFor(event, item.index);
        const position = along(item.start, item.index);
        const laneOffset = item.lane * fs * 1.9;
        const above = item.index % 2 === 0;
        const labelPosition = vertical
          ? { x: axisAt + fs * 1.1 + laneOffset, y: position }
          : { x: position, y: axisAt + (above ? -1 : 1) * (fs * 1.5 + laneOffset) };
        const anchor = vertical ? "start" : "middle";
        const dateLabel = formatTimelineDate(item.start, "auto");
        const periodEnd = item.end !== null ? along(item.end, item.index) : null;
        const descriptionLines = timeline.showDescriptions && event.description ? wrapText(event.description, 26) : [];
        const animation = timeline.animate
          ? { className: "timeline-reveal", style: { animationDelay: `${Math.min(item.index * 90, 900)}ms` } }
          : {};

        return (
          <g key={event.id || item.index} {...animation}>
            {periodEnd !== null ? (
              <line
                x1={vertical ? axisAt : Math.min(position, periodEnd)}
                y1={vertical ? Math.min(position, periodEnd) : axisAt}
                x2={vertical ? axisAt : Math.max(position, periodEnd)}
                y2={vertical ? Math.max(position, periodEnd) : axisAt}
                stroke={color}
                strokeOpacity="0.45"
                strokeWidth={Math.max(4, fs * 0.5)}
                strokeLinecap="round"
              />
            ) : null}
            <line
              x1={vertical ? axisAt : position}
              y1={vertical ? position : axisAt}
              x2={vertical ? axisAt + fs * 0.7 : position}
              y2={vertical ? position : axisAt + (above ? -1 : 1) * fs * 0.9}
              stroke={color}
              strokeOpacity="0.5"
              strokeWidth="1.2"
            />
            <circle cx={vertical ? axisAt : position} cy={vertical ? position : axisAt} r={markerSize} fill="#ffffff" stroke={color} strokeWidth={Math.max(2, fs * 0.2)}>
              <title>{`${dateLabel} — ${event.label || ""}${event.description ? ` · ${event.description}` : ""}`}</title>
            </circle>
            <text
              x={labelPosition.x}
              y={labelPosition.y - fs * 0.2}
              textAnchor={anchor}
              fontSize={fs * 0.88}
              fontWeight="800"
              fill={color}
              fontFamily={font}
            >
              {dateLabel}
            </text>
            <text
              x={labelPosition.x}
              y={labelPosition.y + fs * 0.95}
              textAnchor={anchor}
              fontSize={fs * 0.8}
              fill={ink}
              fillOpacity="0.82"
              fontFamily={font}
            >
              {wrapText(event.label || "", vertical ? 30 : 20)[0] || ""}
            </text>
            {descriptionLines.map((line, index) => (
              <text
                key={index}
                x={labelPosition.x}
                y={labelPosition.y + fs * (1.95 + index * 0.95)}
                textAnchor={anchor}
                fontSize={fs * 0.7}
                fill={ink}
                fillOpacity="0.6"
                fontFamily={font}
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}
    </g>
  );
}