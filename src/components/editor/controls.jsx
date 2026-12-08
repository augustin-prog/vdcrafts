import { useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { PALETTE } from "@/lib/editor/constants";

export function PanelSection({ title, action, children, className, collapsible = true, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={cn("border-b border-border px-3 py-2.5", className)}>
      {title ? (
        <header className="mb-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => collapsible && setOpen((v) => !v)}
            aria-expanded={open}
            className="group flex min-w-0 flex-1 items-center gap-1 text-left"
          >
            <ChevronDown
              className={cn(
                "h-3 w-3 shrink-0 text-muted-foreground transition-transform duration-150",
                !open && "-rotate-90",
              )}
            />
            <h3 className="truncate text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground transition-colors group-hover:text-foreground">
              {title}
            </h3>
          </button>
          {action}
        </header>
      ) : null}
      {open ? <div className="space-y-2.5">{children}</div> : null}
    </section>
  );
}

export function Row({ label, children, hint }) {
  return (
    <div>
      <label className="mb-1 block text-[10.5px] font-medium text-muted-foreground">{label}</label>
      {children}
      {hint ? <p className="mt-1 text-[9.5px] leading-snug text-muted-foreground/85">{hint}</p> : null}
    </div>
  );
}

const inputClass =
  "h-7 w-full rounded-md border border-border bg-background px-2 text-[11.5px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/15";

export function TextField({ label, value, onChange, placeholder, rows, hint }) {
  const content =
    rows && rows > 1 ? (
      <textarea
        className={cn(inputClass, "h-auto resize-y py-1.5 leading-relaxed")}
        rows={rows}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    ) : (
      <input
        className={inputClass}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  if (!label) return content;
  return (
    <Row label={label} hint={hint}>
      {content}
    </Row>
  );
}

export function NumberField({ label, value, onChange, step = 1, min, max, suffix }) {
  return (
    <Row label={label}>
      <div className="flex items-center gap-1">
        <input
          type="number"
          className={cn(inputClass, "text-right tabular-nums")}
          value={Number.isFinite(value) ? Math.round(value * 10) / 10 : 0}
          step={step}
          min={min}
          max={max}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        {suffix ? <span className="shrink-0 text-[9.5px] text-muted-foreground">{suffix}</span> : null}
      </div>
    </Row>
  );
}

export function SelectField({ label, value, onChange, options, hint }) {
  return (
    <Row label={label} hint={hint}>
      <div className="relative">
        <select
          className={cn(inputClass, "cursor-pointer appearance-none pr-7")}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
      </div>
    </Row>
  );
}

export function ToggleRow({ label, checked, onChange, description }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-md py-0.5">
      <span className="min-w-0">
        <span className="block text-[11.5px] font-medium text-foreground">{label}</span>
        {description ? <span className="mt-0.5 block text-[9.5px] leading-snug text-muted-foreground">{description}</span> : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-4 w-7 shrink-0 rounded-full transition-colors",
          checked ? "bg-primary" : "bg-muted-foreground/30",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all",
            checked ? "left-3.5" : "left-0.5",
          )}
        />
      </button>
    </label>
  );
}

export function ColorField({ label = "Couleur", value, onChange, allowNone = false, compact = false }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      {label ? <label className="mb-1 block text-[10.5px] font-medium text-muted-foreground">{label}</label> : null}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Choisir une couleur"
          aria-expanded={open}
          className="h-7 w-8 shrink-0 rounded-md border border-border shadow-sm ring-1 ring-inset ring-black/5 transition-transform hover:scale-[1.03]"
          style={{
            background:
              value === "transparent"
                ? "repeating-conic-gradient(#d8dee9 0% 25%, #ffffff 0% 50%) 50% / 8px 8px"
                : value,
          }}
        >
          <span className="sr-only">{value}</span>
        </button>
        <input
          type="text"
          value={value === "transparent" ? "transparent" : value}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 min-w-0 flex-1 rounded-md border border-border bg-background px-2 font-mono text-[10px] uppercase text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
        {allowNone ? (
          <button
            type="button"
            onClick={() => onChange("transparent")}
            className="h-7 shrink-0 rounded-md border border-border px-1.5 text-[9.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Aucun
          </button>
        ) : null}
      </div>
      {open && <div className="mt-2 flex items-center gap-2 rounded-md border border-border p-2">
        <label className="relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full" style={{background:"conic-gradient(red,yellow,lime,cyan,blue,magenta,red)"}} title="Sélecteur de couleur personnalisé">
          <input type="color" aria-label="Choisir une couleur personnalisée" value={/^#[0-9a-f]{6}$/i.test(value||"")?value:"#2475ed"} onChange={e=>onChange(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0"/>
        </label><span className="text-[10px] text-muted-foreground">Couleur personnalisée : cliquez sur le cercle pour ouvrir le sélecteur.</span>
      </div>}
      {open || !compact ? (
        <div className="mt-1.5 grid grid-cols-8 gap-1">
          {PALETTE.map((c) => (
            <button
              key={c.value}
              type="button"
              title={c.name}
              onClick={() => onChange(c.value)}
              className={cn(
                "flex h-4 w-full items-center justify-center rounded-[3px] border border-black/10 transition-transform hover:scale-110",
                value === c.value && "ring-2 ring-primary ring-offset-1 ring-offset-card",
              )}
              style={{ background: c.value }}
            >
              {value === c.value ? <Check className="h-2.5 w-2.5 text-white mix-blend-difference" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function SliderField({ label, value, onChange, min = 0, max = 1, step = 0.01, suffix }) {
  const shown = suffix === "%" ? Math.round(value * 100) : suffix === "×" ? Math.round(value * 10) / 10 : Math.round(value);
  return (
    <Row label={`${label}${suffix ? ` — ${shown}${suffix}` : ""}`}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1 w-full cursor-pointer appearance-none rounded-full bg-border accent-[hsl(var(--primary))]"
      />
    </Row>
  );
}

export function Segmented({ options, value, onChange, className }) {
  return (
    <div className={cn("flex gap-0.5 rounded-md border border-border bg-muted/60 p-0.5", className)}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          aria-pressed={value === opt.value}
          className={cn(
            "flex-1 rounded-[4px] px-2 py-1 text-[10.5px] font-semibold transition-colors",
            value === opt.value
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function SmallButton({ children, onClick, icon: Icon, variant = "ghost", className, ...rest }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[10.5px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-45",
        variant === "primary" && "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
        variant === "outline" && "border border-border bg-card hover:bg-muted",
        variant === "ghost" && "text-foreground/75 hover:bg-muted hover:text-foreground",
        className,
      )}
      {...rest}
    >
      {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
      {children}
    </button>
  );
}