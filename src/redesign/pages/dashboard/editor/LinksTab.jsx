import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CalendarClock, Copy, Download, Eye, EyeOff, Heading, Link2, Pencil, Plus, Star, Trash2, Upload, X } from "lucide-react";
import { auth } from "../../../../shared/firebase.js";
import { useStore, fileToDataUrl } from "../../../lib/store";
import { PLATFORM_LIST, platformFor, platformName, platformColor, normalizeLink, profileLink, displayUrl } from "../../../lib/platforms";
import { isSection, isCopy, liveCount, newLinkId } from "../../../lib/links";
import { Panel, SliderRow, ColorRow, ToggleRow, ChoiceChips, Field, inputCls, btnCls, ghostCls, dangerCls } from "../../../components/Controls";
import PlatformIcon from "../../../components/PlatformIcon";
import { SortableList } from "../../../components/ui/sortable-list";
import { Tabs, TabsList, TabsTrigger } from "../../../components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../../components/ui/dialog";

// The preview draws a link with the real public renderer.
const LinkPreview = lazy(() => import("../../../components/ProfileCard").then((m) => ({ default: m.LinkPreview })));

const MAX_LINKS = 40;
const ICON_MAX_MB = 2;
// Platforms with a profile address, offered when someone types a bare username.
const USERNAME_PLATFORMS = ["instagram", "tiktok", "youtube", "x", "twitch", "spotify", "soundcloud", "github", "threads", "bluesky", "snapchat", "reddit", "steam", "kick", "telegram", "letterboxd", "pinterest", "cashapp", "paypal", "discord"];
const looksLikeUsername = (value) => /^@?[\w.\-]{1,60}$/.test(value.trim()) && !normalizeLink(value);

