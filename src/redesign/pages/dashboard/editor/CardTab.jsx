import { Check } from "lucide-react";
import { useStore } from "../../../lib/store";
import { Panel, SliderRow, ColorRow, ToggleRow, ChoiceChips } from "../../../components/Controls";
import { BadgeIcon, Tip } from "../../../components/ProfileBits";
import { MATERIALS, LAYOUTS as LAYOUT_INFO, FRAMES } from "../../../lib/effectRegistry";
import { STARTER_LOOKS } from "../../../lib/starterLooks";
import { loadProfileFonts, loadFontSpecimens, profileFontFamily } from "../../../lib/profileFonts";
import { useEffect } from "react";

const Chips = ChoiceChips;

// Mini wireframes for each layout. Neutral fills; the selected card gets the accent border.
const Bar = ({ className = "" }) => <div className={`rounded-sm bg-foreground/25 ${className}`} />;
const Dot = ({ className = "" }) => <div className={`rounded-full bg-foreground/40 ${className}`} />;
const ART_ROWS = [
  ["duo", "Duo", <div className="grid h-full grid-cols-[1.1fr_1fr] gap-1.5"><div className="rounded-sm bg-foreground/20 p-1"><Dot className="size-3" /><Bar className="mt-1 h-1 w-8" /><div className="mt-1.5 flex gap-0.5">{[0, 1, 2].map((i) => <div key={i} className="size-1.5 rounded-full bg-foreground/40" />)}</div></div><div className="grid grid-cols-2 gap-1"><div className="col-span-2 rounded-sm bg-foreground/15" /><div className="rounded-sm bg-foreground/15" /><div className="rounded-sm bg-foreground/15" /></div></div>],
  ["float", "Float", <><Dot className="mx-auto size-5" /><Bar className="mx-auto mt-1.5 h-2 w-14" /><div className="mx-auto mt-1.5 flex w-14 justify-center gap-1">{[0, 1, 2, 3].map((i) => <div key={i} className="size-2.5 rounded-full bg-foreground/35" />)}</div></>],
  ["inline", "Inline", <><div className="flex items-center justify-center gap-1.5"><Dot className="size-6" /><div className="space-y-1"><Bar className="h-2 w-12" /><div className="h-1 w-8 rounded-sm bg-foreground/15" /></div></div><div className="mx-auto mt-2 flex w-10 justify-center gap-1">{[0, 1, 2].map((i) => <div key={i} className="size-2 rounded-full bg-foreground/30" />)}</div></>],
  ["pane", "Pane", <div className="mx-auto flex h-full w-[86%] flex-col items-center justify-center rounded-md border border-foreground/25 bg-foreground/10"><Dot className="size-4" /><Bar className="mt-1 h-1.5 w-10" /></div>],
  ["whisper", "Whisper", <div className="flex h-full flex-col items-center justify-center gap-1"><div className="flex gap-0.5"><div className="size-1.5 rounded-full bg-foreground/40" /><div className="size-1.5 rounded-full bg-foreground/40" /></div><Bar className="h-1 w-8" /><div className="h-1 w-12 rounded-sm bg-foreground/10" /></div>],
  ["grid", "Wall", <div className="grid h-full grid-cols-4 grid-rows-3 gap-1"><div className="col-span-4 rounded-sm bg-foreground/25" /><div className="rounded-sm bg-foreground/15" /><div className="col-span-2 rounded-sm bg-foreground/15" /><div className="rounded-sm bg-foreground/15" /><div className="col-span-2 rounded-sm bg-foreground/15" /><div className="col-span-2 rounded-sm bg-foreground/10" /></div>],
  ["crest", "Crest", <><div className="mx-auto mt-3 h-8 w-14 rounded-sm bg-foreground/15" /><Dot className="relative mx-auto -mt-11 size-5 border-2 border-surface-sunken" /></>],
  ["minimal", "Minimal", <><Dot className="mx-auto size-5" /><Bar className="mx-auto mt-1.5 h-1.5 w-10" /><div className="mx-auto mt-2 flex w-10 justify-center gap-1">{[0, 1, 2].map((i) => <div key={i} className="size-2 rounded-sm bg-foreground/15" />)}</div></>],
  ["banner", "Banner", <><div className="h-5 w-full rounded-sm bg-foreground/15" /><Dot className="mx-auto -mt-2.5 size-5 border-2 border-surface-sunken" /><Bar className="mx-auto mt-1 h-1.5 w-10" /></>],
  ["compact", "Compact", <><div className="flex items-center gap-1.5"><Dot className="size-5" /><div className="space-y-1"><Bar className="h-1.5 w-10" /><div className="h-1.5 w-6 rounded-sm bg-foreground/15" /></div></div><div className="mt-2 h-2 w-full rounded-sm bg-foreground/15" /></>],
  ["split", "Editorial", <div className="grid h-full grid-cols-2 gap-2"><div className="rounded-sm bg-foreground/15" /><div className="space-y-2">{[1, 2, 3].map((i) => <Bar key={i} className="h-2" />)}</div></div>],
  ["poster", "Portrait", <><div className="h-8 rounded-sm bg-foreground/15" /><Bar className="mt-2 h-2 w-12" /></>],
  ["bento", "Mosaic", <div className="grid h-full grid-cols-2 gap-1"><div className="col-span-2 rounded-sm bg-foreground/25" /><div className="rounded-sm bg-foreground/15" /><div className="rounded-sm bg-foreground/15" /></div>],
  ["slideshow", "Slideshow", <div className="space-y-1">{[25, 15, 10].map((o) => <div key={o} className={`h-3 w-full rounded-sm ${o === 25 ? "bg-foreground/25" : o === 15 ? "bg-foreground/15" : "bg-foreground/10"}`} />)}</div>],
];
// Names and one-line descriptions come from the shared registry.
const LAYOUTS = LAYOUT_INFO.map((info) => [info.id, info.name, ART_ROWS.find(([id]) => id === info.id)?.[2], info.description]);

