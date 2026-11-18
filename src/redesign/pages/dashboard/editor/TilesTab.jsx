import { useEffect, useState } from "react";
import {
  Activity, BarChart3, CircleDot, Clapperboard, Clock3, Copy, CloudSun, Hash, Hourglass, Image as ImageIcon,
  LayoutGrid, Link2, Loader2, MessageCircle, Music, Plus, Search, StickyNote, Trash2, MonitorPlay,
} from "lucide-react";
import { toast } from "sonner";
import { useStore, fileToDataUrl } from "../../../lib/store";
import { Panel, Field, SliderRow, ToggleRow, ChoiceChips, inputCls, btnCls, ghostCls } from "../../../components/Controls";
import { SortableList } from "../../../components/ui/sortable-list";
import { LAYOUTS, TILE_SIZES, TILE_TYPES, tileSize } from "../../../lib/effectRegistry";
import { videoEmbed } from "../../../components/ProfileTiles";
import { StageTilePreview } from "../../../components/ProfileStage";

const ICONS = {
  link: Link2, music: Music, discord: MessageCircle, tiktok: Clapperboard, video: MonitorPlay, clock: Clock3,
  weather: CloudSun, status: CircleDot, note: StickyNote, stat: Hash, progress: BarChart3, countdown: Hourglass, image: ImageIcon,
};
const SIZE_NAMES = { small: "Small", wide: "Wide", tall: "Tall", large: "Large" };
const SPANS = { small: [1, 1], wide: [2, 1], tall: [1, 2], large: [2, 2] };
const MAX_TILES = 16;
const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const zones = (() => { try { return Intl.supportedValuesOf("timeZone"); } catch { return ["Europe/London", "America/New_York", "Asia/Tokyo"]; } })();
const localZone = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ""; } })();
const GROUPS = [
  ["From your page", ["link", "music", "discord", "tiktok"]],
  ["About you", ["status", "clock", "weather", "note", "image"]],
  ["Numbers and dates", ["stat", "progress", "countdown", "video"]],
];

// A tile as it starts out: its first allowed size and sensible blanks.
const freshTile = (type, p) => {
  const firstLink = p.links.find((link) => link.kind !== "section");
  const extra = {
    link: { ref: firstLink?.id },
    clock: { timezone: localZone, title: p.location?.split(",")[0] || "" },
    note: { text: "" },
    countdown: { title: "", date: "" },
    image: { src: "", title: "", url: "" },
    video: { url: "", title: "" },
    weather: { title: "", lat: 0, lon: 0, units: "c" },
    status: { state: "online", text: "" },
    stat: { value: "", title: "", sub: "" },
    progress: { title: "", value: 50, note: "" },
  }[type] || {};
  return { id: newId(), type, size: TILE_SIZES[type]?.[0] || "small", ...extra };
};

// Ready-made sets for an empty grid.
const STARTERS = [
  ["About me", "Status, local time and a note.", (p) => [
    { ...freshTile("status", p), text: "Making something new" },
    freshTile("clock", p),
    { ...freshTile("note", p), text: "Say hi, I don't bite." },
  ]],
  ["Creator", "Your numbers, a goal and your socials.", (p) => [
    { ...freshTile("stat", p), value: "10K", title: "Followers" },
    { ...freshTile("stat", p), value: "250", title: "Videos" },
    { ...freshTile("progress", p), title: "Road to 20K", value: 50 },
    ...p.links.filter((link) => link.kind !== "section" && link.platform !== "website").slice(0, 2).map((link) => ({ ...freshTile("link", p), ref: link.id })),
  ]],
  ["Music", "Your track, Discord and what's next.", (p) => [
    freshTile("music", p),
    freshTile("discord", p),
    { ...freshTile("countdown", p), title: "Next release" },
    { ...freshTile("status", p), text: "In the studio" },
  ]],
];

// The automatic grid (no tiles chosen): cards for the first four socials.
const automaticTiles = (p) => p.links.filter((link) => link.kind !== "section" && link.platform !== "website").slice(0, 4).map((link) => ({ ...freshTile("link", p), ref: link.id }));

function SizeIcon({ size }) {
  const [cols, rows] = SPANS[size] || [1, 1];
  return (
    <span className="grid size-5 shrink-0 grid-cols-2 grid-rows-2 gap-[2px]" aria-hidden="true">
      <span className="rounded-[2px] bg-current" style={{ gridColumn: `span ${cols}`, gridRow: `span ${rows}` }} />
    </span>
  );
}

