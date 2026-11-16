"use client";

import * as React from "react";
import { HexColorPicker } from "react-colorful";
import { Check } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFieldProps } from "@/components/ui/field";
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const SQUIRCLE = "[corner-shape:squircle]";

const CONTROL = {
  sm: "h-8 rounded-[9px] px-2.5 text-[13px]",
  md: "h-9 rounded-[10px] px-3 text-[13px]",
  lg: "h-10 rounded-[11px] px-3.5 text-[14px]",
} as const;

type ControlSize = keyof typeof CONTROL;

const FIELD =
  "bg-card text-foreground ring-1 ring-inset ring-input outline-none transition-[box-shadow,background-color] " +
  "placeholder:text-muted-foreground hover:ring-foreground/25 " +
  "focus-visible:ring-2 focus-visible:ring-ring " +
  "aria-invalid:ring-destructive/60 aria-invalid:focus-visible:ring-destructive/50 " +
  "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:ring-input";

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["figure", "title", "body", "sub", "dense", "meta", "chip", "micro"] }],
      shadow: [{ shadow: ["float", "overlay"] }],
    },
  },
});

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const normalise = (v: string) => {
  const m = v.trim().match(HEX);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  return `#${h.toLowerCase()}`;
};

export interface ColorPickerProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (hex: string) => void;
  swatches?: string[];
  size?: ControlSize;
  disabled?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
}

export function ColorPicker({
  value,
  defaultValue = "#2a78d6",
  onValueChange,
  swatches = [],
  size = "md",
  disabled,
  className,
  ...aria
}: ColorPickerProps) {
  const fieldProps = useFieldProps(aria);
  const [inner, setInner] = React.useState(defaultValue);
  const color = value ?? inner;
  const [text, setText] = React.useState(color);
  React.useEffect(() => setText(color), [color]);
  const set = (c: string) => {
    if (value === undefined) setInner(c);
    onValueChange?.(c);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn("flex w-full min-w-0 cursor-pointer items-center gap-2.5 text-left font-mono tabular-nums", CONTROL[size], FIELD, SQUIRCLE, className)}
          {...fieldProps}
        >
          <span className="size-5 shrink-0 rounded-[6px] ring-1 ring-foreground/15 ring-inset" style={{ background: color }} />
          <span className="text-[13px] uppercase">{color}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Choose a colour" className="grid w-[244px] gap-3 p-3">
        <div className="liro-colorful [&_.react-colorful]:h-40! [&_.react-colorful]:w-full! [&_.react-colorful\_\_hue]:mt-2.5! [&_.react-colorful\_\_hue]:h-3! [&_.react-colorful\_\_hue]:rounded-full! [&_.react-colorful\_\_last-control]:rounded-full! [&_.react-colorful\_\_pointer]:h-4! [&_.react-colorful\_\_pointer]:w-4! [&_.react-colorful\_\_saturation]:rounded-[10px]! [&_.react-colorful\_\_saturation]:border-b-0!">
          <HexColorPicker color={color} onChange={set} />
        </div>
        <label className="flex items-center gap-2">
          <span className="text-[12px] text-muted-foreground">Hex</span>
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              const n = normalise(e.target.value);
              if (n) set(n);
            }}
            onBlur={() => setText(color)}
            spellCheck={false}
            aria-invalid={normalise(text) ? undefined : true}
            className={cn("h-8 w-full rounded-[8px] px-2.5 font-mono text-[13px] uppercase", FIELD, SQUIRCLE)}
          />
        </label>
        {swatches.length > 0 && (
          <div role="group" aria-label="Swatches" className="flex flex-wrap gap-1.5">
            {swatches.map((s) => {
              const on = normalise(s) === color;
              return (
                <button
                  key={s}
                  type="button"
                  aria-label={s}
                  aria-pressed={on}
                  onClick={() => set(normalise(s) ?? s)}
                  className="grid size-6 cursor-pointer place-items-center rounded-[7px] ring-1 ring-foreground/15 ring-inset focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  style={{ background: s }}
                >
                  {on && <Check className="size-3.5 text-white drop-shadow" strokeWidth={3} aria-hidden />}
                </button>
              );
            })}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export default ColorPicker;