// Colour palettes users can apply in one click. These are profile data, not site colours.
const THEME_PRESETS = [
  { id: "midnight", name: "Midnight Glass", accent: "#62b5ff", cardColor: "#0e1d33", textColor: "#eaf4ff", bgColor: "#07111f", alpha: 0.72, blur: 22, radius: 28 },
  { id: "cyber", name: "Cyber Neon", accent: "#a855f7", cardColor: "#160d29", textColor: "#f5edff", bgColor: "#090414", alpha: 0.78, blur: 26, radius: 24 },
  { id: "obsidian", name: "Obsidian Minimal", accent: "#f4f4f5", cardColor: "#121214", textColor: "#fafafa", bgColor: "#070708", alpha: 0.86, blur: 16, radius: 20 },
  { id: "sakura", name: "Sakura Frost", accent: "#ff85b3", cardColor: "#261321", textColor: "#fff0f6", bgColor: "#120810", alpha: 0.68, blur: 28, radius: 32 },
  { id: "ember", name: "Sunset Ember", accent: "#fb923c", cardColor: "#24140e", textColor: "#fff7ed", bgColor: "#100805", alpha: 0.75, blur: 20, radius: 26 },
  { id: "emerald", name: "Emerald Matrix", accent: "#34d399", cardColor: "#0b211a", textColor: "#ecfdf5", bgColor: "#040f0b", alpha: 0.74, blur: 24, radius: 24 },
];

const hexA = (hex, alpha) => {
  const n = parseInt(String(hex).slice(1), 16);
  return Number.isFinite(n) ? `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})` : hex;
};

// A thumbnail of the user's own card rendered in each material.
function LookPreview({ material, card, color2 }) {
  const { accent, cardColor, textColor, bgColor } = card;
  const surface = {
    glass: { background: hexA(cardColor, 0.55), border: `1px solid ${hexA(textColor, 0.18)}`, backdropFilter: "blur(6px)" },
    solid: { background: cardColor, border: `1px solid ${hexA(textColor, 0.08)}` },
    clear: { background: "transparent", border: "1px solid transparent" },
    neon: { background: hexA(cardColor, 0.8), border: `1.5px solid ${accent}`, boxShadow: `0 0 14px ${hexA(accent, 0.55)}` },
    gradient: { background: `linear-gradient(135deg, ${accent}, ${color2})`, border: "1px solid transparent" },
    foil: { background: `linear-gradient(120deg, ${hexA(cardColor, 0.9)} 20%, ${hexA(accent, 0.45)} 45%, ${hexA(color2, 0.45)} 60%, ${hexA(cardColor, 0.9)} 80%)`, border: `1px solid ${hexA(textColor, 0.2)}` },
  }[material];
  const ink = material === "gradient" ? "#ffffff" : textColor;
  return (
    <div className="relative grid h-28 place-items-center overflow-hidden rounded-md" style={{ background: `radial-gradient(80% 70% at 50% 0%, ${hexA(accent, 0.3)}, transparent 70%), ${bgColor}` }}>
      <div className="flex w-3/5 flex-col items-center gap-1.5 rounded-md px-3 py-3" style={surface}>
        <span className="size-5 rounded-full" style={{ background: hexA(ink, 0.85) }} />
        <span className="h-1.5 w-3/4 rounded-full" style={{ background: hexA(ink, 0.8) }} />
        <span className="h-1.5 w-full rounded-full" style={{ background: hexA(ink, 0.25) }} />
        <span className="h-1.5 w-full rounded-full" style={{ background: hexA(ink, 0.25) }} />
      </div>
    </div>
  );
}