// datetime-local works in local time; the profile stores ISO (UTC).
const toLocalInput = (iso) => {
  const time = Date.parse(iso || "");
  if (!Number.isFinite(time)) return "";
  return new Date(time - new Date(time).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const fromLocalInput = (value) => (value ? new Date(value).toISOString() : "");
const when = (iso) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(Date.parse(iso));
const scheduleText = (link) => {
  if (link.startAt && link.endAt) return `${when(link.startAt)} to ${when(link.endAt)}`;
  if (link.startAt) return `From ${when(link.startAt)}`;
  if (link.endAt) return `Until ${when(link.endAt)}`;
  return "";
};

const blankLink = () => ({ id: newLinkId(), kind: "link", label: "", url: "", platform: "website", note: "", display: "auto", action: "open", copy: "", icon: "", highlight: false, pinned: false, span: "auto", startAt: "", endAt: "", hidden: false });

function LinkIconBox({ link, size = 40 }) {
  const color = platformColor(link.platform);
  return (
    <span className="grid shrink-0 place-items-center overflow-hidden rounded-md" style={{ width: size, height: size, background: `${color}1f`, color }}>
      {link.icon ? <img src={link.icon} alt="" className="h-full w-full object-cover" /> : <PlatformIcon platform={link.platform} color="currentColor" size={Math.round(size * 0.45)} />}
    </span>
  );
}

const Chip = ({ children }) => <span className="shrink-0 rounded-full border border-line px-1.5 py-px text-[11px] leading-4 text-muted-foreground">{children}</span>;

function QuickToggle({ on, onClick, label, Icon, OffIcon, testid }) {
  const Shown = !on && OffIcon ? OffIcon : Icon;
  return (
    <button type="button" onClick={onClick} aria-pressed={on} aria-label={label} title={label} data-testid={testid}
      className={`grid size-9 shrink-0 place-items-center rounded-md hover:bg-surface-raised ${on ? "text-primary" : "text-faint hover:text-foreground"}`}>
      <Shown className="size-4" aria-hidden="true" />
    </button>
  );
}

function LinkRow({ link, clicks, onEdit, onChange, onRemove }) {
  if (isSection(link)) {
    return (
      <div className="flex items-center gap-3" data-testid={`link-section-${link.id}`}>
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-raised text-faint"><Heading className="size-4" aria-hidden="true" /></span>
        <input value={link.label} onChange={(e) => onChange({ label: e.target.value })} maxLength={80} placeholder="Section title" aria-label="Section title"
          className="min-w-0 flex-1 rounded-md bg-transparent px-1 py-1.5 text-sm font-semibold text-foreground outline-hidden hover:bg-surface-raised focus:bg-surface-raised" />
        <QuickToggle on={!link.hidden} onClick={() => onChange({ hidden: !link.hidden })} label={link.hidden ? "Show this section" : "Hide this section"} Icon={Eye} OffIcon={EyeOff} />
        <button type="button" onClick={onRemove} aria-label="Remove section" title="Remove section" className="grid size-9 shrink-0 place-items-center rounded-md text-faint hover:bg-danger/10 hover:text-danger"><Trash2 className="size-4" aria-hidden="true" /></button>
      </div>
    );
  }
  const scheduled = Boolean(link.startAt || link.endAt);
  return (
    <div className={`flex items-center gap-3 ${link.hidden ? "opacity-55" : ""}`} data-testid={`link-row-${link.id}`}>
      <LinkIconBox link={link} />
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 rounded-md px-1 py-0.5 text-left hover:bg-surface-raised" data-testid={`link-edit-${link.id}`}>
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">{link.label || platformName(link.platform)}</span>
          {link.display === "icon" && <Chip>Icon</Chip>}
          {link.display === "row" && <Chip>Button</Chip>}
          {isCopy(link) && <Chip>Copies</Chip>}
          {link.pinned && <Chip>Pinned</Chip>}
          {scheduled && <Chip>Scheduled</Chip>}
          {link.hidden && <Chip>Hidden</Chip>}
        </span>
        <span className="block truncate text-xs text-faint">
          {isCopy(link) ? `Copies “${link.copy}”` : displayUrl(link.url)}{link.note ? ` · ${link.note}` : ""}{scheduled ? ` · ${scheduleText(link)}` : ""}
        </span>
      </button>
      {clicks !== null && <span className="hidden w-8 shrink-0 text-right text-xs tabular-nums text-faint sm:block" title="Clicks in your latest visits">{clicks}</span>}
      <QuickToggle on={link.highlight} onClick={() => onChange({ highlight: !link.highlight })} label={link.highlight ? "Remove highlight" : "Highlight this link"} Icon={Star} testid={`link-highlight-${link.id}`} />
      <QuickToggle on={!link.hidden} onClick={() => onChange({ hidden: !link.hidden })} label={link.hidden ? "Show on your page" : "Hide from your page"} Icon={Eye} OffIcon={EyeOff} testid={`link-hide-${link.id}`} />
      <button type="button" onClick={onEdit} aria-label="Edit link" title="Edit" className="grid size-9 shrink-0 place-items-center rounded-md text-faint hover:bg-surface-raised hover:text-foreground"><Pencil className="size-4" aria-hidden="true" /></button>
    </div>
  );
}

// Add or edit one link, with a live preview drawn by the real renderer.
function LinkDialog({ open, initial, links, profile, onSave, onDelete, onClose }) {
  const editing = Boolean(initial);
  const [draft, setDraft] = useState(blankLink);
  const [address, setAddress] = useState("");
  const [iconPicked, setIconPicked] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    const start = initial ? { ...blankLink(), ...initial } : blankLink();
    setDraft(start);
    setAddress(initial ? (isCopy(initial) ? initial.copy : initial.url) : "");
    setIconPicked(Boolean(initial));
  }, [open, initial]);

  const copyMode = draft.action === "copy";
  const url = copyMode ? "" : normalizeLink(address);
  const detected = url ? platformFor(url) : "";
  const platform = iconPicked ? draft.platform : detected || draft.platform;
  const usernameHint = !copyMode && address.trim() && looksLikeUsername(address);
  const duplicate = !copyMode && url && links.some((l) => !isSection(l) && l.url === url && l.id !== draft.id);
  const ready = copyMode ? Boolean(address.trim()) : Boolean(url);
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const final = {
    ...draft,
    url: copyMode ? "" : url,
    copy: copyMode ? address.trim().slice(0, 200) : "",
    platform,
    label: draft.label.trim() || (platform !== "website" ? platformName(platform) : copyMode ? "Copy" : displayUrl(url).split("/")[0]),
    note: draft.note.trim(),
  };

  const applyUsername = (id) => {
    const made = profileLink(id, address);
    if (!made) return toast.error("That doesn't look like a username.");
    setAddress(made);
  };
  const pickIcon = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Use a PNG, JPG, GIF or WebP picture.");
    if (file.size > ICON_MAX_MB * 1024 * 1024) return toast.error(`Use a picture under ${ICON_MAX_MB} MB.`);
    setUploading(true);
    try { set({ icon: await fileToDataUrl(file, ICON_MAX_MB, "image") }); } catch (error) { toast.error(error?.message || "That picture couldn't be uploaded."); } finally { setUploading(false); }
  };
  const save = (event) => {
    event.preventDefault();
    if (!ready) return toast.error(copyMode ? "Type the text people should copy." : "Paste a full link, like instagram.com/you.");
    if (duplicate) return toast.error("That link is already on your page.");
    onSave(final);
  };

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-lg gap-0 overflow-y-auto p-0 sm:p-0" data-testid="link-dialog">
        <form onSubmit={save}>
          <div className="border-b border-line p-5">
            <DialogTitle className="text-lg font-semibold">{editing ? "Edit link" : "Add a link"}</DialogTitle>
            <DialogDescription className="mt-1 text-sm text-muted-foreground">It shows on your page after you press Save.</DialogDescription>
          </div>
          <div className="space-y-5 p-5">
            <div className="rounded-lg border border-line bg-surface-sunken p-3">
              <Suspense fallback={<div className="h-14" />}>
                <LinkPreview p={profile} link={{ ...final, id: "preview", url: final.url || "https://user.pet", hidden: false, startAt: "", endAt: "", pinned: false }} />
              </Suspense>
            </div>

            <div>
              <p className="label">When tapped</p>
              <div className="mt-2"><ChoiceChips testid="link-action" value={draft.action} options={[["open", "Open the link"], ["copy", "Copy text"]]} onChange={(value) => { set({ action: value }); setAddress(""); }} /></div>
            </div>

            <Field label={copyMode ? "Text to copy" : "Link"} hint={copyMode ? "Your Discord username, an email address, a code: anything people should be able to copy." : duplicate ? "That link is already on your page." : url ? `Goes to ${displayUrl(url)}` : "Paste a link, or type a username and pick where it lives."}>
              <div className="relative">
                {copyMode ? <Copy className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden="true" /> : <Link2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden="true" />}
                <input autoFocus data-testid="link-url-input" className={`${inputCls} pl-10`} value={address} maxLength={copyMode ? 200 : 2048}
                  onChange={(e) => setAddress(e.target.value)} placeholder={copyMode ? "mika.makes" : "instagram.com/you or @you"}
                  inputMode={copyMode ? "text" : "url"} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
              </div>
            </Field>
            {usernameHint && (
              <div data-testid="link-username-help">
                <p className="text-xs text-muted-foreground">Where does <span className="text-foreground">{address.trim().replace(/^@?/, "@")}</span> live?</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {USERNAME_PLATFORMS.map((id) => (
                    <button key={id} type="button" onClick={() => applyUsername(id)} data-testid={`link-username-${id}`} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-2.5 text-xs text-muted-foreground hover:border-line-strong hover:text-foreground">
                      <PlatformIcon platform={id} color={platformColor(id)} size={13} />{platformName(id)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title"><input data-testid="link-label-input" className={inputCls} maxLength={80} value={draft.label} onChange={(e) => set({ label: e.target.value })} placeholder={platform !== "website" ? platformName(platform) : "My website"} /></Field>
              <Field label="Small line under it (optional)"><input data-testid="link-note-input" className={inputCls} maxLength={60} value={draft.note} onChange={(e) => set({ note: e.target.value })} placeholder="New video every Friday" /></Field>
            </div>

            <div>
              <p className="label">Show as</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[["auto", "Automatic", "Socials as icons, other links as buttons"], ["icon", "An icon", "In the row of big icons"], ["row", "A button", "With its title, full width"]].map(([id, name, hint]) => (
                  <button key={id} type="button" aria-pressed={draft.display === id} onClick={() => set({ display: id })} data-testid={`link-display-${id}`}
                    className={`rounded-lg border p-3 text-left ${draft.display === id ? "border-primary bg-primary/5" : "border-line hover:border-line-strong"}`}>
                    <span className="block text-sm text-foreground">{name}</span>
                    <span className="block text-xs text-faint">{hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="label">Icon</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <LinkIconBox link={{ ...final, icon: draft.icon }} />
                <select aria-label="Icon" data-testid="link-platform" className={`${inputCls} w-auto min-w-0 flex-1`} value={draft.icon ? "custom" : platform}
                  onChange={(e) => { if (e.target.value === "custom") return; set({ platform: e.target.value, icon: "" }); setIconPicked(true); }}>
                  {draft.icon && <option value="custom">Your picture</option>}
                  {PLATFORM_LIST.map((p) => <option key={p.id} value={p.id}>{p.name}{p.id === detected && !iconPicked ? " (detected)" : ""}</option>)}
                </select>
                <button type="button" className={ghostCls} onClick={() => fileRef.current?.click()} disabled={uploading}><Upload className="size-4" aria-hidden="true" />{uploading ? "Uploading…" : "Upload"}</button>
                {draft.icon && <button type="button" className={ghostCls} onClick={() => set({ icon: "" })}><X className="size-4" aria-hidden="true" />Remove</button>}
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={pickIcon} />
              </div>
              <p className="mt-2 text-xs text-faint">Detected from the link. Pick another, or upload a square picture up to {ICON_MAX_MB} MB.</p>
            </div>

            <div className="rounded-lg border border-line">
              <div className="px-4"><ToggleRow testid="link-highlight-toggle" label="Highlight it" hint="Stands out in your page's accent colour." checked={draft.highlight} onChange={(v) => set({ highlight: v })} /></div>
              <div className="border-t border-line px-4"><ToggleRow label="Pin to the top" hint="Stays first, above everything else." checked={draft.pinned} onChange={(v) => set({ pinned: v })} /></div>
              {draft.display !== "icon" && <div className="border-t border-line px-4"><ToggleRow label="Half width" hint="Two half-width links share a row." checked={draft.span === "half"} onChange={(v) => set({ span: v ? "half" : "auto" })} /></div>}
              <div className="border-t border-line p-4">
                <p className="flex items-center gap-2 text-sm text-foreground"><CalendarClock className="size-4 text-faint" aria-hidden="true" />Only show it between</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-xs text-muted-foreground">From<input type="datetime-local" className={inputCls} value={toLocalInput(draft.startAt)} onChange={(e) => set({ startAt: fromLocalInput(e.target.value) })} /></label>
                  <label className="grid gap-1 text-xs text-muted-foreground">Until<input type="datetime-local" className={inputCls} value={toLocalInput(draft.endAt)} onChange={(e) => set({ endAt: fromLocalInput(e.target.value) })} /></label>
                </div>
                {(draft.startAt || draft.endAt) && <button type="button" className="mt-2 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground" onClick={() => set({ startAt: "", endAt: "" })}>Clear the dates</button>}
              </div>
            </div>
          </div>
          <div className="sticky bottom-0 flex items-center gap-2 border-t border-line bg-surface p-4">
            {editing && <button type="button" className={dangerCls} onClick={() => onDelete(draft.id)} data-testid="link-delete"><Trash2 className="size-4" aria-hidden="true" />Delete</button>}
            <button type="button" className={`${ghostCls} ml-auto`} onClick={onClose}>Cancel</button>
            <button type="submit" className={btnCls} disabled={!ready || Boolean(duplicate)} data-testid="link-save">{editing ? "Save link" : "Add link"}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Bring links over from Linktree, or paste a list of addresses.
function ImportDialog({ open, links, onAdd, onClose }) {
  const [mode, setMode] = useState("linktree");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const room = MAX_LINKS - links.length;
  const have = useMemo(() => new Set(links.map((l) => l.url)), [links]);
  const add = (found) => {
    const fresh = found.filter((l) => l.url && !have.has(l.url)).filter((l, i, all) => all.findIndex((x) => x.url === l.url) === i).slice(0, Math.max(0, room));
    if (!fresh.length) return toast.success("Nothing new to add: those links are already on your page.");
    onAdd(fresh.map((l) => ({ ...blankLink(), url: l.url, platform: platformFor(l.url), label: l.label || platformName(platformFor(l.url)) })));
    toast.success(`Added ${fresh.length} ${fresh.length === 1 ? "link" : "links"}. Press Save to publish.`);
    setValue("");
    onClose();
  };
  const run = async (event) => {
    event.preventDefault();
    if (mode === "paste") {
      const found = value.split(/[\s,]+/).map(normalizeLink).filter(Boolean).map((url) => ({ url }));
      if (!found.length) return toast.error("Paste full links, one per line.");
      return add(found);
    }
    const token = await auth?.currentUser?.getIdToken?.().catch(() => "");
    if (!token) return toast.error("Sign in with your user.pet account to import from Linktree.");
    setBusy(true);
    try {
      const response = await fetch("/api/import-links", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ url: value }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Those links couldn't be imported.");
      add(data.links || []);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="w-[calc(100vw-1.5rem)] max-w-md" data-testid="import-dialog">
        <DialogTitle className="text-lg font-semibold">Bring your links</DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">They're added to the end of your list. Nothing is published until you press Save.</DialogDescription>
        <form onSubmit={run} className="mt-2 space-y-4">
          <ChoiceChips testid="import-mode" value={mode} options={[["linktree", "From Linktree"], ["paste", "Paste a list"]]} onChange={(v) => { setMode(v); setValue(""); }} />
          {mode === "linktree" ? (
            <Field label="Your Linktree address"><input data-testid="links-import-url" className={inputCls} value={value} onChange={(e) => setValue(e.target.value)} placeholder="linktr.ee/yourname" autoCapitalize="none" spellCheck={false} /></Field>
          ) : (
            <Field label="Links, one per line" hint={`Up to ${Math.max(0, room)} more fit on your page.`}><textarea data-testid="links-paste" className={`${inputCls} min-h-32`} value={value} onChange={(e) => setValue(e.target.value)} placeholder={"instagram.com/you\nyoutube.com/@you\nyoursite.com"} spellCheck={false} /></Field>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" className={ghostCls} onClick={onClose}>Cancel</button>
            <button type="submit" className={btnCls} disabled={busy || !value.trim() || room <= 0} data-testid="links-import-button">{busy ? "Importing…" : "Add links"}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LookPart() {
  const { user, setProfile } = useStore();
  const ls = user.profile.linkStyle;
  const setL = (k) => (v) => setProfile(`linkStyle.${k}`, v);
  return (
    <>
      <Panel title="Buttons" desc="How your links look on your page." testid="link-style">
        <div className="space-y-5">
          <div>
            <p className="label">Look</p>
            <div className="mt-2"><ChoiceChips testid="link-look" value={ls.look || "classic"} options={[["classic", "Classic"], ["tile", "Outlined, lifts on hover"], ["soft", "Soft, filled with your accent"]]} onChange={setL("look")} /></div>
          </div>
          <div>
            <p className="label">How links show</p>
            <div className="mt-2"><ChoiceChips as="chips" testid="link-style-mode" value={ls.mode || "smart"} options={[["smart", "Smart"], ["icons", "Icons only"], ["buttons", "Buttons only"]]} onChange={setL("mode")} /></div>
            <p className="mt-2 text-xs text-faint">{(ls.mode || "smart") === "smart" ? "Socials show as big icons, other links as buttons. Each link can choose for itself." : ls.mode === "icons" ? "Every link is an icon; hover shows its name." : "Every link is a button with its title, like a classic link page."}</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <SliderRow testid="link-radius" label="Rounding" value={ls.radius} min={0} max={24} unit="px" onChange={setL("radius")} />
            <SliderRow testid="link-icon-size" label="Icon size" value={ls.size} min={12} max={32} unit="px" onChange={setL("size")} />
          </div>
        </div>
      </Panel>
      <Panel title="Icons" desc="The colour of platform icons, and the glow around them." testid="link-icons">
        <div className="space-y-5">
          <ChoiceChips testid="link-style-iconColor" value={ls.iconColor} options={[["brand", "Brand colours"], ["accent", "Your accent"], ["white", "White"]]} onChange={setL("iconColor")} />
          <SliderRow testid="link-glow" label="Glow" value={ls.glow} min={0} max={1.5} step={0.05} onChange={setL("glow")} />
          <div className="grid items-end gap-3 md:grid-cols-2">
            <ColorRow testid="link-glow-color" label="Glow colour" value={ls.glowColor || "#6cc4ff"} onChange={setL("glowColor")} />
            <button type="button" data-testid="link-glow-brand" onClick={() => setL("glowColor")("")} aria-pressed={!ls.glowColor} className={`h-10 rounded-md border px-3 text-sm ${!ls.glowColor ? "border-primary bg-primary/5 text-foreground" : "border-line text-muted-foreground hover:border-line-strong"}`}>Glow in each brand's colour</button>
          </div>
        </div>
      </Panel>
    </>
  );
}

export default function LinksTab() {
  const { user, setProfile, profileAnalytics, refreshProfileAnalytics } = useStore();
  const p = user.profile;
  const links = p.links;
  const [part, setPart] = useState("links");
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  useEffect(() => { refreshProfileAnalytics?.().catch(() => {}); }, [refreshProfileAnalytics]);
  const save = (next) => setProfile("links", next);
  const full = links.length >= MAX_LINKS;
  const real = links.filter((l) => !isSection(l)).length;
  const live = liveCount(links);
  const clicksFor = (id) => (profileAnalytics ? profileAnalytics.byLink?.[id] || 0 : null);

  const upsert = (link) => {
    const exists = links.some((l) => l.id === link.id);
    save(exists ? links.map((l) => (l.id === link.id ? link : l)) : [...links, link]);
    toast.success(exists ? "Link updated" : "Link added");
    setEditing(null);
    setAdding(false);
  };
  const remove = (id) => {
    save(links.filter((l) => l.id !== id));
    setEditing(null);
    toast.success("Link removed. Undo puts it back.");
  };
  const addSection = () => {
    if (full) return toast.error(`Your page holds up to ${MAX_LINKS} links and sections.`);
    save([...links, { ...blankLink(), kind: "section", label: "New section" }]);
  };
  const openAdd = () => (full ? toast.error(`Your page holds up to ${MAX_LINKS} links and sections.`) : setAdding(true));

  return (
    <div data-testid="links-tab">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Tabs value={part} onValueChange={setPart}>
          <TabsList aria-label="Links" data-testid="links-parts">
            <TabsTrigger value="links">Your links <span className="tabular-nums text-faint">{real}</span></TabsTrigger>
            <TabsTrigger value="look">Look</TabsTrigger>
          </TabsList>
        </Tabs>
        <span className="inline-flex h-8 items-center gap-2 rounded-full border border-line px-3 text-xs text-muted-foreground" data-testid="links-live-count">
          <span className={`size-1.5 rounded-full ${live ? "bg-success" : "bg-faint"}`} aria-hidden="true" />{live} live
        </span>
        {part === "links" && (
          <div className="ml-auto flex flex-wrap gap-2">
            <button type="button" className={ghostCls} onClick={addSection} data-testid="links-add-section"><Heading className="size-4" aria-hidden="true" />Section</button>
            <button type="button" className={ghostCls} onClick={() => setImporting(true)} data-testid="links-import-open"><Download className="size-4" aria-hidden="true" />Import</button>
            <button type="button" className={btnCls} onClick={openAdd} data-testid="link-add-button"><Plus className="size-4" aria-hidden="true" />Add link</button>
          </div>
        )}
      </div>

      {part === "look" ? <LookPart /> : (
        <Panel title="Your links" desc={links.length ? "Drag to reorder. Star to highlight, the eye to hide without deleting, or open one to change it." : undefined} testid="links-panel">
          {links.length ? (
            <>
              {profileAnalytics && <p className="-mt-2 mb-3 hidden justify-end text-xs text-faint sm:flex">Recent clicks</p>}
              <SortableList
                items={links}
                getKey={(l) => l.id}
                getLabel={(l) => l.label || platformName(l.platform)}
                onReorder={save}
                label="Links"
                className="grid gap-2"
                renderItem={(l) => (
                  <LinkRow
                    link={l}
                    clicks={clicksFor(l.id)}
                    onEdit={() => setEditing(l)}
                    onChange={(patch) => save(links.map((x) => (x.id === l.id ? { ...x, ...patch } : x)))}
                    onRemove={() => remove(l.id)}
                  />
                )}
              />
            </>
          ) : (
            <div className="grid place-items-center rounded-lg border border-dashed border-line-strong px-6 py-12 text-center" data-testid="links-empty">
              <span className="grid size-12 place-items-center rounded-full bg-surface-raised text-muted-foreground"><Link2 className="size-5" aria-hidden="true" /></span>
              <p className="mt-4 text-base text-foreground">No links yet</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">Add the places people should find you. Paste a link or just a username.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button type="button" className={btnCls} onClick={openAdd}><Plus className="size-4" aria-hidden="true" />Add your first link</button>
                <button type="button" className={ghostCls} onClick={() => setImporting(true)}><Download className="size-4" aria-hidden="true" />Import from Linktree</button>
              </div>
            </div>
          )}
        </Panel>
      )}

      <LinkDialog
        open={adding || Boolean(editing)}
        initial={editing}
        links={links}
        profile={p}
        onSave={upsert}
        onDelete={remove}
        onClose={() => { setEditing(null); setAdding(false); }}
      />
      <ImportDialog open={importing} links={links} onAdd={(fresh) => save([...links, ...fresh])} onClose={() => setImporting(false)} />
    </div>
  );
}
