import { useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { PALETTE } from "@/lib/editor/constants";

export function PanelSection({ title, action, children, className }) {
  return (
    <section className={cn("border-b border-border px-3 py-3", className)}>
      {title ? (
        <header className="mb-2 flex items-center justify-between">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{title}</h3>
          {action}
        </header>
      ) : null}
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

export function Row({ label, children, hint }) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-medium text-muted-foreground">{label}</label>
      {children}
      {hint ? <p className="mt-1 text-[10px] leading-snug text-muted-foreground/80">{hint}</p> : null}
    </div>
  );
}

const inputClass =
  "w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs text-foreground outline-none transition-colors focus:border-primary";

export function TextField({ label, value, onChange, placeholder, rows, hint }) {
  const content =
    rows && rows > 1 ? (
      <textarea
        className={cn(inputClass, "resize-y leading-relaxed")}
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
          className={inputClass}
          value={Number.isFinite(value) ? Math.round(value * 10) / 10 : 0}
          step={step}
          min={min}
          max={max}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        {suffix ? <span className="text-[10px] text-muted-foreground">{suffix}</span> : null}
      </div>
    </Row>
  );
}

export function SelectField({ label, value, onChange, options, hint }) {
  return (
    <Row label={label} hint={hint}>
      <div className="relative">
        <select
          className={cn(inputClass, "appearance-none pr-7")}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      </div>
    </Row>
  );
}

export function ToggleRow({ label, checked, onChange, description }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-md py-0.5">
      <span>
        <span className="block text-xs font-medium text-foreground">{label}</span>
        {description ? <span className="mt-0.5 block text-[10px] text-muted-foreground">{description}</span> : null}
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
      {label ? <label className="mb-1 block text-[11px] font-medium text-muted-foreground">{label}</label> : null}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex h-7 w-9 items-center justify-center rounded-md border border-border"
          style={{
            background:
              value === "transparent"
                ? "repeating-conic-gradient(#d8dee9 0% 25%, #ffffff 0% 50%) 50% / 8px 8px"
                : value,
          }}
          aria-label="Choisir une couleur"
        >
          <span className="sr-only">{value}</span>
        </button>
        <input
          type="text"
          value={value === "transparent" ? "transparent" : value}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-2 py-1 font-mono text-[10px] uppercase outline-none focus:border-primary"
        />
        {allowNone ? (
          <button
            type="button"
            onClick={() => onChange("transparent")}
            className="rounded-md border border-border px-1.5 py-1 text-[10px] text-muted-foreground hover:bg-muted"
          >
            Aucun
          </button>
        ) : null}
      </div>
      {open || !compact ? (
        <div className="mt-1.5 grid grid-cols-8 gap-1">
          {PALETTE.map((c) => (
            <button
              key={c.value}
              type="button"
              title={c.name}
              onClick={() => onChange(c.value)}
              className="flex h-4 w-full items-center justify-center rounded-[3px] border border-black/10"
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
  return (
    <Row label={`${label}${suffix ? ` — ${Math.round(value * (suffix === "%" ? 100 : 1))}${suffix}` : ""}`}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[hsl(var(--primary))]"
      />
    </Row>
  );
}

export function Segmented({ options, value, onChange, className }) {
  return (
    <div className={cn("flex rounded-md border border-border bg-muted/50 p-0.5", className)}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            "flex-1 rounded px-2 py-1 text-[11px] font-semibold transition-colors",
            value === opt.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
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
        "inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors",
        variant === "primary" && "bg-primary text-primary-foreground hover:opacity-90",
        variant === "outline" && "border border-border hover:bg-muted",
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