// The frame, drawn live around a small card in the user's colours.
function FramePreview({ kind, card, color2 }) {
  return (
    <div className="upet-profile-scene relative grid h-24 place-items-center overflow-hidden rounded-md" style={{ background: card.bgColor }}>
      <div className="relative h-14 w-3/5" style={{ borderRadius: Math.min(card.radius, 16), background: hexA(card.cardColor, 0.9), border: `1px solid ${hexA(card.accent, card.borderAlpha)}` }}>
        {kind !== "none" && (
          <div aria-hidden="true" className={`upet-frame upet-frame-${kind}`} style={{ borderRadius: Math.min(card.radius, 16), "--frame-a": card.accent, "--frame-b": color2 }}>
            {(kind === "corners" || kind === "blueprint") && <><i /><i /><i /><i /></>}
            {kind === "blueprint" && <b />}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CardTab() {
  const { user, setProfile, updateProfile } = useStore();
  const p = user.profile;
  const c = p.card;
  const set = (k) => (v) => setProfile(`card.${k}`, v);
  const material = c.material || "glass";
  // Starter cards show your name in each look's font; load just those letters.
  useEffect(() => { loadFontSpecimens((p.displayName || p.username).slice(0, 14)); }, [p.displayName, p.username]);
  const applyPreset = (preset) =>
    updateProfile({
      "card.accent": preset.accent,
      "card.cardColor": preset.cardColor,
      "card.textColor": preset.textColor,
      "card.bgColor": preset.bgColor,
      "card.alpha": preset.alpha,
      "card.blur": preset.blur,
      "card.radius": preset.radius,
    });
  const bs = p.badgeStyle;
  const tt = p.tooltips;
  const setB = (k) => (v) => setProfile(`badgeStyle.${k}`, v);
  const setT = (k) => (v) => setProfile(`tooltips.${k}`, v);
  return (
    <>
      <Panel title="Start from a look" desc="Sets your layout, fonts, colours, background and effects in one go. Your words, links and pictures stay. Undo puts it back." testid="starter-looks">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {STARTER_LOOKS.map((look) => {
            const head = profileFontFamily(look.set["card.nameFont"]);
            const [bg, ink, accent] = look.swatch;
            return (
              <button
                key={look.id}
                type="button"
                data-testid={`starter-${look.id}`}
                onMouseEnter={() => loadProfileFonts([look.set["card.nameFont"]])}
                onFocus={() => loadProfileFonts([look.set["card.nameFont"]])}
                onClick={() => { loadProfileFonts([look.set["card.nameFont"], look.set["card.font"]]); updateProfile(look.set); }}
                className="rounded-lg border border-line bg-surface p-1.5 text-left hover:border-line-strong"
              >
                <div className="relative grid h-24 place-items-center overflow-hidden rounded-md px-3" style={{ background: bg }}>
                  <span className="max-w-full truncate text-2xl" style={{ fontFamily: head, color: ink, textTransform: look.set["card.nameCase"] === "upper" ? "uppercase" : undefined }}>{(p.displayName || p.username).slice(0, 14)}</span>
                  <span className="absolute bottom-2 right-2 size-3 rounded-full" style={{ background: accent }} />
                </div>
                <span className="block px-1.5 pt-2.5 text-sm text-foreground">{look.name}</span>
                <span className="block px-1.5 pb-1.5 text-xs leading-4 text-faint">{look.note}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel title="Look" desc="One look for your card and every panel under it. Previews use your own colours." testid="card-looks">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {MATERIALS.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`look-${item.id}`}
              aria-pressed={material === item.id}
              onClick={() => setProfile("card.material", item.id)}
              className={`rounded-lg border bg-surface p-1.5 text-left hover:border-line-strong ${material === item.id ? "border-primary" : "border-line"}`}
            >
              <LookPreview material={item.id} card={c} color2={p.effects.color2 || "#8875ff"} />
              <span className="flex items-center justify-between gap-2 px-1.5 pb-1 pt-2.5 text-sm text-foreground">
                {item.name}
                {material === item.id && <Check className="size-4 text-primary" aria-label="Selected" />}
              </span>
              <span className="block px-1.5 pb-1.5 text-xs text-faint">{item.description}</span>
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="Layout" desc={`${LAYOUTS.length} ways to arrange your page. Every layout keeps your content, music and links; the first five are the newest.`} testid="card-layouts">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {LAYOUTS.map(([id, label, art, description]) => (
            <button
              key={id}
              type="button"
              data-testid={`layout-${id}`}
              aria-pressed={c.layout === id}
              onClick={() => updateProfile({ "card.layout": id, ...(id === "split" ? { "card.width": Math.max(c.width, 600) } : {}) })}
              className={`rounded-lg border bg-surface p-1.5 text-left hover:border-line-strong ${c.layout === id ? "border-primary" : "border-line"}`}
            >
              <div className="h-16 rounded-md bg-surface-sunken p-2.5">{art}</div>
              <div className="px-1.5 pt-2.5 text-sm text-foreground">{label}</div>
              <div className="px-1.5 pb-1.5 text-xs leading-4 text-faint">{description}</div>
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="Frame" desc="A moving edge around your card, drawn in your accent and second colour." testid="card-frames">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {FRAMES.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`frame-${item.id}`}
              aria-pressed={(c.frame || "none") === item.id}
              onClick={() => setProfile("card.frame", item.id)}
              className={`rounded-lg border bg-surface p-1.5 text-left hover:border-line-strong ${(c.frame || "none") === item.id ? "border-primary" : "border-line"}`}
            >
              <FramePreview kind={item.id} card={c} color2={p.effects.color2 || c.textColor} />
              <span className="block px-1.5 pt-2.5 text-sm text-foreground">{item.name}</span>
              <span className="block px-1.5 pb-1.5 text-xs leading-4 text-faint">{item.description}</span>
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="Colours" desc="Start from a palette, then adjust each colour." testid="card-colors">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" data-testid="card-theme-presets">
          {THEME_PRESETS.map((preset) => {
            const active = c.accent.toLowerCase() === preset.accent.toLowerCase() && c.cardColor.toLowerCase() === preset.cardColor.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`theme-preset-${preset.id}`}
                aria-pressed={active}
                onClick={() => applyPreset(preset)}
                className={`flex items-center gap-3 rounded-md border p-2.5 text-left hover:border-line-strong ${active ? "border-primary" : "border-line"}`}
              >
                <span className="relative size-8 shrink-0 overflow-hidden rounded-sm" style={{ background: preset.bgColor }}>
                  <span className="absolute inset-1 rounded-sm" style={{ background: preset.cardColor, border: `1.5px solid ${preset.accent}` }} />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">{preset.name}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <ColorRow testid="color-accent" label="Accent" value={c.accent} onChange={set("accent")} />
          <ColorRow testid="color-card" label="Card" value={c.cardColor} onChange={set("cardColor")} />
          <ColorRow testid="color-text" label="Text" value={c.textColor} onChange={set("textColor")} />
          <ColorRow testid="color-bg" label="Page background" value={c.bgColor} onChange={set("bgColor")} />
        </div>
      </Panel>

      <Panel title="Shape" desc="Transparency, rounding and size of the card." testid="card-sliders">
        <div className="grid gap-6 md:grid-cols-2">
          <SliderRow testid="card-alpha" label="Opacity" value={c.alpha} min={0} max={1} step={0.01} onChange={set("alpha")} />
          <SliderRow testid="card-radius" label="Rounding" value={c.radius} min={0} max={48} unit="px" onChange={set("radius")} />
          <SliderRow testid="card-width" label="Width" value={c.width} min={300} max={620} unit="px" onChange={set("width")} />
          <SliderRow testid="card-blur" label="Background blur" value={c.blur} min={0} max={40} unit="px" onChange={set("blur")} />
          <SliderRow testid="card-border" label="Border" value={c.borderAlpha} min={0} max={1} step={0.01} onChange={set("borderAlpha")} />
        </div>
        <div className="mt-4">
          <ToggleRow testid="card-tilt" label="Tilt towards the pointer" checked={c.tilt} onChange={(value) => updateProfile({ "card.tilt": value, "card.motion": value ? "tilt" : "none" })} />
          <ToggleRow testid="card-show-views" label="Show my view count" hint="A small line under your location." checked={Boolean(c.showViews)} onChange={set("showViews")} />
          <ToggleRow testid="card-show-joined" label="Show when I joined" checked={Boolean(c.showJoined)} onChange={set("showJoined")} />
        </div>
      </Panel>

      <Panel title="Picture frame" desc="The shape and size of your profile picture." testid="avatar-frame-settings">
        <div className="space-y-6">
          <Chips testid="avatar-shape" value={c.avatarShape || "round"} options={[["round", "Round"], ["soft", "Soft square"], ["square", "Square"]]} onChange={set("avatarShape")} />
          <div className="grid gap-6 sm:grid-cols-2">
            <SliderRow label="Size" value={c.avatarSize || 104} min={64} max={144} unit="px" onChange={set("avatarSize")} />
            <SliderRow label="Accent ring" value={c.avatarRing || 0} min={0} max={8} unit="px" onChange={set("avatarRing")} />
          </div>
        </div>
      </Panel>

      <Panel title="Scrolling" desc="Keep a long card in view, or let visitors scroll it at full size." testid="card-scrolling">
        <Chips testid="card-scroll" value={c.scrollMode || "fit"} options={[["fit", "Fit to screen"], ["scroll", "Scroll"]]} onChange={set("scrollMode")} />
        <p className="mt-3 text-sm text-muted-foreground">Fit scales long cards to the desktop window. Scroll keeps your size and lets the page scroll. Slideshow always uses full-screen panels.</p>
      </Panel>

      <Panel title="Badges" desc="How your badges look on your page." testid="badge-settings">
        <div className="mb-5 flex items-center gap-2 rounded-md border border-line bg-surface-sunken p-3">{["owner", "staff", "verified", "premium", "og"].map((b) => <BadgeIcon key={b} id={b} cfg={bs} />)}</div>
        <div className="space-y-5">
          <Chips testid="badge-style" value={bs.style} options={[["soft", "Soft"], ["solid", "Solid"], ["outline", "Outline"], ["plain", "Plain"]]} onChange={setB("style")} />
          <div className="grid gap-6 md:grid-cols-3">
            <SliderRow testid="badge-bg-alpha" label="Background" value={bs.bgAlpha} min={0} max={1} step={0.01} onChange={setB("bgAlpha")} />
            <SliderRow testid="badge-size" label="Size" value={bs.size} min={10} max={28} unit="px" onChange={setB("size")} />
            <SliderRow testid="badge-glow" label="Glow" value={bs.glow} min={0} max={16} unit="px" onChange={setB("glow")} />
          </div>
          <div className="grid items-center gap-3 md:grid-cols-2">
            <ToggleRow testid="badge-mono" label="One colour for all badges" checked={bs.monochrome} onChange={setB("monochrome")} />
            <ColorRow testid="badge-color" label="Badge colour" value={bs.color} onChange={(value) => updateProfile({ "badgeStyle.color": value, "badgeStyle.monochrome": true })} />
          </div>
        </div>
      </Panel>

      <Panel title="Tooltips" desc="Shown when someone hovers a badge or an icon link." testid="tooltip-settings">
        <div className="mb-5 flex justify-center rounded-md border border-line bg-surface-sunken p-3 pt-10"><Tip cfg={{ ...tt, enabled: true }} label="Hover tooltip"><span className="rounded-md bg-surface-raised px-3 py-1.5 text-xs text-foreground">Hover me</span></Tip></div>
        <div className="space-y-5">
          <ToggleRow testid="tooltip-enabled" label="Show tooltips" checked={tt.enabled} onChange={setT("enabled")} />
          <div className="flex flex-wrap gap-6">
            <Chips testid="tooltip-style" value={tt.style} options={[["panel", "Panel"], ["solid", "Solid"], ["minimal", "Minimal"]]} onChange={setT("style")} />
            <Chips testid="tooltip-position" value={tt.position} options={[["top", "Above"], ["bottom", "Below"]]} onChange={setT("position")} />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <ColorRow testid="tooltip-color" label="Background" value={tt.color} onChange={setT("color")} />
            <ColorRow testid="tooltip-text" label="Text" value={tt.textColor} onChange={setT("textColor")} />
          </div>
        </div>
      </Panel>
    </>
  );
}
