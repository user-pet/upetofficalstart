import { useState } from "react";
import { Link2, Music, Clock3, StickyNote, Hourglass, Image as ImageIcon, MessageCircle, Clapperboard, Trash2, Plus, LayoutGrid } from "lucide-react";
import { toast } from "sonner";
import { useStore, fileToDataUrl } from "../../../lib/store";
import { Panel, Field, ToggleRow, ChoiceChips, inputCls, btnCls, ghostCls } from "../../../components/Controls";
import { SortableList } from "../../../components/ui/sortable-list";
import { TILE_TYPES } from "../../../lib/effectRegistry";
import { boardTiles } from "../../../components/ProfileTiles";

const ICONS = { link: Link2, music: Music, discord: MessageCircle, tiktok: Clapperboard, clock: Clock3, note: StickyNote, countdown: Hourglass, image: ImageIcon };
const SIZES = [["small", "Small"], ["wide", "Wide"], ["tall", "Tall"], ["large", "Large"]];
const MAX_TILES = 16;
const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const zones = (() => { try { return Intl.supportedValuesOf("timeZone"); } catch { return ["Europe/London", "America/New_York", "Asia/Tokyo"]; } })();
const localZone = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ""; } })();

// The small map of sizes on each row: how the tile sits on a four-column wall.
function SizeMap({ size }) {
  const cells = { small: [1, 1], wide: [2, 1], tall: [1, 2], large: [2, 2] }[size] || [1, 1];
  return (
    <span className="grid size-7 shrink-0 grid-cols-2 grid-rows-2 gap-0.5 rounded-sm border border-line p-0.5" aria-hidden="true">
      <span className="rounded-[2px] bg-primary" style={{ gridColumn: `span ${cells[0]}`, gridRow: `span ${cells[1]}` }} />
    </span>
  );
}

function TileFields({ tile, links, onChange }) {
  const set = (key) => (event) => onChange({ [key]: event.target.value });
  if (tile.type === "link") {
    return (
      <Field label="Which link">
        <select className={inputCls} value={tile.ref} onChange={set("ref")}>
          {links.filter((link) => link.kind !== "section").map((link) => <option key={link.id} value={link.id}>{link.label || link.url || link.copy}</option>)}
        </select>
      </Field>
    );
  }
  if (tile.type === "clock") {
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
  }
  if (tile.type === "note") {
    return (
      <div className="grid gap-3">
        <Field label="Text" hint={`${(tile.text || "").length}/280`}><textarea className={`${inputCls} min-h-20`} maxLength={280} value={tile.text || ""} onChange={set("text")} placeholder="Commissions open in December." /></Field>
        <Field label="Small label (optional)"><input className={inputCls} maxLength={40} value={tile.title || ""} onChange={set("title")} placeholder="Status" /></Field>
      </div>
    );
  }
  if (tile.type === "countdown") {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="What's coming"><input className={inputCls} maxLength={60} value={tile.title || ""} onChange={set("title")} placeholder="New album" /></Field>
        <Field label="Date"><input type="date" className={inputCls} value={(tile.date || "").slice(0, 10)} onChange={(e) => onChange({ date: e.target.value ? new Date(`${e.target.value}T00:00:00`).toISOString() : "" })} /></Field>
      </div>
    );
  }
  if (tile.type === "image") return <ImageFields tile={tile} onChange={onChange} />;
  const where = { music: "the Music tab", discord: "Widgets › Discord", tiktok: "Widgets › TikTok" }[tile.type];
  return <p className="text-xs text-faint">Shows what you set up in {where}. If that's empty, the tile is hidden.</p>;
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

