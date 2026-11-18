import { BACKGROUND_CONTROLS, backgroundSettings } from "../../../lib/backgroundSettings";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  Sparkles,
  Loader2,
  Type,
  CloudRain,
  Layers,
  ChevronRight,
  Check,
  MousePointer2,
  CreditCard,
  RotateCcw,
  ImagePlus,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import { useStore, fileToDataUrl } from "../../../lib/store";
import { useDecorations, TEXT_FX } from "../../../lib/catalog";
import {
  BACKGROUNDS,
  OVERLAYS,
  CURSORS,
  MATERIALS,
  MOTIONS,
  ENTRANCES,
} from "../../../lib/effectRegistry";
import {
  Panel,
  SliderRow,
  ColorRow,
  ToggleRow,
  ChoiceChips,
  btnCls,
  ghostCls,
} from "../../../components/Controls";
import { BackgroundFx } from "../../../components/EffectRenderer";
import { Avatar, FxText } from "../../../components/ProfileBits";
import { POINTERS, pointerPreview, customCursorCss } from "../../../lib/pointers";

const SECTIONS = [
  ["all", "All"],
  ["animated", "Animated"],
  ["static", "Static"],
];

const DecorationThumb = ({ item, selected }) => {
  const preferred =
    selected && item.animated ? item.url : item.still || item.url;
  const [fallback, setFallback] = useState(false);
  const src = fallback ? item.url : preferred;
  const [failed, setFailed] = useState(false);

  const handleError = () => {
    if (src !== item.url) {
      setFallback(true);
      return;
    }
    setFailed(true);
  };

  if (failed) {
    return (
      <span className="relative flex h-full w-full flex-col items-center justify-center gap-1 text-primary/70">
        <Sparkles className="h-5 w-5" />
        <span className="max-w-full truncate px-1 text-xs text-muted-foreground">
          {item.label}
        </span>
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={item.label}
      loading="lazy"
      onError={handleError}
      className="relative h-full w-full object-contain"
    />
  );
};

const DecorationPicker = ({ open, onOpenChange }) => {
  const { user, setProfile } = useStore();
  const p = user.profile;
  const { loading, items } = useDecorations();
  const [q, setQ] = useState("");
  const [section, setSection] = useState("all");
  const [sel, setSel] = useState(p.effects.decoration);
  const [hue, setHue] = useState(p.effects.decoHue);
  const [size, setSize] = useState(p.effects.decoSize);
  const list = useMemo(
    () =>
      items.filter(
        (d) =>
          d.label.toLowerCase().includes(q.toLowerCase()) &&
          (section === "all" ||
            (section === "animated" ? d.animated : !d.animated)),
      ),
    [items, q, section],
  );
  const confirm = () => {
    setProfile(
      "effects.decoration",
      sel ? { id: sel.id, label: sel.label, url: sel.url } : null,
    );
    setProfile("effects.decoHue", hue);
    setProfile("effects.decoSize", size);
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="panel h-[100dvh] max-h-[100dvh] w-screen max-w-none overflow-hidden rounded-none border-0 p-0 sm:h-[min(92dvh,47.5rem)] sm:max-h-[92dvh] sm:w-[calc(100vw-2rem)] sm:max-w-4xl sm:rounded-lg sm:border"
        data-testid="decoration-dialog"
      >
        <div className="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_280px] md:grid-rows-1">
          <div className="flex min-h-0 flex-col px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] sm:p-6">
            <DialogHeader className="pr-8 text-left">
              <DialogTitle className="font-display">
                Avatar decoration
              </DialogTitle>
            </DialogHeader>
            <div className="mt-4 flex items-center gap-2 rounded-lg border bg-background px-3 py-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                data-testid="decoration-search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Search ${items.length} decorations`}
                className="flex-1 bg-transparent text-sm outline-hidden"
              />
            </div>
            <div className="scroll-thin mt-3 flex shrink-0 gap-1.5 overflow-x-auto pb-1">
              {SECTIONS.map(([id, l]) => (
                <button
                  key={id}
                  data-testid={`decoration-section-${id}`}
                  onClick={() => setSection(id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${section === id ? "bg-primary text-primary-foreground" : "bg-surface-raised hover:bg-surface-raised"}`}
                >
                  {l}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Some animated thumbnails use still frames. Select a decoration to
              preview its animation.
            </p>
            <div className="scroll-thin mt-3 grid min-h-0 flex-1 grid-cols-3 content-start gap-2 overflow-y-auto pb-2 pr-1 min-[380px]:grid-cols-4 sm:mt-4 sm:grid-cols-5">
              <button
                data-testid="decoration-none"
                onClick={() => setSel(null)}
                className={`grid aspect-square place-items-center rounded-lg border text-xs transition-colors ${!sel ? "border-primary bg-surface-raised" : "hover:bg-surface-raised"}`}
              >
                None
              </button>
              {loading && (
                <div className="col-span-4 flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Fetching from Discord CDN…
                </div>
              )}
              {!loading && !list.length && (
                <p className="col-span-full py-6 text-center text-xs text-muted-foreground">
                  {q
                    ? "No decorations match this search."
                    : `No ${section} decorations in this catalogue.`}
                </p>
              )}
              {list.map((d) => (
                <button
                  key={d.id}
                  title={d.label}
                  data-testid={`decoration-item-${d.id}`}
                  onClick={() => setSel(d)}
                  className={`group relative aspect-square rounded-lg border p-1 transition-colors ${sel?.id === d.id ? "border-primary bg-surface-raised" : "hover:bg-surface-raised"}`}
                >
                  <div className="absolute inset-[22%] rounded-full bg-surface-raised" />
                  <DecorationThumb item={d} selected={sel?.id === d.id} />
                  <span className="pointer-events-none absolute inset-x-1 bottom-1 rounded bg-background px-1 text-center text-xs leading-4 text-muted-foreground">
                    {d.animated ? "Animated" : "Static"}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="border-t bg-background px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 md:flex md:flex-col md:border-l md:border-t-0 md:bg-background md:p-6">
            <div className="hidden text-xs uppercase text-muted-foreground md:block">
              Preview
            </div>
            <div className="hidden flex-1 place-items-center md:my-6 md:grid">
              <Avatar
                media={p.media.avatar}
                name={p.username}
                size={128}
                decoration={sel}
                hue={hue}
                decoSize={size}
              />
            </div>
            <div className="mb-3 flex items-center gap-3 md:mb-4 md:block">
              <div className="grid h-14 w-14 shrink-0 place-items-center md:hidden">
                <Avatar
                  media={p.media.avatar}
                  name={p.username}
                  size={52}
                  decoration={sel}
                  hue={hue}
                  decoSize={size}
                />
              </div>
              <div className="min-w-0 flex-1 md:text-center">
                <div className="text-xs uppercase text-muted-foreground md:hidden">
                  Selected
                </div>
                <div
                  className="truncate text-sm font-semibold"
                  data-testid="decoration-selected-label"
                >
                  {sel ? sel.label : "No decoration"}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-1 md:space-y-4">
              <SliderRow
                testid="decoration-hue"
                label="Hue"
                value={hue}
                min={0}
                max={360}
                unit="°"
                onChange={setHue}
              />
              <SliderRow
                testid="decoration-size"
                label="Size"
                value={size}
                min={100}
                max={150}
                unit="%"
                onChange={setSize}
              />
            </div>
            <div className="mt-4 flex gap-2 md:mt-6">
              <button
                className={`${ghostCls} flex-1`}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </button>
              <button
                data-testid="decoration-confirm"
                className={`${btnCls} flex-1`}
                onClick={confirm}
              >
                Save decoration
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const CATEGORIES = [
  ["background", "Backgrounds", CloudRain],
  ["text", "Typography", Type],
  ["overlay", "Overlays", Layers],
  ["cursor", "Cursor", MousePointer2],
  ["card", "Card motion", CreditCard],
];
const TITLES = {
  none: "None",
  blurin: "Split reveal",
  rgb: "RGB shift",
  "3d": "Sculpted",
  morph: "Morph",
  typewriter: "Typewriter",
  scramble: "Decrypt",
};
const TEXT_OPTIONS = TEXT_FX.map((id) => ({
  id,
  name: TITLES[id] || id[0].toUpperCase() + id.slice(1),
  description: "A new rhythm for your words.",
}));
function Tile({ item, selected, onSelect, category, color, text, settings }) {
  const a = item.colors?.[0] || color || "#94d6ff",
    b = item.colors?.[1] || "#b69aef";
  const background =
    category === "background"
      ? "#0d1012"
      : category === "text"
      ? "#0d1016"
      : item.id === "none"
        ? "#0d1012"
        : `radial-gradient(ellipse at 80% 15%,${b}33,transparent 65%),radial-gradient(ellipse at 15% 100%,${a}44,transparent 75%),#0a0d12`;
  const isGrid = ["grid", "horizon", "topography", "matrix"].includes(item.id);
  return (
    <button
      type="button"
      className="effect-tile"
      aria-pressed={selected}
      data-testid={`effect-${category}-${item.id}`}
      onClick={onSelect}
    >
      <div className="effect-tile-art" style={{ background, "--thumb-a": a }}>
        {category === "background" ? (
          item.id !== "none" && (selected ? <BackgroundFx kind={item.id} amount={70} color={a} color2={b} speed={1} settings={settings} preview /> : <picture><source media="(prefers-reduced-motion: reduce)" srcSet={`/effect-previews/${item.id}.jpg`} /><img src={`/effect-previews/${item.id}.webp`} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" /></picture>)
        ) : category === "text" ? (
          <FxText
            fx={selected ? item.id : "none"}
            text={text || "user.pet"}
            style={{ color }}
            className="relative text-sm font-semibold"
          />
        ) : (
          <>
            {item.id !== "none" && <div className="fx-thumb-glow" />}
            {isGrid && (
              <div
                className="absolute inset-0 opacity-25"
                style={{
                  backgroundImage: `linear-gradient(${a}55 1px,transparent 1px),linear-gradient(90deg,${a}55 1px,transparent 1px)`,
                  backgroundSize:
                    item.id === "matrix" ? "7px 16px" : "18px 18px",
                  transform: "perspective(90px) rotateX(40deg) scale(1.5)",
                }}
              />
            )}
            {[
              "rain",
              "snow",
              "stars",
              "embers",
              "fireflies",
              "sakura",
              "hearts",
              "bubbles",
              "thunder",
              "dust",
            ].includes(item.id) && (
              <div
                className="absolute inset-0 opacity-60"
                style={{
                  backgroundImage: `radial-gradient(${a} 1px,transparent 2px)`,
                  backgroundSize:
                    item.id === "rain" ? "13px 25px" : "21px 17px",
                  transform: "rotate(-8deg)",
                }}
              />
            )}
            {category === "cursor" ? (
              <MousePointer2
                size={20}
                style={{ color: a, filter: `drop-shadow(0 0 9px ${a})` }}
              />
            ) : (
              <div
                className="effect-demo-card"
                style={
                  category === "material"
                    ? {
                        background:
                          item.id === "clear"
                            ? "transparent"
                            : item.id === "gradient"
                              ? `linear-gradient(135deg,${a}55,${b}44)`
                              : "#ffffff0c",
                        boxShadow:
                          item.id === "neon" ? `0 0 12px ${a}44` : undefined,
                        borderColor: item.id === "neon" ? a : undefined,
                      }
                    : undefined
                }
              >
                <i />
                <i />
                <i />
              </div>
            )}
          </>
        )}
      </div>
      <span className="effect-tile-name">
        <span>{item.name}</span>
        {selected && <Check />}
      </span>
    </button>
  );
}
// Your own cursor: upload any picture and it's served at a size every browser
// accepts (they ignore cursor pictures over 128px), with a place to try it.
const CURSOR_SIZE_OPTIONS = [[24, "Small"], [32, "Medium"], [48, "Large"], [64, "Extra large"]];
function CustomCursor() {
  const { user, setProfile, updateProfile } = useStore();
  const p = user.profile;
  const src = p.media.cursor?.src || "";
  const size = p.effects.cursorSize || 32;
  const hotspot = p.effects.cursorHotspot || "center";
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const take = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Cursor: use a picture. A PNG with a see-through background works best.");
    if (file.size > 5 * 1024 * 1024) return toast.error("Cursor: choose a file under 5 MB.");
    setBusy(true);
    try {
      const url = await fileToDataUrl(file, 5, "cursor");
      updateProfile({ "media.cursor.src": url, "media.cursor.type": "image" });
      if (file.type === "image/gif") toast("Browsers don't play animated cursors, so it shows the first frame.");
    } catch (error) {
      toast.error(error?.message || "That cursor could not be uploaded.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mb-6" data-testid="custom-cursor">
      <p className="label mb-2">Your own cursor</p>
      <div className="flex flex-wrap items-start gap-4 rounded-md border border-line bg-surface-sunken p-4">
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => { event.preventDefault(); setOver(false); take(event.dataTransfer.files?.[0]); }}
          disabled={busy}
          data-testid="custom-cursor-upload"
          aria-label={src ? "Change your cursor" : "Upload a cursor"}
          className={`grid size-20 shrink-0 place-items-center rounded-md border border-dashed bg-surface text-faint hover:border-foreground/40 hover:text-foreground ${over ? "border-primary" : "border-line-strong"}`}
        >
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : src ? <img src={src} alt="" className="size-12 object-contain" /> : <ImagePlus className="size-5" aria-hidden="true" />}
        </button>
        <input ref={input} type="file" accept="image/png,image/gif,image/webp,image/jpeg,image/avif" className="hidden" tabIndex={-1} onChange={(event) => { take(event.target.files?.[0]); event.target.value = ""; }} />
        <div className="min-w-0 flex-1 space-y-3">
          {src ? (
            <>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="w-24 text-sm text-muted-foreground">Size</span>
                <ChoiceChips as="chips" value={size} options={CURSOR_SIZE_OPTIONS} onChange={(value) => setProfile("effects.cursorSize", value)} testid="cursor-size" label="Cursor size" />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="w-24 text-sm text-muted-foreground">Clicks at</span>
                <ChoiceChips as="chips" value={hotspot} options={[["center", "The middle"], ["tip", "The top-left tip"]]} onChange={(value) => setProfile("effects.cursorHotspot", value)} testid="cursor-hotspot" label="Where the click lands" />
              </div>
              <div className="grid h-20 place-items-center rounded-md border border-dashed border-line-strong text-sm text-faint" style={{ cursor: customCursorCss(src, { size, hotspot }) }} data-testid="cursor-try">
                Move your mouse here to try it
              </div>
              <button type="button" onClick={() => updateProfile({ "media.cursor.src": "", "media.cursor.type": "" })} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground" data-testid="custom-cursor-remove">
                <X className="size-3.5" aria-hidden="true" />Remove cursor
              </button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Click or drop any picture. A PNG with a see-through background works best; we size it so every browser shows it. It replaces the pointer shapes below, on computers only.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function EffectsTab({ scope }) {
  const { user, setProfile, updateProfile } = useStore();
  const p = user.profile;
  const fx = p.effects;
  const [params, setParams] = useSearchParams();
  // The Background tab shows one category; the Effects tab shows the rest.
  const categories = scope === "background" ? CATEGORIES.filter(([id]) => id === "background") : CATEGORIES.filter(([id]) => id !== "background");
  const category = scope === "background"
    ? "background"
    : categories.some(([id]) => id === params.get("group")) ? params.get("group") : "text";
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState("text");
  const [open, setOpen] = useState(false);
  const set = (key) => (value) => setProfile(`effects.${key}`, value);
  const lists = {
    background: BACKGROUNDS,
    text: TEXT_OPTIONS,
    overlay: OVERLAYS,
    cursor: CURSORS,
    card: MATERIALS,
  };
  const selected =
    category === "card"
      ? p.card.material || "panel"
      : category === "text"
        ? fx[target] || "none"
        : fx[category] || "none";
  const options = lists[category].filter((i) =>
    `${i.name} ${i.description}`.toLowerCase().includes(query.toLowerCase()),
  );
  const info = lists[category].find((i) => i.id === selected);
  const pick = (id) =>
    category === "card"
      ? setProfile("card.material", id)
      : setProfile(`effects.${category === "text" ? target : category}`, id);
  const group = (id) => {
    setQuery("");
    setParams({ tab: scope === "background" ? "background" : "effects", group: id });
  };
  const tiles = (list, value, choose, key) => (
    <div className="effect-tile-grid">
      {list.map((item) => (
        <Tile
          key={item.id}
          item={item}
          selected={value === item.id}
          onSelect={() => choose(item.id)}
          settings={fx.backgroundSettings}
          category={key}
          color={fx.textColor || p.card.accent}
          text={
            target === "text"
              ? p.displayName
              : target === "handleText"
                ? `@${p.username}`
                : "Your story."
          }
        />
      ))}
    </div>
  );
  return (
    <>
      <Panel testid="effects-sections">
        <div className="effects-studio-heading">
          <span>
            <Sparkles size={21} />
          </span>
          <div>
            <h3 className="font-display text-lg font-semibold">
              Set the atmosphere.
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              A little motion. A completely different world.
            </p>
          </div>
        </div>
        {categories.length > 1 && <div
          className="effects-category-tabs"
          role="tablist"
          aria-label="Effect categories"
        >
          {categories.map(([id, label, Icon]) => (
            <button
              key={id}
              role="tab"
              aria-selected={category === id}
              data-testid={`effects-section-${id}`}
              onClick={() => group(id)}
            >
              <span className="flex items-center gap-1.5">
                <Icon size={12} />
                {label}
              </span>
            </button>
          ))}
        </div>}
        {category === "cursor" && <CustomCursor />}
        {category === "cursor" && (
          <div className="mb-6" data-testid="pointer-shapes">
            <p className="label mb-2">Pointer shape</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {POINTERS.map((item) => {
                const on = (fx.cursorPreset || "default") === item.id;
                const preview = pointerPreview(item.id, fx.cursorColor || p.card.accent);
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`pointer-${item.id}`}
                    aria-pressed={on}
                    title={item.description}
                    onClick={() => set("cursorPreset")(item.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-md border p-2.5 text-xs hover:border-line-strong ${on ? "border-primary bg-primary/5 text-foreground" : "border-line text-muted-foreground"}`}
                    style={preview ? { cursor: `url("${preview}") 4 4, auto` } : undefined}
                  >
                    <span className="grid size-9 place-items-center rounded-sm" style={{ background: p.card.bgColor }}>
                      {preview ? <img src={preview} alt="" className="size-6" /> : <MousePointer2 className="size-4 text-foreground" aria-hidden="true" />}
                    </span>
                    {item.name}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 max-w-sm">
              <ColorRow label="Pointer colour" value={fx.cursorColor || p.card.accent} onChange={set("cursorColor")} />
            </div>
            <p className="mt-2 text-xs text-faint">{p.media.cursor?.src ? "Your own cursor is on, so these shapes are hidden from visitors. Remove it above to use one." : "Pick a shape, or upload your own cursor above."}</p>
            <p className="label mb-2 mt-6">Trail</p>
          </div>
        )}
        {category !== "card" && <div className="mb-4 flex items-center gap-2 rounded-md border border-line bg-surface-raised px-3 py-2">
          <Search size={13} className="text-muted-foreground" />
          <input
            aria-label="Search effects"
            data-testid={`effect-menu-search-${category}`}
            placeholder={`Find your ${category === "card" ? "surface" : category}…`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 border-0 bg-transparent text-xs outline-hidden"
          />
          <span className="text-xs tabular-nums text-faint">
            {lists[category].length}
          </span>
        </div>}
        {category === "text" && (
          <div className="mb-5">
            <p className="label mb-2">Choose what moves</p>
            <ChoiceChips
              value={target}
              options={[
                ["text", "Display name"],
                ["handleText", "Handle"],
                ["bioText", "Bio"],
              ]}
              onChange={setTarget}
            />
          </div>
        )}
        <div data-testid={`effect-menu-${category}`}>
          {category === "card" ? (
            <p className="text-sm text-muted-foreground">
              The card's look (Frost, Obsidian, Neon…) lives in{" "}
              <button type="button" className="text-foreground underline underline-offset-4 hover:text-primary" onClick={() => setParams({ tab: "card" })}>Card › Look</button>.
              Here you choose how it moves.
            </p>
          ) : options.length ? (
            tiles(
              options,
              selected,
              pick,
              category === "card" ? "material" : category,
            )
          ) : (
            <p className="effect-empty">
              No matching effects. Try another name.
            </p>
          )}
        </div>
        <div className={category === "card" ? "" : "effect-inspector"}>
          {category !== "card" && <div className="flex items-center justify-between">
            <h4>{info?.name || "Your effect"}</h4>
            <span className="label">Selected</span>
          </div>}
          {category !== "card" && <p>{info?.description}</p>}
          {category === "background" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <ColorRow
                  testid="background-effect-color"
                  label="Primary"
                  value={fx.backgroundColor || "#ffffff"}
                  onChange={set("backgroundColor")}
                />
                <ColorRow
                  label="Secondary"
                  value={fx.color2 || "#8875ff"}
                  onChange={set("color2")}
                />
              </div>
              <SliderRow
                testid="background-effect-amount"
                label="Atmosphere"
                value={fx.backgroundAmount ?? 50}
                onChange={set("backgroundAmount")}
                unit="%"
              />
              {(BACKGROUND_CONTROLS[selected] || []).map(control => {
                const value = backgroundSettings(selected, fx.backgroundSettings?.[selected])[control.key];
                const onChange = next => setProfile(`effects.backgroundSettings.${selected}.${control.key}`, next);
                return control.type === 'toggle' ? <ToggleRow key={control.key} label={control.label} checked={value} onChange={onChange} />
                  : control.type === 'choice' ? <div key={control.key}><p className="mb-2 text-xs text-muted-foreground">{control.label}</p><ChoiceChips value={value} options={control.options.map(option => [option, option.replaceAll('-', ' ')])} onChange={onChange} /></div>
                  : <SliderRow key={control.key} testid={`background-setting-${control.key}`} label={control.label} value={value} min={control.min} max={control.max} step={control.step} onChange={onChange} />;
              })}
            </div>
          )}
          {category === "text" && (
            <div className="space-y-4">
              <ColorRow
                testid="text-effect-color"
                label="Name colour"
                value={fx.textColor || p.card.accent}
                onChange={set("textColor")}
              />
              <SliderRow
                label="Name glow"
                value={fx.glow || 0}
                min={0}
                max={30}
                unit="px"
                onChange={set("glow")}
              />
            </div>
          )}
          {category === "overlay" && (
            <SliderRow
              label="Overlay strength"
              value={fx.overlayAmount ?? 50}
              onChange={set("overlayAmount")}
              unit="%"
            />
          )}
          {category === "cursor" && (
            <p className="mb-0">
              Move over your profile preview to try it. Pointer effects stay off
              on touch screens.
            </p>
          )}
        </div>
        {category === "card" && (
          <>
            <div className="mb-3 mt-6">
              <p className="label">Movement</p>
              <h4 className="mt-2 text-sm">Give your card a little life.</h4>
            </div>
            {tiles(
              MOTIONS,
              p.card.motion || (p.card.tilt ? "tilt" : "none"),
              (id) =>
                updateProfile({
                  "card.motion": id,
                  "card.tilt": id === "tilt",
                }),
              "motion",
            )}
            <div className="mb-3 mt-7">
              <p className="label">First impressions</p>
              <h4 className="mt-2 text-sm">Choose how your card arrives.</h4>
            </div>
            {tiles(
              ENTRANCES,
              p.card.entrance || "none",
              (id) => setProfile("card.entrance", id),
              "entrance",
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              Open the entry preview, then enter again to replay the arrival.
            </p>
          </>
        )}
        {category === "background" && (
          <div className="flex items-center gap-2 text-xs leading-relaxed text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            Only your selected background runs in the full preview.
          </div>
        )}
      </Panel>
      <Panel
        title="Motion preferences"
        desc="Make your page comfortable to spend time in."
      >
        <div className="space-y-4">
          <SliderRow
            label="Animation speed"
            value={fx.speed ?? 1}
            min={0.25}
            max={2}
            step={0.05}
            unit="×"
            onChange={set("speed")}
          />
          <ToggleRow
            label="Keep my page still"
            checked={!!fx.reducedMotion}
            onChange={set("reducedMotion")}
            testid="reduce-motion"
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Your visitors’ reduced-motion preference is always respected.
          </p>
        </div>
      </Panel>
      <Panel
        title="The finishing touch"
        desc="Dress up your avatar without changing your picture."
      >
        <button
          data-testid="open-decoration-picker"
          onClick={() => setOpen(true)}
          className="flex w-full items-center gap-4 rounded-lg border bg-surface-sunken p-4 text-left"
        >
          <Avatar
            media={p.media.avatar}
            name={p.username}
            size={48}
            decoration={fx.decoration}
            hue={fx.decoHue}
            decoSize={fx.decoSize}
          />
          <span className="min-w-0 flex-1">
            <strong className="block text-xs">Avatar decoration</strong>
            <span className="mt-1 block truncate text-xs text-muted-foreground">
              {fx.decoration?.label || "Find something that feels like you"}
            </span>
          </span>
          <ChevronRight size={16} />
        </button>
      </Panel>
      {open && <DecorationPicker open={open} onOpenChange={setOpen} />}
    </>
  );
}
