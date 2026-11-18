import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Image01Icon } from "@hugeicons/core-free-icons";
import { AlignLeft, ArrowUpRight, CalendarDays, Check, Code2, FileStack, FolderGit2, Gamepad2, ImagePlus, Images, ListOrdered, Loader2, Plus, Search, Trash2, UserRound, X } from "lucide-react";
import { useStore, fileToDataUrl } from "../../../lib/store";
import { normalizeLink } from "../../../lib/platforms";
import { PAGE_TYPES, PAGE_STYLES, PAGE_STYLE_DEFAULTS, HEADING_EFFECTS, GAME_PLATFORMS, effectLabel } from "../../../lib/effectRegistry";
import { Panel, Field, SliderRow, ColorRow, ToggleRow, ChoiceChips, inputCls, btnCls, ghostCls } from "../../../components/Controls";
import { SortableList } from "../../../components/ui/sortable-list";
import { Tabs, TabsList, TabsTrigger } from "../../../components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../../components/ui/dialog";
import { FileUpload } from "../../../components/ui/file-upload-2";
import { usePreviewPage, setPreviewPage } from "./previewPage";

const MAX_PAGES = 6;
const MAX_ITEMS = { gallery: 16, games: 24, dates: 16, projects: 16 };
const PICTURE_MAX_MB = 10;
const RESERVED = ["shop", "donate", "chat", "api", "edit"];
const ICONS = { specs: ListOrdered, gallery: Images, text: AlignLeft, games: Gamepad2, dates: CalendarDays, projects: FolderGit2 };
const TYPE_NAMES = Object.fromEntries(PAGE_TYPES.map((type) => [type.id, type.name]));

const newId = (prefix) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const slugify = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24);
// While typing, a trailing "-" stays so "about-me" can be typed; the address
// is tidied when the field loses focus (and again on save).
const typingSlug = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+/, "").slice(0, 24);
const uniqueSlug = (base, pages) => {
  const root = base || "page";
  let slug = root;
  for (let n = 2; pages.some((page) => page.slug === slug) || RESERVED.includes(slug); n += 1) {
    slug = `${root.slice(0, 23 - String(n).length).replace(/-+$/, "")}-${n}`;
  }
  return slug;
};
// datetime-local works in local time; the profile stores ISO (UTC).
const toLocalInput = (iso) => {
  const time = Date.parse(iso || "");
  if (!Number.isFinite(time)) return "";
  return new Date(time - new Date(time).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const fromLocalInput = (value) => (value ? new Date(value).toISOString() : "");
const daysFromNow = (days, hour) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};
const nextFriday = () => daysFromNow(((5 - new Date().getDay() + 7) % 7) || 7, 20);
const startOfToday = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};
const named = (item) => Boolean(String(item.title || "").trim());

const blankPage = (type) => ({ id: newId("p"), type, slug: "", title: "", style: "", eyebrow: "", heading: "", body: "", rows: [], items: [], platforms: [], hidePast: false });
const blankDate = (date = daysFromNow(1, 20)) => ({ id: newId("d"), title: "", date, place: "", url: "" });
const blankProject = () => ({ id: newId("j"), title: "", body: "", tags: "", url: "", src: "" });

// What each blank page starts with.
const STARTERS = {
  specs: () => ({ title: "Setup", heading: "My desk", rows: [{ label: "", value: "" }] }),
  gallery: () => ({ title: "Gallery" }),
  text: () => ({ title: "About" }),
  games: () => ({ title: "Games", eyebrow: "What I play", heading: "Setup", platforms: ["pc"] }),
  dates: () => ({ title: "Dates", eyebrow: "Coming up", items: [blankDate()] }),
  projects: () => ({ title: "Projects", eyebrow: "Things I've made", items: [blankProject()] }),
};

// Ready-made pages: a kind of page with its parts already laid out.
const TEMPLATES = [
  { id: "about", name: "About me", description: "A few lines about who you are.", Icon: UserRound, type: "text", page: (name) => ({ title: "About me", heading: name ? `Hi, I'm ${name}` : "Hi there" }) },
  { id: "gaming", name: "Gaming setup", description: "The games you play, with real covers, and your gear.", Icon: Gamepad2, type: "games", page: () => ({ title: "Games", eyebrow: "What I play", heading: "Setup", platforms: ["pc"], rows: ["CPU", "GPU", "Mouse", "Keyboard", "Headset", "Monitor"].map((label) => ({ label, value: "" })) }) },
  { id: "calendar", name: "Calendar", description: "Streams, shows and drops, soonest first.", Icon: CalendarDays, type: "dates", page: () => ({ title: "Calendar", eyebrow: "Coming up", items: [blankDate(nextFriday())] }) },
  { id: "developer", name: "Developer", description: "What you've built, the stack, and where to see it.", Icon: Code2, type: "projects", page: () => ({ title: "Projects", eyebrow: "Things I've made", items: [blankProject()] }) },
];

// ── Small parts ───────────────────────────────────────────────────────────────

const Label = ({ children, aside }) => (
  <div className="mb-2 flex items-baseline justify-between gap-3">
    <p className="text-sm font-medium text-foreground">{children}</p>
    {aside && <span className="text-xs tabular-nums text-faint">{aside}</span>}
  </div>
);

const RemoveButton = ({ label, onClick }) => (
  <button type="button" aria-label={label} onClick={onClick} className="grid size-9 shrink-0 place-items-center rounded-md text-faint hover:bg-danger/10 hover:text-danger">
    <X className="size-4" aria-hidden="true" />
  </button>
);