export default function TilesTab() {
  const { user, setProfile, updateProfile } = useStore();
  const p = user.profile;
  const tiles = p.tiles || [];
  // Tiles fill the grid beside your card in the Duo layout.
  const onWall = p.card.layout === "duo";
  const [openId, setOpenId] = useState(null);
  const save = (next) => setProfile("tiles", next);
  const add = (type) => {
    if (tiles.length >= MAX_TILES) return toast.error(`A wall holds up to ${MAX_TILES} tiles.`);
    const firstLink = p.links.find((link) => link.kind !== "section");
    if (type === "link" && !firstLink) return toast.error("Add a link in the Links tab first.");
    const base = { id: newId(), type, size: ["music", "discord", "tiktok", "note"].includes(type) ? "wide" : "small" };
    const extra = { link: { ref: firstLink?.id }, clock: { timezone: localZone, title: p.location?.split(",")[0] || "" }, note: { text: "" }, countdown: { title: "", date: "" }, image: { src: "", title: "", url: "" } }[type] || {};
    // Starting from the automatic wall keeps what visitors already see.
    const start = tiles.length ? tiles : boardTiles(p).map((tile) => ({ ...tile, id: newId() }));
    const tile = { ...base, ...extra };
    save([...start, tile]);
    setOpenId(tile.id);
  };
  const change = (id, patch) => save(tiles.map((tile) => (tile.id === id ? { ...tile, ...patch } : tile)));
  const remove = (id) => save(tiles.filter((tile) => tile.id !== id));
  const label = (tile) => {
    const type = TILE_TYPES.find((t) => t.id === tile.type)?.name || tile.type;
    if (tile.type === "link") return p.links.find((l) => l.id === tile.ref)?.label || "Link";
    return tile.title || (tile.type === "note" && tile.text ? tile.text.slice(0, 40) : type);
  };

  return (
    <>
      {!onWall && (
        <div className="mb-8 flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface-raised p-4" data-testid="tiles-layout-hint">
          <LayoutGrid className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm text-muted-foreground">Tiles show beside your card in the <span className="text-foreground">Duo</span> layout.</p>
          <button type="button" className={btnCls} onClick={() => updateProfile({ "card.layout": "duo" })} data-testid="tiles-use-wall">Switch to Duo</button>
        </div>
      )}
      <Panel title="Add a tile" desc="Each tile is a block in the grid beside your card. Mix sizes for a layout nobody else has." testid="tiles-add">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TILE_TYPES.map((type) => {
            const Icon = ICONS[type.id];
            return (
              <button key={type.id} type="button" data-testid={`tile-add-${type.id}`} onClick={() => add(type.id)} className="flex min-w-0 flex-col items-start gap-2 rounded-lg border border-line bg-surface p-3 text-left hover:border-line-strong hover:bg-surface-raised">
                <span className="flex w-full items-center justify-between"><Icon className="size-5 text-foreground" aria-hidden="true" /><Plus className="size-4 text-faint" aria-hidden="true" /></span>
                <span className="text-sm text-foreground">{type.name}</span>
                <span className="text-xs leading-4 text-faint">{type.description}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel title="Your wall" desc={tiles.length ? "Drag to reorder, or use the handle with the arrow keys. Bigger tiles fill gaps automatically." : "Nothing arranged yet: your wall shows your music, widgets and links on its own. Add a tile to take control."} testid="tiles-list">
        {tiles.length > 0 ? (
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
              return (
                <div data-testid={`tile-row-${tile.type}`}>
                  <div className="flex items-center gap-3">
                    <Icon className="size-4 shrink-0 text-faint" aria-hidden="true" />
                    <button type="button" onClick={() => setOpenId(open ? null : tile.id)} aria-expanded={open} className="min-w-0 flex-1 truncate text-left text-sm text-foreground hover:text-primary">{label(tile)}</button>
                    <SizeMap size={tile.size} />
                    <select aria-label="Tile size" value={tile.size} onChange={(e) => change(tile.id, { size: e.target.value })} className="h-8 rounded-md border border-line bg-surface-raised px-2 text-xs text-foreground" data-testid={`tile-size-${tile.type}`}>
                      {SIZES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </select>
                    <button type="button" onClick={() => remove(tile.id)} aria-label={`Remove ${label(tile)}`} className="grid size-8 shrink-0 place-items-center rounded-md text-faint hover:bg-danger/10 hover:text-danger"><Trash2 className="size-4" aria-hidden="true" /></button>
                  </div>
                  {open && <div className="mt-3 border-t border-line pt-3"><TileFields tile={tile} links={p.links} onChange={(patch) => change(tile.id, patch)} /></div>}
                </div>
              );
            }}
          />
        ) : (
          <div className="rounded-lg border border-dashed border-line-strong p-6 text-center text-sm text-muted-foreground">No tiles yet.</div>
        )}
        {tiles.length > 0 && (
          <div className="mt-4 flex justify-end">
            <button type="button" className={ghostCls} onClick={() => save([])}>Go back to the automatic wall</button>
          </div>
        )}
      </Panel>

      <Panel title="Wall arrangement" desc="Where your card sits relative to the tiles." testid="tiles-arrange">
        <ChoiceChips testid="board-arrange" value={p.card.board || "wall"} options={[["wall", "Header across the top"], ["side", "Card beside the tiles"]]} onChange={(value) => setProfile("card.board", value)} />
      </Panel>
    </>
  );
}