function WeatherFields({ tile, onChange }) {
  const [query, setQuery] = useState(tile.title || "");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState(null);
  const find = async (event) => {
    event?.preventDefault();
    if (query.trim().length < 2) return;
    setBusy(true);
    try {
      const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=5&language=en&format=json`);
      const json = await response.json();
      setResults(json.results || []);
    } catch {
      toast.error("Couldn't search for places right now. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid gap-3">
      <Field label="Place">
        <div className="flex gap-2">
          <input className={inputCls} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && find(e)} placeholder="London" data-testid="tile-weather-search" />
          <button type="button" className={ghostCls} onClick={find} disabled={busy} aria-label="Find place">{busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}</button>
        </div>
      </Field>
      {results && (
        results.length ? (
          <div className="grid gap-1" aria-label="Places">
            {results.map((place) => (
              <button key={`${place.latitude},${place.longitude}`} type="button" data-testid="tile-weather-place" onClick={() => { onChange({ title: place.name, lat: place.latitude, lon: place.longitude }); setResults(null); setQuery(place.name); }}
                className="rounded-md px-3 py-2 text-left text-sm hover:bg-surface-raised">
                {place.name}<span className="text-faint">{[place.admin1, place.country].filter(Boolean).length ? ` · ${[place.admin1, place.country].filter(Boolean).join(", ")}` : ""}</span>
              </button>
            ))}
          </div>
        ) : <p className="text-xs text-faint">No places found. Try a bigger town nearby.</p>
      )}
      {tile.lat || tile.lon ? <p className="text-xs text-faint">Showing the weather for {tile.title || "your place"}. Visitors see it live.</p> : <p className="text-xs text-faint">Pick a place and the tile shows its live weather.</p>}
      <ChoiceChips as="chips" value={tile.units || "c"} options={[["c", "°C"], ["f", "°F"]]} onChange={(units) => onChange({ units })} label="Units" testid="tile-weather-units" />
    </div>
  );
}

function ImageFields({ tile, onChange }) {
  const [busy, setBusy] = useState(false);
  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return toast.error("Choose a picture under 10 MB.");
    setBusy(true);
    try { onChange({ src: await fileToDataUrl(file, 10, "image") }); } catch (error) { toast.error(error?.message || "That picture could not be uploaded."); } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-3 sm:grid-cols-[auto_1fr]">
      <label className="relative grid size-24 cursor-pointer place-items-center overflow-hidden rounded-md border border-dashed border-line-strong bg-surface-sunken text-xs text-faint hover:border-foreground/40">
        {tile.src ? <img src={tile.src} alt="" className="absolute inset-0 h-full w-full object-cover" /> : busy ? "Uploading…" : "Add picture"}
        <input type="file" accept="image/*" hidden onChange={pick} />
      </label>
      <div className="grid gap-3">
        <Field label="Caption (optional)"><input className={inputCls} maxLength={80} value={tile.title || ""} onChange={(e) => onChange({ title: e.target.value })} /></Field>
        <Field label="Opens a link (optional)"><input className={inputCls} value={tile.url || ""} onChange={(e) => onChange({ url: e.target.value })} placeholder="https://" /></Field>
      </div>
    </div>
  );
}

function TileFields({ tile, links, onChange }) {
  const set = (key) => (event) => onChange({ [key]: event.target.value });
  switch (tile.type) {
    case "link":
      return (
        <Field label="Which link">
          <select className={inputCls} value={tile.ref} onChange={set("ref")}>
            {links.filter((link) => link.kind !== "section").map((link) => <option key={link.id} value={link.id}>{link.label || link.url || link.copy}</option>)}
          </select>
        </Field>
      );
    case "clock":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Time zone">
            <select className={inputCls} value={tile.timezone || ""} onChange={set("timezone")}>
              <option value="">The visitor's own time</option>
              {zones.map((zone) => <option key={zone} value={zone}>{zone.replace(/_/g, " ")}</option>)}
            </select>
          </Field>
          <Field label="Place name"><input className={inputCls} maxLength={40} value={tile.title || ""} onChange={set("title")} placeholder="Osaka" /></Field>
          <ToggleRow label="12-hour clock" checked={Boolean(tile.hour12)} onChange={(value) => onChange({ hour12: value })} />
        </div>
      );
    case "weather":
      return <WeatherFields tile={tile} onChange={onChange} />;
    case "status":
      return (
        <div className="grid gap-3">
          <ChoiceChips as="chips" value={tile.state || "online"} options={[["online", "Online"], ["away", "Away"], ["busy", "Busy"], ["offline", "Offline"]]} onChange={(state) => onChange({ state })} label="Status" testid="tile-status-state" />
          <Field label="What you're up to" hint={`${(tile.text || "").length}/80`}><input className={inputCls} maxLength={80} value={tile.text || ""} onChange={set("text")} placeholder="Streaming at 8pm" /></Field>
        </div>
      );
    case "note":
      return (
        <div className="grid gap-3">
          <Field label="Text" hint={`${(tile.text || "").length}/280`}><textarea className={`${inputCls} min-h-20`} maxLength={280} value={tile.text || ""} onChange={set("text")} placeholder="Commissions open in December." /></Field>
          <Field label="Small label (optional)"><input className={inputCls} maxLength={40} value={tile.title || ""} onChange={set("title")} placeholder="Status" /></Field>
        </div>
      );
    case "stat":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Number"><input className={inputCls} maxLength={16} value={tile.value || ""} onChange={set("value")} placeholder="18K" data-testid="tile-stat-value" /></Field>
          <Field label="What it counts"><input className={inputCls} maxLength={40} value={tile.title || ""} onChange={set("title")} placeholder="Followers" /></Field>
          <Field label="Small print (optional)"><input className={inputCls} maxLength={40} value={tile.sub || ""} onChange={set("sub")} placeholder="On TikTok" /></Field>
        </div>
      );
    case "progress":
      return (
        <div className="grid gap-3">
          <Field label="What's in progress"><input className={inputCls} maxLength={60} value={tile.title || ""} onChange={set("title")} placeholder="New album" /></Field>
          <SliderRow label="How far along" value={tile.value ?? 50} min={0} max={100} unit="%" onChange={(value) => onChange({ value })} />
          <Field label="Note (optional)"><input className={inputCls} maxLength={40} value={tile.note || ""} onChange={set("note")} placeholder="Mixing the last song" /></Field>
        </div>
      );
    case "countdown":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="What's coming"><input className={inputCls} maxLength={60} value={tile.title || ""} onChange={set("title")} placeholder="New album" /></Field>
          <Field label="Date"><input type="date" className={inputCls} value={(tile.date || "").slice(0, 10)} onChange={(e) => onChange({ date: e.target.value ? new Date(`${e.target.value}T00:00:00`).toISOString() : "" })} /></Field>
        </div>
      );
    case "video": {
      const bad = tile.url && !videoEmbed(tile.url);
      return (
        <div className="grid gap-3">
          <Field label="YouTube or Vimeo link"><input className={inputCls} value={tile.url || ""} onChange={set("url")} placeholder="https://youtu.be/…" data-testid="tile-video-url" /></Field>
          {bad && <p className="text-xs text-danger" role="alert">That isn't a YouTube or Vimeo video link.</p>}
          <Field label="Title (optional)"><input className={inputCls} maxLength={80} value={tile.title || ""} onChange={set("title")} /></Field>
        </div>
      );
    }
    case "image":
      return <ImageFields tile={tile} onChange={onChange} />;
    default: {
      const where = { music: "the Music tab", discord: "Widgets › Discord", tiktok: "Widgets › TikTok (Large shows your video too)" }[tile.type];
      return <p className="text-xs text-faint">Shows what you set up in {where}. If that's empty, the tile is hidden.</p>;
    }
  }
}

export default function TilesTab() {
  const { user, setProfile, updateProfile } = useStore();
  const p = user.profile;
  const tiles = p.tiles || [];
  const onDuo = p.card.layout === "duo";
  const layoutName = LAYOUTS.find((layout) => layout.id === p.card.layout)?.name || p.card.layout;
  const [openId, setOpenId] = useState(null);
  const save = (next) => setProfile("tiles", next);
  const add = (type) => {
    if (tiles.length >= MAX_TILES) return toast.error(`The grid holds up to ${MAX_TILES} tiles.`);
    if (type === "link" && !p.links.some((link) => link.kind !== "section")) return toast.error("Add a link in the Links tab first.");
    const tile = freshTile(type, p);
    // Starting from the automatic grid keeps what visitors already see.
    save([...(tiles.length ? tiles : automaticTiles(p)), tile]);
    setOpenId(tile.id);
  };
  const start = (make) => {
    const set = make(p).slice(0, MAX_TILES);
    save(set);
    setOpenId(set[0]?.id || null);
  };
  const change = (id, patch) => save(tiles.map((tile) => (tile.id === id ? { ...tile, ...patch } : tile)));
  const remove = (id) => { save(tiles.filter((tile) => tile.id !== id)); if (openId === id) setOpenId(null); };
  const duplicate = (tile) => {
    if (tiles.length >= MAX_TILES) return toast.error(`The grid holds up to ${MAX_TILES} tiles.`);
    const copy = { ...tile, id: newId() };
    const index = tiles.findIndex((item) => item.id === tile.id);
    save([...tiles.slice(0, index + 1), copy, ...tiles.slice(index + 1)]);
    setOpenId(copy.id);
  };
  const label = (tile) => {
    const type = TILE_TYPES.find((t) => t.id === tile.type)?.name || tile.type;
    if (tile.type === "link") return p.links.find((l) => l.id === tile.ref)?.label || "Link";
    if (tile.type === "stat" && tile.value) return `${tile.value} ${tile.title || ""}`.trim();
    if (tile.type === "status" && tile.text) return tile.text;
    return tile.title || (tile.type === "note" && tile.text ? tile.text.slice(0, 40) : type);
  };

  // Jump the phone preview to the tile being edited, with a short flash.
  useEffect(() => {
    if (!openId || !onDuo) return undefined;
    const timer = setTimeout(() => {
      const el = document.querySelector(`[data-testid="editor-preview"] [data-tile-id="${CSS.escape(openId)}"]`);
      if (!el) return;
      const region = el.closest('[data-testid="profile-scroll-region"]');
      if (region) {
        const box = el.getBoundingClientRect();
        const view = region.getBoundingClientRect();
        if (box.top < view.top || box.bottom > view.bottom) region.scrollBy({ top: box.top - view.top - view.height / 3, behavior: "smooth" });
      }
      el.classList.remove("st-flash");
      void el.offsetWidth;
      el.classList.add("st-flash");
    }, 250);
    return () => clearTimeout(timer);
  }, [openId, onDuo]);

  return (
    <>
      {!onDuo && (
        <div className="mb-8 flex flex-wrap items-center gap-4 rounded-lg border border-primary/40 bg-primary/5 p-4" data-testid="tiles-layout-hint">
          <LayoutGrid className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm text-muted-foreground">Tiles only show in the <span className="text-foreground">Duo</span> layout, in the grid beside your card. Your page uses {layoutName}, so they're switched off.</p>
          <button type="button" className={btnCls} onClick={() => updateProfile({ "card.layout": "duo" })} data-testid="tiles-use-wall">Switch to Duo</button>
        </div>
      )}
      <fieldset disabled={!onDuo} className={`min-w-0 ${onDuo ? "" : "pointer-events-none opacity-45"}`} aria-describedby={onDuo ? undefined : "tiles-off"}>
        {!onDuo && <span id="tiles-off" className="sr-only">Tiles are off: switch to the Duo layout to use them.</span>}
        {!tiles.length && (
          <Panel title="Start with a set" desc="Pick one to fill your grid, then change anything." testid="tiles-starters">
            <div className="grid gap-2 sm:grid-cols-3">
              {STARTERS.map(([name, desc, make]) => (
                <button key={name} type="button" onClick={() => start(make)} data-testid={`tiles-start-${name.toLowerCase().replace(/\s+/g, "-")}`} className="rounded-lg border border-line bg-surface p-3 text-left hover:border-line-strong hover:bg-surface-raised">
                  <span className="block text-sm text-foreground">{name}</span>
                  <span className="mt-1 block text-xs text-faint">{desc}</span>
                </button>
              ))}
            </div>
          </Panel>
        )}

        <Panel title="Add a tile" desc="Tiles sit in two columns beside your card. Mix sizes for a grid nobody else has." testid="tiles-add">
          <div className="space-y-4">
            {GROUPS.map(([group, ids]) => (
              <div key={group}>
                <p className="label mb-2">{group}</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ids.map((id) => {
                    const type = TILE_TYPES.find((item) => item.id === id);
                    const Icon = ICONS[id];
                    return (
                      <button key={id} type="button" data-testid={`tile-add-${id}`} onClick={() => add(id)} className="flex min-w-0 flex-col items-start gap-2 rounded-lg border border-line bg-surface p-3 text-left hover:border-line-strong hover:bg-surface-raised">
                        <span className="flex w-full items-center justify-between"><Icon className="size-5 text-foreground" aria-hidden="true" /><Plus className="size-4 text-faint" aria-hidden="true" /></span>
                        <span className="text-sm text-foreground">{type.name}</span>
                        <span className="text-xs leading-4 text-faint">{type.description}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Your grid" desc={tiles.length ? "Click a tile to edit it. Drag the list to reorder; small tiles fill gaps on their own." : "Nothing chosen yet: Duo shows cards for your socials on its own. Add a tile or pick a set to take control."} testid="tiles-list">
          {tiles.length > 0 ? (
            <div className="grid gap-5">
              <div>
                <p className="label mb-2">Map</p>
                <div className="grid max-w-sm grid-flow-row-dense grid-cols-2 auto-rows-[2.75rem] gap-1.5 rounded-lg border border-line bg-surface-sunken p-1.5" data-testid="tiles-map" aria-label="Map of your grid">
                  {tiles.map((tile) => {
                    const size = tileSize(tile.type, tile.size);
                    const [cols, rows] = SPANS[size];
                    const Icon = ICONS[tile.type] || LayoutGrid;
                    const open = openId === tile.id;
                    return (
                      <button key={tile.id} type="button" onClick={() => setOpenId(open ? null : tile.id)} aria-pressed={open} aria-label={`Edit ${label(tile)}`}
                        className={`flex min-w-0 items-center gap-1.5 overflow-hidden rounded-md border px-2 text-left text-[11px] ${open ? "border-primary bg-primary/15 text-foreground" : "border-line bg-surface text-muted-foreground hover:border-line-strong"}`}
                        style={{ gridColumn: `span ${cols}`, gridRow: `span ${rows}` }}>
                        <Icon className="size-3.5 shrink-0" aria-hidden="true" /><span className="truncate">{label(tile)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <SortableList
                items={tiles}
                getKey={(tile) => tile.id}
                getLabel={label}
                onReorder={save}
                label="Tiles"
                className="grid gap-2"
                renderItem={(tile) => {
                  const Icon = ICONS[tile.type] || LayoutGrid;
                  const open = openId === tile.id;
                  const size = tileSize(tile.type, tile.size);
                  const sizes = TILE_SIZES[tile.type] || ["small"];
                  return (
                    <div data-testid={`tile-row-${tile.type}`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <Icon className="size-4 shrink-0 text-faint" aria-hidden="true" />
                        <button type="button" onClick={() => setOpenId(open ? null : tile.id)} aria-expanded={open} className="min-w-0 flex-1 truncate text-left text-sm text-foreground hover:text-primary">{label(tile)}</button>
                        {sizes.length > 1 && (
                          <div className="flex gap-0.5 rounded-md border border-line bg-surface-sunken p-0.5" role="group" aria-label="Tile size" data-testid={`tile-size-${tile.type}`}>
                            {sizes.map((id) => (
                              <button key={id} type="button" onClick={() => change(tile.id, { size: id })} aria-pressed={size === id} title={SIZE_NAMES[id]} aria-label={SIZE_NAMES[id]}
                                className={`grid size-7 place-items-center rounded-[5px] ${size === id ? "bg-primary/20 text-primary" : "text-faint hover:text-foreground"}`}>
                                <SizeIcon size={id} />
                              </button>
                            ))}
                          </div>
                        )}
                        <button type="button" onClick={() => duplicate(tile)} aria-label={`Duplicate ${label(tile)}`} title="Duplicate" className="grid size-8 shrink-0 place-items-center rounded-md text-faint hover:bg-surface-raised hover:text-foreground"><Copy className="size-4" aria-hidden="true" /></button>
                        <button type="button" onClick={() => remove(tile.id)} aria-label={`Remove ${label(tile)}`} title="Remove" className="grid size-8 shrink-0 place-items-center rounded-md text-faint hover:bg-danger/10 hover:text-danger"><Trash2 className="size-4" aria-hidden="true" /></button>
                      </div>
                      {open && (
                        <div className="mt-3 grid gap-4 border-t border-line pt-3" data-testid="tile-editor">
                          <TileFields tile={tile} links={p.links} onChange={(patch) => change(tile.id, patch)} />
                          <div>
                            <p className="label mb-2 flex items-center gap-1.5"><Activity className="size-3.5" aria-hidden="true" />Preview, at its real size in your grid</p>
                            <div className="rounded-lg p-3" style={{ background: p.card.bgColor }} data-testid="tile-preview">
                              <StageTilePreview p={p} tile={{ ...tile, size }} />
                            </div>
                            <p className="mt-2 text-xs text-faint">Empty tiles stay hidden from visitors.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }}
              />
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-line-strong p-6 text-center text-sm text-muted-foreground">No tiles yet.</div>
          )}
          {tiles.length > 0 && (
            <div className="mt-4 flex justify-end">
              <button type="button" className={ghostCls} onClick={() => { save([]); setOpenId(null); }}>Go back to the automatic grid</button>
            </div>
          )}
        </Panel>
      </fieldset>
    </>
  );
}