// A link field that adds https:// when someone leaves it, like the Links tab.
function LinkInput({ value, onChange, testid, placeholder = "https://…" }) {
  const [typing, setTyping] = useState(false);
  const bad = !typing && value && !/^https?:\/\//i.test(value);
  return (
    <>
      <input data-testid={testid} className={inputCls} value={value || ""} onFocus={() => setTyping(true)} onChange={(e) => onChange(e.target.value.trim())} onBlur={(e) => { setTyping(false); onChange(normalizeLink(e.target.value) || e.target.value.trim()); }} placeholder={placeholder} autoCapitalize="none" spellCheck={false} inputMode="url" />
      {bad && <span className="block text-xs text-danger">That doesn't look like a web address, so it won't be saved.</span>}
    </>
  );
}

async function uploadPicture(file) {
  if (!file?.type?.startsWith("image/")) throw new Error("That file isn't a picture.");
  if (file.size > PICTURE_MAX_MB * 1024 * 1024) throw new Error(`${file.name} is over ${PICTURE_MAX_MB} MB.`);
  return fileToDataUrl(file, PICTURE_MAX_MB, "image");
}

// A square (or tall, for game covers) button that picks and uploads one picture.
function PictureButton({ value, onChange, label, testid, tall = false }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      onChange(await uploadPicture(file));
    } catch (error) {
      toast.error(error?.message || "That picture could not be uploaded.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" onClick={() => input.current?.click()} disabled={busy} aria-label={value ? `Change ${label}` : `Add ${label}`} title={value ? `Change ${label}` : `Add ${label}`} data-testid={testid}
        className={`relative grid shrink-0 place-items-center overflow-hidden rounded-md border border-dashed border-line-strong bg-surface-sunken text-faint hover:border-foreground/40 hover:text-foreground ${tall ? "h-[4.5rem] w-12" : "size-16"}`}>
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : value ? <img src={value} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <ImagePlus className="size-4" aria-hidden="true" />}
      </button>
      <input ref={input} type="file" accept="image/*" className="hidden" tabIndex={-1} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
    </>
  );
}

// A game cover with the same fallbacks as the public page.
function Cover({ game, className = "" }) {
  const sources = [game.src, game.wide, game.thumb].filter(Boolean);
  const [index, setIndex] = useState(0);
  if (!sources[index]) return <span className={`grid place-items-center bg-surface-raised text-faint ${className}`}><Gamepad2 className="size-4" aria-hidden="true" /></span>;
  return <img src={sources[index]} alt="" loading="lazy" onError={() => setIndex((n) => n + 1)} className={`object-cover ${className}`} />;
}

// ── Lists and text (the first kinds of page) ──────────────────────────────────

