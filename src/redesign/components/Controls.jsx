import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Slider } from "./ui/slider";
import { Switch } from "./ui/switch";
import { ColorPicker } from "./ui/color-picker";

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
              <h3 className="text-lg font-semibold text-foreground">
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

// Colours people reach for most; each row can pass its own instead.
const SWATCHES = ["#ffffff", "#f6eee8", "#111111", "#ff3d8b", "#ff7a6b", "#facc15", "#7cf0c4", "#62b5ff", "#a78bfa"];

export const ColorRow = ({ label, value, onChange, testid, swatches = SWATCHES }) => (
  <div className="flex min-h-12 items-center justify-between gap-3 rounded-md border border-line bg-surface-raised py-1.5 pl-3 pr-1.5 text-sm" data-testid={testid}>
    <span className="min-w-0 truncate text-muted-foreground">{label}</span>
    <ColorPicker value={String(value || "#ffffff").toLowerCase()} onValueChange={onChange} swatches={swatches} aria-label={label} className="w-32 shrink-0" />
  </div>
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

// Two or three short choices sit in one compact row; anything longer is a
// dropdown, which keeps the editor tidy. `as` forces "chips" or "menu".
const humanize = (testid = "") => testid.replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase());
export const ChoiceChips = ({ value, options, onChange, testid, label, as }) => {
  const list = options.map((option) => (Array.isArray(option) ? option : [option, option]));
  const plainText = list.every(([, text]) => typeof text === "string" || typeof text === "number");
  const menu = plainText && as !== "chips" && (as === "menu" || list.length > 3 || list.some(([, text]) => String(text).length > 16));
  if (menu) {
    const index = list.findIndex(([id]) => id === value);
    return (
      <div className="relative w-full max-w-sm">
        <select
          data-testid={testid}
          aria-label={label || humanize(testid) || "Choose"}
          value={index < 0 ? "" : String(index)}
          onChange={(event) => onChange(list[Number(event.target.value)][0])}
          className="h-10 w-full appearance-none rounded-md border border-line bg-surface-raised pl-3 pr-9 text-sm text-foreground outline-hidden hover:border-line-strong focus:border-primary focus:ring-2 focus:ring-primary/20"
        >
          {index < 0 && <option value="" disabled>Choose…</option>}
          {list.map(([id, text], optionIndex) => (
            <option key={String(id)} value={String(optionIndex)}>{text}</option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className="inline-flex max-w-full flex-wrap gap-0.5 rounded-md border border-line bg-surface-sunken p-0.5" role="group" aria-label={label || humanize(testid) || undefined} data-testid={testid}>
      {list.map(([id, text]) => (
        <button
          type="button"
          key={String(id)}
          data-testid={testid ? `${testid}-${id}` : undefined}
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className={`h-8 rounded-[5px] px-3 text-sm ${value === id ? "bg-primary/15 text-foreground" : "text-muted-foreground hover:bg-surface-raised hover:text-foreground"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
};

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
  <div className="mb-6">
    {eyebrow && <p className="mb-2 text-sm text-faint">{eyebrow}</p>}
    <h1 className="font-display text-3xl text-foreground sm:text-4xl">{title}</h1>
    {sub && (
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{sub}</p>
    )}
  </div>
);
