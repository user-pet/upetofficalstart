import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Slider } from "./ui/slider";
import { Switch } from "./ui/switch";

export const Panel = ({
  title,
  desc,
  children,
  className = "",
  testid,
  defaultOpen = true,
}) => {
  const [mobileOpen, setMobileOpen] = useState(defaultOpen);
  const collapsible = Boolean(title);
  return (
    <section
      data-testid={testid}
      className={`rounded-2xl border border-border bg-card p-5 shadow-none md:p-7 ${className}`}
    >
      {collapsible && (
        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          className="flex w-full items-center gap-3 text-left md:hidden"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-medium">
              {title}
            </span>
            {desc && (
              <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                {desc}
              </span>
            )}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${mobileOpen ? "rotate-180" : ""}`}
          />
        </button>
      )}
      {collapsible && (
        <div className="hidden md:block">
          {title && (
            <h3 className="font-display text-lg font-medium">{title}</h3>
          )}
          {desc && (
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              {desc}
            </p>
          )}
        </div>
      )}
      {!collapsible && desc && (
        <p className="text-xs text-muted-foreground">{desc}</p>
      )}
      <div
        className={`${title || desc ? "mt-4" : ""} ${collapsible && !mobileOpen ? "hidden md:block" : ""}`}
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
  <div className="space-y-2">
    <div className="flex items-center justify-between text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono">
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
  <label className="flex items-center justify-between gap-3 rounded-lg bg-background/50 px-3 py-2.5 text-[13px]">
    <span className="text-muted-foreground">{label}</span>
    <span className="flex items-center gap-2">
      <span className="font-mono uppercase">{value}</span>
      <input
        data-testid={testid}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 w-7 cursor-pointer rounded-lg border-0 bg-transparent p-0"
      />
    </span>
  </label>
);

export const ToggleRow = ({ label, checked, onChange, testid }) => (
  <label className="flex items-center justify-between gap-3 border-b border-border/60 px-0 py-3.5 text-[13px] last:border-b-0">
    <span>{label}</span>
    <Switch data-testid={testid} checked={checked} onCheckedChange={onChange} />
  </label>
);

export const ChoiceChips = ({ value, options, onChange, testid }) => (
  <div className="flex flex-wrap gap-1.5">
    {options.map((option) => {
      const [id, label] = Array.isArray(option) ? option : [option, option];
      return (
        <button
          type="button"
          key={id}
          data-testid={testid ? `${testid}-${id}` : undefined}
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className={`rounded-full border px-3.5 py-2 text-xs font-medium ${value === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-transparent text-muted-foreground hover:border-foreground/30 hover:text-foreground"}`}
        >
          {label}
        </button>
      );
    })}
  </div>
);

export const Field = ({ label, children }) => (
  <label className="block space-y-1.5">
    <span className="text-xs text-muted-foreground">{label}</span>
    {children}
  </label>
);

export const inputCls =
  "w-full rounded-lg border border-input bg-background/60 px-3.5 py-3 text-sm outline-none focus:border-foreground/40 focus:ring-2 focus:ring-foreground/10";
export const btnCls =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-transparent bg-primary px-5 text-[13px] font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50";
export const ghostCls =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border bg-transparent px-4 text-[13px] font-medium text-foreground hover:border-foreground/30 hover:bg-foreground/[.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";
export const dangerCls =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-5 text-[13px] font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50";

export const PageTitle = ({ title, sub }) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mb-7 md:mb-9"
    >
      <h1 className="font-display text-3xl font-semibold tracking-[-.045em] sm:text-5xl">
        {title}
      </h1>
      {sub && (
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {sub}
        </p>
      )}
    </motion.div>
  );
};