function Rows({ rows, onChange, labelHint = "CPU", valueHint = "Ryzen 7 9800X3D", addLabel = "Add a row", testid }) {
  const set = (index, key, value) => onChange(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  return (
    <div className="grid gap-2" data-testid={testid}>
      {rows.map((row, index) => (
        <div key={index} className="grid grid-cols-[minmax(0,.7fr)_minmax(0,1fr)_auto] gap-2">
          <input className={inputCls} aria-label="Label" maxLength={40} value={row.label} onChange={(e) => set(index, "label", e.target.value)} placeholder={labelHint} />
          <input className={inputCls} aria-label={row.label || "Value"} maxLength={120} value={row.value} onChange={(e) => set(index, "value", e.target.value)} placeholder={row.label ? "" : valueHint} />
          <RemoveButton label="Remove row" onClick={() => onChange(rows.filter((_, i) => i !== index))} />
        </div>
      ))}
      {rows.length < 24 && <button type="button" className={`${ghostCls} justify-self-start`} onClick={() => onChange([...rows, { label: "", value: "" }])}><Plus className="size-4" aria-hidden="true" />{addLabel}</button>}
    </div>
  );
}

function Pictures({ page, onChange }) {
  const items = page.items || [];
  const [busy, setBusy] = useState(false);
  const addFiles = async (picked) => {
    const files = [...picked].slice(0, MAX_ITEMS.gallery - items.length);
    if (!files.length) return;
    setBusy(true);
    const added = [];
    for (const file of files) {
      try { added.push({ id: newId("g"), src: await uploadPicture(file), title: file.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 80), url: "" }); } catch (error) { toast.error(error?.message || `${file.name} could not be uploaded.`); }
    }
    onChange({ items: [...items, ...added] });
    setBusy(false);
  };
  const set = (id, patch) => onChange({ items: items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  return (
    <div className="grid gap-3">
      <div className={items.length ? "grid grid-cols-2 gap-2 sm:grid-cols-4" : "hidden"}>
        {items.map((item) => (
          <div key={item.id} className="min-w-0 rounded-md border border-line bg-surface-sunken p-1.5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-sm">
              <img src={item.src} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <button type="button" aria-label="Remove picture" onClick={() => onChange({ items: items.filter((i) => i.id !== item.id) })} className="absolute right-1 top-1 grid size-7 place-items-center rounded-sm bg-background/85 text-foreground hover:text-danger"><X className="size-3.5" aria-hidden="true" /></button>
            </div>
            <input className="mt-1.5 w-full bg-transparent px-1 text-xs text-foreground outline-hidden" aria-label="Caption" maxLength={80} value={item.title} onChange={(e) => set(item.id, { title: e.target.value })} placeholder="Caption" />
          </div>
        ))}
      </div>
      {items.length < MAX_ITEMS.gallery ? (
        <FileUpload
          testid="gallery-upload"
          accept="image/*"
          acceptedFileTypes={[{ label: "Picture", icon: Image01Icon }]}
          multiple
          showFileList={false}
          busy={busy}
          busyLabel="Uploading…"
          title="Click to add pictures, or drop them here"
          description={`${MAX_ITEMS.gallery - items.length} more can go in this gallery, up to ${PICTURE_MAX_MB} MB each.`}
          browseLabel="Choose pictures"
          onFilesAccepted={addFiles}
        />
      ) : (
        <p className="text-xs text-faint">This gallery is full: {MAX_ITEMS.gallery} pictures.</p>
      )}
    </div>
  );
}

// ── Games & setup ─────────────────────────────────────────────────────────────

// Answers are kept for the session, so going back to a search costs nothing.
const searchCache = new Map();
const searchKey = (query) => String(query || "").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 60);

function useGameSearch(query) {
  const key = searchKey(query);
  const [result, setResult] = useState({ key: "", games: [], error: "" });
  useEffect(() => {
    if (key.length < 2 || searchCache.has(key)) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/games-search?q=${encodeURIComponent(key)}`, { signal: controller.signal });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Game search isn't answering right now. You can still add a game yourself.");
        const games = Array.isArray(data.games) ? data.games : [];
        searchCache.set(key, games);
        setResult({ key, games, error: "" });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ key, games: [], error: error?.message || "Game search isn't answering right now." });
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key]);
  if (key.length < 2) return { status: "idle", games: [] };
  if (searchCache.has(key)) return { status: "done", games: searchCache.get(key) };
  if (result.key === key) return result.error ? { status: "error", games: [], error: result.error } : { status: "done", games: result.games };
  return { status: "loading", games: [] };
}

function GameSearch({ games, onToggle, onManual, full, autoFocus }) {
  const [query, setQuery] = useState("");
  const search = useGameSearch(query);
  const added = new Set(games.map((game) => game.id));
  return (
    <div className="grid gap-3" data-testid="game-search">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden="true" />
        <input data-testid="game-search-input" type="search" className={`${inputCls} pl-9`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search for a game" aria-label="Search for a game" autoFocus={autoFocus} data-first-field={autoFocus || undefined} maxLength={60} spellCheck={false} />
        {search.status === "loading" && <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-faint" aria-label="Searching" />}
      </div>
      {search.status === "error" && <p className="text-sm text-danger" role="alert">{search.error}</p>}
      {search.status === "done" && !search.games.length && (
        <p className="text-sm text-muted-foreground" data-testid="game-search-empty">Nothing on Steam called that. Games like Valorant, League or Fortnite aren't on Steam: <button type="button" className="text-foreground underline underline-offset-2 hover:text-primary" onClick={() => onManual(query.trim())}>add it yourself</button> with your own picture.</p>
      )}
      {search.games.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6" aria-label="Games found" data-testid="game-results">
          {search.games.map((game) => {
            const on = added.has(game.id);
            return (
              <li key={game.id} className="min-w-0">
                <button type="button" onClick={() => onToggle(game)} disabled={!on && full} aria-pressed={on} data-testid={`game-result-${game.id}`}
                  className={`group block w-full rounded-md p-1 text-left disabled:opacity-40 ${on ? "bg-primary/10 ring-2 ring-primary" : "hover:bg-surface-raised"}`}>
                  <span className="relative block aspect-[2/3] overflow-hidden rounded-sm bg-surface-raised">
                    <Cover key={game.id} game={game} className="absolute inset-0 h-full w-full" />
                    <span className={`absolute right-1 top-1 grid size-6 place-items-center rounded-full ${on ? "bg-primary text-primary-foreground" : "bg-background/80 text-foreground opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`} aria-hidden="true">
                      {on ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
                    </span>
                  </span>
                  <span className="mt-1 block truncate text-xs text-foreground">{game.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {search.status !== "idle" && search.games.length > 0 && <p className="text-xs text-faint">Covers come from Steam. Not there? <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={() => onManual(query.trim())}>Add a game yourself</button>.</p>}
    </div>
  );
}

function GamesEditor({ page, onChange, fresh }) {
  const items = page.items || [];
  const full = items.length >= MAX_ITEMS.games;
  const set = (id, patch) => onChange({ items: items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  const toggle = (game) => {
    if (items.some((item) => item.id === game.id)) return onChange({ items: items.filter((item) => item.id !== game.id) });
    if (full) return toast.error(`A page holds up to ${MAX_ITEMS.games} games.`);
    onChange({ items: [...items, { id: game.id, title: game.title, src: game.src, wide: game.wide || "", thumb: game.thumb || "", url: game.url || "", note: "" }] });
  };
  const addManual = (title = "") => {
    if (full) return toast.error(`A page holds up to ${MAX_ITEMS.games} games.`);
    onChange({ items: [...items, { id: newId("m"), title: title.slice(0, 80), src: "", wide: "", thumb: "", url: "", note: "" }] });
  };
  const platforms = page.platforms || [];
  const togglePlatform = (id) => onChange({ platforms: platforms.includes(id) ? platforms.filter((value) => value !== id) : [...platforms, id] });
  return (
    <div className="grid gap-6">
      <div>
        <Label aside={`${items.length} of ${MAX_ITEMS.games}`}>Games</Label>
        <GameSearch games={items} onToggle={toggle} onManual={addManual} full={full} autoFocus={fresh} />
        {items.length > 0 && (
          <SortableList
            items={items}
            getKey={(item) => item.id}
            getLabel={(item) => item.title || "Game"}
            onReorder={(next) => onChange({ items: next })}
            label="Games"
            className="mt-4 grid gap-2"
            renderItem={(item) => (
              <div className="flex items-center gap-3" data-testid="page-game">
                {!item.id.startsWith("steam-")
                  ? <PictureButton tall value={item.src} onChange={(src) => set(item.id, { src })} label={`a cover for ${item.title || "this game"}`} testid="game-cover-upload" />
                  : <span className="relative h-[4.5rem] w-12 shrink-0 overflow-hidden rounded-md bg-surface-raised"><Cover key={item.id} game={item} className="absolute inset-0 h-full w-full" /></span>}
                <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                  <input className={inputCls} aria-label="Game" maxLength={80} value={item.title} onChange={(e) => set(item.id, { title: e.target.value })} placeholder="Game name" data-testid="game-title" />
                  <input className={inputCls} aria-label={`Note for ${item.title || "this game"}`} maxLength={60} value={item.note || ""} onChange={(e) => set(item.id, { note: e.target.value })} placeholder="Main, rank or hours" />
                </div>
                <RemoveButton label={`Remove ${item.title || "game"}`} onClick={() => onChange({ items: items.filter((entry) => entry.id !== item.id) })} />
              </div>
            )}
          />
        )}
        {items.some((item) => !named(item)) && <p className="mt-2 text-xs text-muted-foreground">Games without a name stay off your page.</p>}
      </div>
      <div>
        <Label>Plays on</Label>
        <div className="flex flex-wrap gap-2" data-testid="game-platforms">
          {GAME_PLATFORMS.map((entry) => {
            const on = platforms.includes(entry.id);
            return (
              <button key={entry.id} type="button" aria-pressed={on} onClick={() => togglePlatform(entry.id)} data-testid={`game-platform-${entry.id}`}
                className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm ${on ? "border-primary bg-primary/10 text-foreground" : "border-line text-muted-foreground hover:border-line-strong hover:text-foreground"}`}>
                {on && <Check className="size-3.5" aria-hidden="true" />}{entry.name}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <Label>Setup</Label>
        <div className="grid gap-3">
          <Field label="Heading" hint="Rows with nothing filled in stay off your page."><input className={inputCls} maxLength={40} value={page.heading || ""} onChange={(e) => onChange({ heading: e.target.value })} placeholder="Setup" /></Field>
          <Rows rows={page.rows || []} onChange={(rows) => onChange({ rows })} labelHint="Mouse" valueHint="Logitech G Pro X Superlight 2" addLabel="Add gear" testid="game-setup" />
        </div>
      </div>
    </div>
  );
}

// ── Dates and projects ───────────────────────────────────────────────────────

function DatesEditor({ page, onChange, fresh }) {
  const items = page.items || [];
  const set = (id, patch) => onChange({ items: items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  const today = startOfToday();
  const add = () => (items.length >= MAX_ITEMS.dates ? toast.error(`A page holds up to ${MAX_ITEMS.dates} dates.`) : onChange({ items: [...items, blankDate()] }));
  return (
    <div className="grid gap-3">
      <Label aside={`${items.length} of ${MAX_ITEMS.dates}`}>Dates</Label>
      {items.map((item, index) => {
        const time = Date.parse(item.date || "");
        const past = Number.isFinite(time) && time < today;
        const missing = !named(item) ? "Give it a name so it shows on your page." : !Number.isFinite(time) ? "Pick a day so it shows on your page." : "";
        return (
          <div key={item.id} className="grid gap-3 rounded-lg border border-line bg-surface-sunken p-3" data-testid="page-date">
            <div className="flex items-start gap-2">
              <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[minmax(0,1fr)_13.5rem]">
                <Field label="What"><input className={inputCls} maxLength={80} value={item.title} onChange={(e) => set(item.id, { title: e.target.value })} placeholder="Stream, show, release…" autoFocus={fresh && index === 0} data-first-field={(fresh && index === 0) || undefined} data-testid="date-title" /></Field>
                <Field label="When"><input type="datetime-local" className={inputCls} value={toLocalInput(item.date)} onChange={(e) => set(item.id, { date: fromLocalInput(e.target.value) })} data-testid="date-when" /></Field>
              </div>
              <div className="pt-7"><RemoveButton label={`Remove ${item.title || "date"}`} onClick={() => onChange({ items: items.filter((entry) => entry.id !== item.id) })} /></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Where (optional)"><input className={inputCls} maxLength={60} value={item.place || ""} onChange={(e) => set(item.id, { place: e.target.value })} placeholder="Twitch, London, online…" /></Field>
              <Field label="Link (optional)"><LinkInput value={item.url} onChange={(url) => set(item.id, { url })} placeholder="Tickets, stream or event page" /></Field>
            </div>
            {(past || missing) && (
              <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {past && <span className="rounded-full border border-line px-2 py-0.5 text-faint">{page.hidePast ? "Past, hidden" : "Past, shown faded"}</span>}
                {missing}
              </p>
            )}
          </div>
        );
      })}
      {items.length < MAX_ITEMS.dates && <button type="button" className={`${ghostCls} justify-self-start`} onClick={add} data-testid="date-add"><Plus className="size-4" aria-hidden="true" />Add a date</button>}
      <div className="rounded-lg border border-line px-4">
        <ToggleRow testid="dates-hide-past" label="Hide dates once their day is over" hint="Otherwise they stay on your page, faded." checked={Boolean(page.hidePast)} onChange={(hidePast) => onChange({ hidePast })} />
      </div>
    </div>
  );
}

function ProjectsEditor({ page, onChange, fresh }) {
  const items = page.items || [];
  const set = (id, patch) => onChange({ items: items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  const add = () => (items.length >= MAX_ITEMS.projects ? toast.error(`A page holds up to ${MAX_ITEMS.projects} projects.`) : onChange({ items: [...items, blankProject()] }));
  return (
    <div className="grid gap-3">
      <Label aside={`${items.length} of ${MAX_ITEMS.projects}`}>Projects</Label>
      {items.map((item, index) => (
        <div key={item.id} className="flex items-start gap-3 rounded-lg border border-line bg-surface-sunken p-3" data-testid="page-project">
          <PictureButton value={item.src} onChange={(src) => set(item.id, { src })} label={`a picture for ${item.title || "this project"}`} testid="project-picture" />
          <div className="grid min-w-0 flex-1 gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name"><input className={inputCls} maxLength={80} value={item.title} onChange={(e) => set(item.id, { title: e.target.value })} placeholder="What it's called" autoFocus={fresh && index === 0} data-first-field={(fresh && index === 0) || undefined} data-testid="project-title" /></Field>
              <Field label="Link (optional)"><LinkInput value={item.url} onChange={(url) => set(item.id, { url })} placeholder="github.com/you/project" /></Field>
            </div>
            <Field label="What it is" hint={`${(item.body || "").length}/200`}><textarea className={`${inputCls} min-h-16`} maxLength={200} value={item.body || ""} onChange={(e) => set(item.id, { body: e.target.value })} placeholder="One or two lines on what it does." /></Field>
            <Field label="Made with (optional)"><input className={inputCls} maxLength={60} value={item.tags || ""} onChange={(e) => set(item.id, { tags: e.target.value })} placeholder="React · TypeScript · Firebase" /></Field>
            {!named(item) && <p className="text-xs text-muted-foreground">Give it a name so it shows on your page.</p>}
          </div>
          <RemoveButton label={`Remove ${item.title || "project"}`} onClick={() => onChange({ items: items.filter((entry) => entry.id !== item.id) })} />
        </div>
      ))}
      {items.length < MAX_ITEMS.projects && <button type="button" className={`${ghostCls} justify-self-start`} onClick={add} data-testid="project-add"><Plus className="size-4" aria-hidden="true" />Add a project</button>}
    </div>
  );
}

// ── One page's settings ───────────────────────────────────────────────────────

function PageEditor({ page, pages, username, globalStyle, onChange, fresh }) {
  const ref = useRef(null);
  useEffect(() => {
    if (fresh) ref.current?.scrollIntoView({ block: "nearest" });
  }, [fresh]);
  const clash = page.slug && pages.some((other) => other.id !== page.id && other.slug === page.slug);
  const reserved = RESERVED.includes(page.slug);
  const addressHint = clash ? "Another page uses this address; saving adds a number to it." : reserved ? "user.pet uses that address; saving adds a number to it." : `user.pet/${username}/${page.slug || "…"}`;
  return (
    <div ref={ref} className="mt-3 grid gap-5 border-t border-line pt-4" data-testid="page-editor">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title"><input className={inputCls} maxLength={40} value={page.title} onChange={(e) => onChange({ title: e.target.value })} data-testid="page-title" /></Field>
        <Field label="Address" hint={addressHint}><input className={inputCls} maxLength={24} value={page.slug} onChange={(e) => onChange({ slug: typingSlug(e.target.value) })} onBlur={(e) => onChange({ slug: slugify(e.target.value) || slugify(page.title) || "page" })} data-testid="page-slug" /></Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Small line above the title (optional)"><input className={inputCls} maxLength={40} value={page.eyebrow || ""} onChange={(e) => onChange({ eyebrow: e.target.value })} placeholder="My favourites" /></Field>
        {page.type !== "text" && (
          <Field label="Style">
            <select className={inputCls} value={page.style || ""} onChange={(e) => onChange({ style: e.target.value })} data-testid="page-style-select">
              <option value="">Same as your other pages ({effectLabel(PAGE_STYLES, globalStyle)})</option>
              {PAGE_STYLES.map((style) => <option key={style.id} value={style.id}>{style.name}</option>)}
            </select>
          </Field>
        )}
      </div>
      {["specs", "text", "dates", "projects"].includes(page.type) && (
        <Field label={page.type === "text" ? "Heading inside the box (optional)" : "Heading above the list (optional)"}><input className={inputCls} maxLength={40} value={page.heading || ""} onChange={(e) => onChange({ heading: e.target.value })} /></Field>
      )}
      {page.type === "specs" && <Rows rows={page.rows || []} onChange={(rows) => onChange({ rows })} testid="page-rows" />}
      {page.type === "gallery" && <Pictures page={page} onChange={onChange} />}
      {page.type === "text" && (
        <Field label="Text" hint={`${(page.body || "").length}/2000`}>
          <textarea className={`${inputCls} min-h-40`} maxLength={2000} value={page.body || ""} onChange={(e) => onChange({ body: e.target.value })} placeholder="A few lines about you: what you do, what you're into, where to find you." autoFocus={fresh} data-first-field={fresh || undefined} data-testid="page-body" />
        </Field>
      )}
      {page.type === "games" && <GamesEditor page={page} onChange={onChange} fresh={fresh} />}
      {page.type === "dates" && <DatesEditor page={page} onChange={onChange} fresh={fresh} />}
      {page.type === "projects" && <ProjectsEditor page={page} onChange={onChange} fresh={fresh} />}
      <a href={`/${username}/${page.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 justify-self-start text-xs text-faint hover:text-foreground">Open the published page<ArrowUpRight className="size-3.5" aria-hidden="true" /></a>
    </div>
  );
}

// ── Adding pages ──────────────────────────────────────────────────────────────

function AddChoices({ onTemplate, onBlank }) {
  const card = "flex min-w-0 flex-col items-start gap-2 rounded-lg border border-line bg-surface p-3 text-left hover:border-line-strong hover:bg-surface-raised";
  return (
    <div className="grid gap-5">
      <div>
        <Label>Start from a template</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          {TEMPLATES.map((template) => (
            <button key={template.id} type="button" className={card} onClick={() => onTemplate(template)} data-testid={`page-template-${template.id}`}>
              <span className="flex w-full items-center justify-between"><template.Icon className="size-5 text-foreground" aria-hidden="true" /><span className="text-xs text-faint">{TYPE_NAMES[template.type]}</span></span>
              <span className="text-sm text-foreground">{template.name}</span>
              <span className="text-xs leading-4 text-faint">{template.description}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <Label>Or a blank page</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PAGE_TYPES.map((type) => {
            const Icon = ICONS[type.id] || FileStack;
            return (
              <button key={type.id} type="button" className={card} onClick={() => onBlank(type.id)} data-testid={`page-add-${type.id}`}>
                <Icon className="size-5 text-foreground" aria-hidden="true" />
                <span className="text-sm text-foreground">{type.name}</span>
                <span className="text-xs leading-4 text-faint">{type.description}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Style ─────────────────────────────────────────────────────────────────────

const bar = "h-1.5 rounded-full bg-muted-foreground/35";
// A small drawing of each style, in the site's own colours.
function StyleSketch({ id }) {
  if (id === "magazine") {
    return (
      <div className="grid gap-1.5">
        <span className="h-2.5 w-2/3 rounded-full bg-foreground/70" />
        {[1, 2, 3].map((n) => <span key={n} className="flex items-center gap-2 border-t border-line pt-1"><span className="font-figure text-base leading-none text-muted-foreground/60">0{n}</span><span className={`${bar} flex-1`} /></span>)}
      </div>
    );
  }
  if (id === "spine") {
    return (
      <div className="relative grid gap-2.5 pl-4">
        <span className="absolute bottom-1 left-1 top-1 w-0.5 rounded-full bg-primary/70" />
        {[0.8, 0.6, 0.7].map((w, i) => <span key={i} className="relative flex items-center"><span className="absolute -left-[0.9rem] size-2 rounded-full bg-primary/80" /><span className={bar} style={{ width: `${w * 100}%` }} /></span>)}
      </div>
    );
  }
  if (id === "wall") return <div className="grid grid-cols-3 gap-1">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="flex aspect-[4/5] items-end rounded-sm bg-surface-raised p-1"><span className="h-1 w-3/4 rounded-full bg-muted-foreground/40" /></span>)}</div>;
  if (id === "collage") {
    return (
      <div className="relative h-16">
        {[["left-1 top-1 -rotate-6", "w-12 h-14"], ["left-11 top-2 rotate-3", "w-10 h-12"], ["left-20 top-0 -rotate-2", "w-10 h-12"]].map(([pos, size], i) => <span key={i} className={`absolute ${pos} ${size} rounded-sm border border-line-strong bg-surface-raised p-1`}><span className="block h-2/3 rounded-[2px] bg-muted-foreground/25" /></span>)}
      </div>
    );
  }
  if (id === "deck") {
    return (
      <div className="grid justify-items-center gap-1.5">
        <span className="h-10 w-16 rounded-sm bg-surface-raised ring-1 ring-line-strong" />
        <span className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`size-2.5 rounded-[2px] ${i === 0 ? "bg-primary/80" : "bg-muted-foreground/30"}`} />)}</span>
      </div>
    );
  }
  if (id === "numbers") {
    return (
      <div className="grid gap-1.5">
        <span className="flex items-center gap-2"><span className="font-figure text-3xl leading-none text-primary/90">01</span><span className="grid flex-1 gap-1"><span className={bar} /><span className={`${bar} w-2/3`} /></span></span>
        <span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className={`h-2.5 w-4 rounded-full ${i === 0 ? "bg-primary/80" : "bg-muted-foreground/30"}`} />)}</span>
      </div>
    );
  }
  return (
    <div className="grid gap-1.5 rounded-sm border border-line-strong p-1.5">
      {[0.5, 0.7, 0.6].map((w, i) => <span key={i} className="flex items-center gap-2"><span className="h-1 w-5 rounded-full bg-muted-foreground/30" /><span className={bar} style={{ width: `${w * 100}%` }} /></span>)}
    </div>
  );
}

function StylePart({ pages, previewId }) {
  const { user, setProfile } = useStore();
  const p = user.profile;
  const s = { ...PAGE_STYLE_DEFAULTS, ...(p.pageStyle || {}) };
  const set = (key) => (value) => setProfile(`pageStyle.${key}`, value);
  const shown = pages.find((page) => page.id === previewId);
  const overrides = pages.filter((page) => page.style && page.style !== s.style);
  return (
    <>
      <Panel title="Page style" desc="One look for all your pages. A page can still pick its own in its settings." testid="page-style-panel">
        {pages.length > 1 && (
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground" data-testid="page-style-preview-pick">
            <span>Preview</span>
            <ChoiceChips value={shown?.id || ""} options={pages.map((page) => [page.id, page.title || "Untitled"])} onChange={setPreviewPage} />
          </div>
        )}
        {!pages.length && <p className="mb-4 text-sm text-muted-foreground">Add a page to see the style in the preview.</p>}
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4" role="radiogroup" aria-label="Page style">
          {PAGE_STYLES.map((style) => {
            const on = s.style === style.id;
            return (
              <button key={style.id} type="button" role="radio" aria-checked={on} onClick={() => set("style")(style.id)} data-testid={`page-style-${style.id}`}
                className={`flex min-w-0 flex-col gap-3 rounded-lg border p-3 text-left ${on ? "border-primary bg-primary/5" : "border-line bg-surface hover:border-line-strong hover:bg-surface-raised"}`}>
                <span className="block h-20 overflow-hidden rounded-md bg-surface-sunken p-2.5" aria-hidden="true"><StyleSketch id={style.id} /></span>
                <span>
                  <span className="flex items-center justify-between gap-2 text-sm text-foreground">{style.name}{on && <Check className="size-4 text-primary" aria-hidden="true" />}</span>
                  <span className="mt-0.5 block text-xs leading-4 text-faint">{style.description}</span>
                </span>
              </button>
            );
          })}
        </div>
        {overrides.length > 0 && <p className="mt-3 text-xs text-faint">{overrides.map((page) => page.title || "Untitled").join(", ")} {overrides.length === 1 ? "has" : "have"} a style of {overrides.length === 1 ? "its" : "their"} own.</p>}
      </Panel>

      <Panel title="Getting around" desc="How visitors move from your profile to your pages." testid="page-nav-panel">
        <div className="space-y-5">
          <div>
            <ChoiceChips testid="page-nav" value={s.nav} options={[["scroll", "Scroll down"], ["single", "One at a time"]]} onChange={set("nav")} />
            <p className="mt-3 text-xs text-faint">{s.nav === "scroll" ? "Your pages sit under your profile. Visitors scroll down to them; the dots show where they are and jump straight to a page." : "Each page replaces your profile on screen. Visitors switch with the dots, and your music keeps playing."}</p>
          </div>
          <div>
            <p className="label">Page dots</p>
            <div className="mt-2"><ChoiceChips testid="page-dots" value={s.dots} options={[["auto", "Automatic"], ["left", "Left"], ["right", "Right"], ["hidden", "Hidden"]]} onChange={set("dots")} /></div>
            <p className="mt-3 text-xs text-faint">{s.dots === "auto" ? "On the left, or on the right when your lyrics are on the left." : s.dots === "hidden" ? (s.nav === "single" ? "Without dots, visitors can only reach a page by its address." : "Visitors still reach your pages by scrolling.") : "On phones they sit along the same edge, out of the way."}</p>
          </div>
        </div>
      </Panel>

      <Panel title="Panel" desc="The box behind a page's content, in your card's colours." testid="page-panel-panel">
        <ChoiceChips testid="page-panel" value={s.panel} options={[["auto", "Automatic"], ["always", "Always"], ["never", "Never"]]} onChange={set("panel")} />
        <p className="mt-3 text-xs text-faint">{s.panel === "auto" ? "Text, lists and numbered styles get a box; Wall, Collage, Deck and the gallery sit straight on your background." : s.panel === "always" ? "Every page sits in a box." : "Nothing sits in a box: your background shows behind everything."}</p>
      </Panel>

      <Panel title="Headings" desc="The title at the top of each page." testid="page-headings-panel">
        <div className="space-y-5">
          <div className="rounded-lg border border-line px-4">
            <ToggleRow testid="page-headings-show" label="Show page titles" hint="Hidden titles are still read out by screen readers." checked={!s.hideHeadings} onChange={(value) => set("hideHeadings")(!value)} />
            <ToggleRow testid="page-headings-counter" label="Page counter" hint="“Page 2 of 4” above the title." checked={s.counter} onChange={set("counter")} />
            <ToggleRow testid="page-headings-numbers" label="Big numbers" hint="For the Magazine and Numbers styles." checked={s.bigNumbers} onChange={set("bigNumbers")} />
            <ToggleRow testid="page-headings-shadow" label="Shadow" hint="Helps titles stand out on busy backgrounds." checked={s.headingShadow} onChange={set("headingShadow")} />
          </div>
          <SliderRow testid="page-headings-size" label="Title size" value={s.headingSize} min={90} max={130} unit="%" onChange={set("headingSize")} />
          <div className="grid gap-2">
            <ColorRow testid="page-headings-color" label="Title colour" value={s.headingColor || p.card.textColor} onChange={set("headingColor")} />
            {s.headingColor && <button type="button" className="justify-self-start text-xs text-faint hover:text-foreground" onClick={() => set("headingColor")("")}>Use your text colour</button>}
          </div>
          <div>
            <p className="label">Title effect</p>
            <div className="mt-2"><ChoiceChips testid="page-headings-effect" value={s.headingEffect} options={HEADING_EFFECTS.map((fx) => [fx.id, fx.name])} onChange={set("headingEffect")} /></div>
          </div>
          <SliderRow testid="page-headings-glow" label="Glow" value={s.headingGlow} min={0} max={1} step={0.05} onChange={set("headingGlow")} />
          {s.headingGlow > 0 && (
            <div className="grid gap-2">
              <ColorRow testid="page-headings-glow-color" label="Glow colour" value={s.glowColor || p.card.accent} onChange={set("glowColor")} />
              {s.glowColor && <button type="button" className="justify-self-start text-xs text-faint hover:text-foreground" onClick={() => set("glowColor")("")}>Use your accent</button>}
            </div>
          )}
        </div>
      </Panel>
    </>
  );
}

// ── The tab ───────────────────────────────────────────────────────────────────

export default function PagesTab() {
  const { user, setProfile } = useStore();
  const [params, setParams] = useSearchParams();
  const p = user.profile;
  const pages = p.pages || [];
  const part = params.get("part") === "style" ? "style" : "pages";
  const setPart = (value) => setParams({ tab: "pages", ...(value === "style" ? { part: "style" } : {}) }, { replace: true });
  const choosePart = (value) => {
    // Style changes need a page in the preview to be seen.
    if (value === "style" && !pages.some((page) => page.id === previewId) && pages[0]) setPreviewPage(openId || pages[0].id);
    setPart(value);
  };
  const previewId = usePreviewPage();
  const [openId, setOpenId] = useState(() => (pages.some((page) => page.id === previewId) ? previewId : pages[0]?.id || ""));
  const [choosing, setChoosing] = useState(false);
  const [freshId, setFreshId] = useState("");
  const globalStyle = p.pageStyle?.style || "classic";

  // The preview follows the page being edited, and goes back to the profile
  // when you leave this tab. A page is shown straight away if there is one.
  const [arrival] = useState(openId);
  useEffect(() => {
    setPreviewPage(arrival);
    return () => setPreviewPage("");
  }, [arrival]);
  // Picking a page in the preview (its dots, or scrolling to it) opens it here
  // too; scrolling back up to the profile leaves your page open.
  const [seenPreview, setSeenPreview] = useState(previewId);
  if (previewId !== seenPreview) {
    setSeenPreview(previewId);
    if (previewId && previewId !== openId && pages.some((page) => page.id === previewId)) setOpenId(previewId);
  }
  const openPage = (id) => {
    setFreshId("");
    setOpenId(id);
    if (id) setPreviewPage(id);
  };
  // Focus goes to the new page's first field, not back to the Add button.
  const justCreated = useRef(false);

  const save = (next) => setProfile("pages", next);
  const change = (id, patch) => save(pages.map((page) => (page.id === id ? { ...page, ...patch } : page)));
  const create = (type, preset = {}) => {
    if (pages.length >= MAX_PAGES) return toast.error(`You can have up to ${MAX_PAGES} extra pages.`);
    const draft = { ...blankPage(type), ...STARTERS[type](), ...preset };
    const page = { ...draft, slug: uniqueSlug(slugify(draft.title), pages) };
    save([...pages, page]);
    justCreated.current = choosing;
    setChoosing(false);
    setOpenId(page.id);
    setFreshId(page.id);
    setPreviewPage(page.id);
  };
  const remove = (page) => {
    save(pages.filter((item) => item.id !== page.id));
    if (openId === page.id) setOpenId("");
    if (previewId === page.id) setPreviewPage("");
    toast.success(`${page.title || "Page"} removed. Undo puts it back.`);
  };
  const openAdd = () => (pages.length >= MAX_PAGES ? toast.error(`You can have up to ${MAX_PAGES} extra pages.`) : setChoosing(true));
  const choices = <AddChoices onTemplate={(template) => create(template.type, template.page(p.displayName))} onBlank={(type) => create(type)} />;

  return (
    <div data-testid="pages-tab">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Tabs value={part} onValueChange={choosePart}>
          <TabsList aria-label="Pages" data-testid="pages-parts">
            <TabsTrigger value="pages" data-testid="pages-part-pages">Your pages <span className="tabular-nums text-faint">{pages.length}</span></TabsTrigger>
            <TabsTrigger value="style" data-testid="pages-part-style">Style</TabsTrigger>
          </TabsList>
        </Tabs>
        {part === "pages" && pages.length > 0 && (
          <div className="ml-auto flex items-center gap-3">
            <span className="text-xs tabular-nums text-faint">{pages.length} of {MAX_PAGES}</span>
            <button type="button" className={btnCls} onClick={openAdd} disabled={pages.length >= MAX_PAGES} data-testid="page-add-button"><Plus className="size-4" aria-hidden="true" />Add a page</button>
          </div>
        )}
      </div>

      {part === "style" ? <StylePart pages={pages} previewId={previewId} /> : pages.length ? (
        <Panel title="Your pages" desc="Each page has its own address behind your profile. Drag to change the order; open one to edit it, and the preview follows." testid="pages-list">
          <SortableList
            items={pages}
            getKey={(page) => page.id}
            getLabel={(page) => page.title || "Untitled page"}
            onReorder={save}
            label="Pages"
            className="grid gap-2"
            renderItem={(page) => {
              const Icon = ICONS[page.type] || FileStack;
              const open = openId === page.id;
              return (
                <div data-testid={`page-row-${page.type}`}>
                  <div className="flex items-center gap-3">
                    <Icon className="size-4 shrink-0 text-faint" aria-hidden="true" />
                    <button type="button" onClick={() => openPage(open ? "" : page.id)} aria-expanded={open} className="min-w-0 flex-1 text-left" data-testid={`page-open-${page.slug}`}>
                      <span className="block truncate text-sm text-foreground hover:text-primary">{page.title || "Untitled page"}</span>
                      <span className="block truncate text-xs text-faint">{TYPE_NAMES[page.type]}{page.style ? ` · ${effectLabel(PAGE_STYLES, page.style)}` : ""} · /{page.slug || "…"}</span>
                    </button>
                    <button type="button" onClick={() => remove(page)} aria-label={`Remove ${page.title || "page"}`} className="grid size-8 shrink-0 place-items-center rounded-md text-faint hover:bg-danger/10 hover:text-danger" data-testid="page-remove"><Trash2 className="size-4" aria-hidden="true" /></button>
                  </div>
                  {open && <PageEditor page={page} pages={pages} username={p.username || user.username} globalStyle={globalStyle} onChange={(patch) => change(page.id, patch)} fresh={freshId === page.id} />}
                </div>
              );
            }}
          />
        </Panel>
      ) : (
        <Panel title="Add your first page" desc="Pages sit behind your profile at their own address, with small dots so visitors can flick between them." testid="pages-empty">
          {choices}
        </Panel>
      )}

      <Dialog open={choosing} onOpenChange={setChoosing}>
        <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto" data-testid="page-add-dialog" onCloseAutoFocus={(event) => {
          if (!justCreated.current) return;
          // The dialog's focus trap undoes autofocus while it closes, so focus the new page here.
          event.preventDefault();
          justCreated.current = false;
          requestAnimationFrame(() => (document.querySelector("[data-testid=page-editor] [data-first-field]") || document.querySelector("[data-testid=page-editor] [data-testid=page-title]"))?.focus());
        }}>
          <DialogTitle>Add a page</DialogTitle>
          <DialogDescription>Templates come with their parts laid out; you fill in the rest.</DialogDescription>
          <div className="mt-4">{choices}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
