import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Slider } from "./ui/slider";
import { Switch } from "./ui/switch";

/*
 * Form building blocks for the dashboard. Inside the profile editor every
 * Panel becomes a numbered section (01, 02, …) via a CSS counter in
 * workspace.css; elsewhere it renders as a flat bordered panel.
 */
export const Panel = ({
  title,
  desc,
  children,
  className = "",
  testid,
  defaultOpen = true,
  action,
}) => {
  const [mobileOpen, setMobileOpen] = useState(defaultOpen);
  const collapsible = Boolean(title);
  return (
    <section data-testid={testid} className={`ws-section ${className}`}>
      {collapsible && (
        <header className="ws-section-head">
          <span className="ws-section-number" aria-hidden="true" />
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-2xl text-foreground">
                <button
                  type="button"
                  onClick={() => setMobileOpen((open) => !open)}
                  aria-expanded={mobileOpen}
                  className="flex w-full items-start justify-between gap-3 text-left md:cursor-default"
                >
                  {title}
                  <ChevronDown
                    aria-hidden="true"
                    className={`mt-2 size-4 shrink-0 text-faint md:hidden ${mobileOpen ? "rotate-180" : ""}`}
                  />
                </button>
              </h3>
              {desc && (
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                  {desc}
                </p>
              )}
            </div>
            {action && <div className="shrink-0">{action}</div>}
          </div>
        </header>
      )}
      {!collapsible && desc && (
        <p className="text-sm text-muted-foreground">{desc}</p>
      )}
      <div
        className={`${title || desc ? "mt-5" : ""} ${collapsible && !mobileOpen ? "hidden md:block" : ""}`}
      >
        {children}
      </div>
    </section>
  );
};

export const SliderRow = ({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  unit = "",
  testid,
}) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-xs tabular-nums text-foreground">
        {Number(value).toFixed(step < 1 ? 2 : 0)}
        {unit}
      </span>
    </div>
    <Slider
      aria-label={label}
      data-testid={testid}
      value={[value]}
      min={min}
      max={max}
      step={step}
      onValueChange={([v]) => onChange(v)}
    />
  </div>
);

export const ColorRow = ({ label, value, onChange, testid }) => (
  <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-md border border-line bg-surface-raised px-3 text-sm hover:border-line-strong">
    <span className="text-muted-foreground">{label}</span>
    <span className="flex items-center gap-2">
      <span className="text-xs tabular-nums uppercase text-foreground">{value}</span>
      <span
        className="relative size-7 overflow-hidden rounded-sm border border-line-strong"
        style={{ background: value }}
      >
        <input
          data-testid={testid}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          aria-label={label}
        />
      </span>
    </span>
  </label>
);

export const ToggleRow = ({ label, checked, onChange, testid, hint }) => (
  <label className="flex cursor-pointer items-center justify-between gap-4 border-b border-line py-4 text-sm last:border-b-0">
    <span className="min-w-0">
      <span className="block text-foreground">{label}</span>
      {hint && <span className="mt-1 block text-xs text-faint">{hint}</span>}
    </span>
    <Switch data-testid={testid} checked={checked} onCheckedChange={onChange} />
  </label>
);

export const ChoiceChips = ({ value, options, onChange, testid }) => (
  <div className="flex flex-wrap gap-2">
    {options.map((option) => {
      const [id, label] = Array.isArray(option) ? option : [option, option];
      return (
        <button
          type="button"
          key={id}
          data-testid={testid ? `${testid}-${id}` : undefined}
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className={`h-9 rounded-md border px-3 text-sm ${value === id ? "border-primary bg-primary/10 text-foreground" : "border-line bg-transparent text-muted-foreground hover:border-line-strong hover:text-foreground"}`}
        >
          {label}
        </button>
      );
    })}
  </div>
);

export const Field = ({ label, children, hint }) => (
  <label className="block space-y-2">
    <span className="block text-sm font-medium text-foreground">{label}</span>
    {children}
    {hint && <span className="block text-xs text-faint">{hint}</span>}
  </label>
);

export const inputCls =
  "w-full rounded-md border border-line bg-surface-raised px-3 py-2.5 text-sm text-foreground outline-hidden hover:border-line-strong focus:border-primary focus:ring-2 focus:ring-primary/20";
export const btnCls =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50";
export const ghostCls =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line-strong bg-transparent px-4 text-sm font-medium text-foreground hover:border-foreground/40 hover:bg-surface-raised focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";
export const dangerCls =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md border border-danger/40 bg-transparent px-4 text-sm font-medium text-danger hover:bg-danger/10 disabled:opacity-50";

export const PageTitle = ({ title, sub, eyebrow }) => (
  <div className="mb-8">
    {eyebrow && <p className="label mb-3">{eyebrow}</p>}
    <h1 className="font-display text-4xl text-foreground sm:text-5xl">{title}</h1>
    {sub && (
      <p className="mt-3 max-w-2xl text-base text-muted-foreground">{sub}</p>
    )}
  </div>
);
