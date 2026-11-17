import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Ban, Check, ImagePlus, Loader2, Lock, Plus, RotateCcw, Upload, X } from "lucide-react";
import { useStore, fileToDataUrl } from "../../../lib/store";
import { SHARE_DEFAULTS } from "../../../lib/profileModel";
import { playTabTitle, tabTitleFrames } from "../../../lib/tabTitle";
import { profileFromHost } from "../../../../shared/profileHost.js";
import { Panel, Field, SliderRow, ColorRow, ToggleRow, ChoiceChips, inputCls, ghostCls } from "../../../components/Controls";

// What people see of your page outside it: the browser tab, search results,
// and the card when your link is shared. Everything here is free.

const MAX_TITLES = 5;
const still = (media) => (media?.src && media.type !== "video" ? media.src : "");

function UploadButton({ value, onChange, label, kind, testid, wide = false }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("That file isn't a picture.");
    const limit = kind === "cursor" ? 5 : 10;
    if (file.size > limit * 1024 * 1024) return toast.error(`${file.name} is over ${limit} MB.`);
    setBusy(true);
    try {
      onChange(await fileToDataUrl(file, limit, kind));
    } catch (error) {
      toast.error(error?.message || "That picture could not be uploaded.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={() => input.current?.click()} disabled={busy} data-testid={testid} aria-label={value ? `Change ${label}` : `Add ${label}`}
        className={`relative grid shrink-0 place-items-center overflow-hidden rounded-md border border-dashed border-line-strong bg-surface-sunken text-faint hover:border-foreground/40 hover:text-foreground ${wide ? "h-16 w-[7.6rem]" : "size-12"}`}>
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : value ? <img src={value} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <ImagePlus className="size-4" aria-hidden="true" />}
      </button>
      <span className="text-xs text-faint">{value ? "Click to change it." : wide ? "1200 × 630 works best." : "A square picture works best; it shows tiny."}</span>
      <input ref={input} type="file" accept="image/*" className="hidden" tabIndex={-1} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}

// ── Browser tab ───────────────────────────────────────────────────────────────

function TabMock({ titles, effect, seconds, icon, fallback }) {
  const [text, setText] = useState(fallback);
  const key = JSON.stringify([titles, effect, seconds]);
  useEffect(() => {
    const [list, fx, wait] = JSON.parse(key);
    const frames = tabTitleFrames(list, fx, wait);
    if (!frames.length) {
      setText(fallback);
      return undefined;
    }
    return playTabTitle(frames, setText);
  }, [key, fallback]);
  return (
    <div className="flex items-end gap-1 overflow-hidden rounded-t-lg border border-b-0 border-line bg-surface-sunken px-2 pt-2" aria-hidden="true" data-testid="share-tab-mock">
      <div className="flex h-9 w-64 min-w-0 max-w-full items-center gap-2 rounded-t-md bg-surface-raised px-3">
        <img src={icon || "/favicon.svg"} alt="" className="size-4 shrink-0 rounded-sm object-cover" />
        <span className="min-w-0 flex-1 truncate text-xs text-foreground" data-testid="share-tab-title">{text || " "}</span>
        <X className="size-3 shrink-0 text-faint" />
      </div>
      <div className="mb-1 hidden h-7 w-32 shrink-0 rounded-md bg-surface/60 sm:block" />
    </div>
  );
}

function BrowserTab({ p, share, set, fallback }) {
  const titles = share.tabTitles || [];
  const avatar = still(p.media?.avatar);
  const icon = share.tabIcon === "custom" ? share.tabIconUrl : share.tabIcon === "avatar" ? avatar : "";
  const setTitle = (index, value) => set("tabTitles")(titles.map((title, i) => (i === index ? value : title)));
  return (
    <Panel title="Browser tab" desc="The little icon and the title in your visitors' tabs." testid="share-browser">
      <TabMock titles={titles} effect={share.tabEffect} seconds={share.tabSpeed} icon={icon} fallback={fallback} />
      <div className="space-y-5 rounded-b-lg border border-line p-4">
        <div>
          <p className="label">Icon</p>
          <div className="mt-2"><ChoiceChips testid="share-tab-icon" value={share.tabIcon} options={[["site", "user.pet"], ["avatar", "Your picture"], ["custom", "Your own"]]} onChange={set("tabIcon")} /></div>
          {share.tabIcon === "avatar" && !avatar && <p className="mt-2 text-xs text-muted-foreground">Add a profile picture first. Until then the user.pet icon shows.</p>}
          {share.tabIcon === "custom" && <div className="mt-3"><UploadButton value={share.tabIconUrl} onChange={set("tabIconUrl")} label="tab icon" kind="cursor" testid="share-tab-icon-upload" /></div>}
        </div>
        <div>
          <p className="label">Titles</p>
          <p className="mt-1 text-xs text-faint">{titles.length ? "They take turns in the tab." : `Your tab shows “${fallback}”.`}</p>
          <div className="mt-2 grid gap-2" data-testid="share-tab-titles">
            {titles.map((title, index) => (
              <div key={index} className="flex gap-2">
                <input className={inputCls} maxLength={60} value={title} onChange={(e) => setTitle(index, e.target.value)} placeholder={index === 0 ? fallback : "Another title"} aria-label={`Title ${index + 1}`} />
                <button type="button" aria-label={`Remove title ${index + 1}`} onClick={() => set("tabTitles")(titles.filter((_, i) => i !== index))} className="grid size-10 shrink-0 place-items-center rounded-md text-faint hover:bg-danger/10 hover:text-danger"><X className="size-4" aria-hidden="true" /></button>
              </div>
            ))}
            {titles.length < MAX_TITLES && <button type="button" className={`${ghostCls} justify-self-start`} onClick={() => set("tabTitles")([...titles, ""])} data-testid="share-tab-title-add"><Plus className="size-4" aria-hidden="true" />{titles.length ? "Add another" : "Add your own title"}</button>}
          </div>
        </div>
        {titles.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="label">Effect</p>
              <div className="mt-2"><ChoiceChips testid="share-tab-effect" value={share.tabEffect} options={[["none", "None"], ["typewriter", "Typewriter"], ["scroll", "Scrolling"]]} onChange={set("tabEffect")} /></div>
            </div>
            <SliderRow testid="share-tab-speed" label="Each title stays for" value={share.tabSpeed} min={1} max={10} unit=" s" onChange={set("tabSpeed")} />
          </div>
        )}
      </div>
    </Panel>
  );
}

// ── Search ────────────────────────────────────────────────────────────────────

function Search({ p, share, set, title }) {
  const description = share.searchDescription || p.bio || `${p.displayName || p.username}'s page on user.pet.`;
  return (
    <Panel title="Search engines" desc="Whether your page turns up in search results, and the words under its name." testid="share-search">
      <div className="space-y-5">
        <div className="rounded-lg border border-line px-4">
          <ToggleRow testid="share-searchable" label="Show my page in search results" hint={share.searchable ? undefined : "Search engines are asked to leave your page out. Pages already listed drop off after their next visit."} checked={share.searchable} onChange={set("searchable")} />
        </div>
        <Field label="Description in search results" hint={`${(share.searchDescription || "").length}/160 · Empty uses your bio.`}>
          <textarea data-testid="share-search-description" className={`${inputCls} min-h-20`} maxLength={160} value={share.searchDescription} onChange={(e) => set("searchDescription")(e.target.value)} placeholder={p.bio || "A sentence about you and what's on your page."} />
        </Field>
        <div className={`rounded-lg border border-line bg-surface-sunken p-4 ${share.searchable ? "" : "opacity-50"}`} data-testid="share-search-preview">
          <div className="flex items-center gap-2">
            <img src="/favicon.svg" alt="" className="size-5 rounded-full bg-surface-raised p-0.5" />
            <span className="min-w-0"><span className="block text-xs text-foreground">user.pet</span><span className="block truncate text-xs text-faint">https://user.pet › {p.username}</span></span>
          </div>
          <p className="mt-2 truncate text-base text-primary">{title}</p>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{description}</p>
          {!share.searchable && <p className="mt-2 text-xs text-faint">Hidden from search engines</p>}
        </div>
      </div>
    </Panel>
  );
}

// ── Link previews ────────────────────────────────────────────────────────────

function Picture({ src, blur, className = "" }) {
  if (!src) return null;
  return (
    <span className={`relative block overflow-hidden ${className}`}>
      <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" style={blur ? { filter: "blur(10px)", transform: "scale(1.1)" } : undefined} />
    </span>
  );
}

// The card in three apps, side by side (stacked on narrow screens).
function Previews({ title, caption, image, large, blur, color, address }) {
  const label = "mb-2 text-xs text-faint";
  return (
    <div className="grid gap-5" data-testid="share-previews">
      <div data-testid="share-preview-discord">
        <p className={label}>Discord</p>
        <div className="rounded-lg border border-line bg-surface-sunken p-3">
          <p className="text-sm text-primary underline underline-offset-2">https://{address}</p>
          <div className="mt-2 flex gap-3 rounded-md border border-line bg-surface p-3" style={{ borderLeft: `4px solid ${color}` }}>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-faint">user.pet</p>
              <p className="mt-1 text-sm font-semibold text-primary">{title}</p>
              {caption && <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{caption}</p>}
              {image && large && <Picture src={image} blur={blur} className="mt-3 aspect-[1.91/1] w-full rounded-md" />}
            </div>
            {image && !large && <Picture src={image} blur={blur} className="size-20 shrink-0 rounded-md" />}
          </div>
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div data-testid="share-preview-x">
          <p className={label}>X</p>
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            {large ? (
              <>
                {image ? <Picture src={image} blur={blur} className="aspect-[1.91/1] w-full" /> : <span className="grid aspect-[1.91/1] w-full place-items-center bg-surface-raised text-xs text-faint">user.pet</span>}
                <div className="p-3"><p className="text-xs text-faint">From user.pet</p><p className="truncate text-sm text-foreground">{title}</p></div>
              </>
            ) : (
              <div className="flex">
                {image ? <Picture src={image} blur={blur} className="size-24 shrink-0" /> : <span className="grid size-24 shrink-0 place-items-center bg-surface-raised text-xs text-faint">user.pet</span>}
                <div className="min-w-0 p-3"><p className="text-xs text-faint">user.pet</p><p className="line-clamp-2 text-sm text-foreground">{title}</p>{caption && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{caption}</p>}</div>
              </div>
            )}
          </div>
        </div>
        <div data-testid="share-preview-imessage">
          <p className={label}>iMessage</p>
          <div className="ml-auto max-w-[15rem] overflow-hidden rounded-[18px] border border-line bg-surface">
            {image && <Picture src={image} blur={blur} className={large ? "aspect-[1.91/1] w-full" : "aspect-square w-full"} />}
            <div className="bg-surface-raised px-3 py-2"><p className="line-clamp-2 text-sm font-semibold text-foreground">{title}</p><p className="text-xs text-faint">user.pet</p></div>
          </div>
        </div>
      </div>
      <p className="text-xs text-faint">Apps keep a copy of a link's preview for a while, so changes can take up to a day to show.</p>
    </div>
  );
}

function PictureChoice({ value, onChange, avatar, banner, custom }) {
  const choices = [
    ["avatar", "Profile picture", avatar ? <img src={avatar} alt="" className="size-9 rounded-full object-cover" /> : <span className="size-9 rounded-full bg-surface-raised" />],
    ["banner", "Banner", banner ? <img src={banner} alt="" className="h-9 w-16 rounded-sm object-cover" /> : <span className="h-9 w-16 rounded-sm bg-surface-raised" />],
    ["custom", "Your own", custom ? <img src={custom} alt="" className="h-9 w-16 rounded-sm object-cover" /> : <Upload className="size-5 text-faint" aria-hidden="true" />],
    ["none", "No picture", <Ban className="size-5 text-faint" aria-hidden="true" />],
  ];
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Preview picture" data-testid="share-image">
      {choices.map(([id, name, thumb]) => (
        <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => onChange(id)} data-testid={`share-image-${id}`}
          className={`flex min-w-0 flex-col items-center gap-2 rounded-lg border p-3 text-sm ${value === id ? "border-primary bg-primary/5 text-foreground" : "border-line text-muted-foreground hover:border-line-strong hover:text-foreground"}`}>
          <span className="grid h-10 place-items-center">{thumb}</span>
          <span className="flex items-center gap-1">{value === id && <Check className="size-3.5 text-primary" aria-hidden="true" />}{name}</span>
        </button>
      ))}
    </div>
  );
}

function LinkPreview({ p, share, set, title, address }) {
  const avatar = still(p.media?.avatar);
  const banner = still(p.media?.banner);
  const image = share.image === "none" ? "" : share.image === "banner" ? banner : share.image === "custom" ? share.imageUrl : avatar;
  const large = share.image === "banner" || share.image === "custom";
  const caption = share.caption === "none" ? "" : share.caption === "own" ? share.captionText : p.bio;
  const missing = share.image === "avatar" && !avatar ? "You have no profile picture yet, so the user.pet picture is used." : share.image === "banner" && !banner ? "You have no banner picture yet, so no picture shows." : share.image === "custom" && !share.imageUrl ? "Add your picture below." : "";
  return (
    <Panel title="Link previews" desc="The card that appears when someone shares your link in a chat or a post." testid="share-link">
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <div>
            <p className="label">Picture</p>
            <div className="mt-2"><PictureChoice value={share.image} onChange={set("image")} avatar={avatar} banner={banner} custom={share.imageUrl} /></div>
            {missing && <p className="mt-2 text-xs text-muted-foreground">{missing}</p>}
            {share.image === "custom" && <div className="mt-3"><UploadButton wide value={share.imageUrl} onChange={set("imageUrl")} label="preview picture" kind="image" testid="share-image-upload" /></div>}
          </div>
          {share.image !== "none" && (
            <div className="rounded-lg border border-line px-4">
              <ToggleRow testid="share-blur" label="Blur the picture" hint="Good for spoilers or a bit of mystery." checked={share.blur} onChange={set("blur")} />
            </div>
          )}
          <div className="grid gap-2">
            <ColorRow testid="share-color" label="Colour" value={share.color || p.card.accent} onChange={set("color")} />
            <p className="text-xs text-faint">{share.color ? <button type="button" className="hover:text-foreground" onClick={() => set("color")("")}>Use your accent colour</button> : "Discord shows it as a strip down the side. It starts as your accent colour."}</p>
          </div>
          <div>
            <p className="label">Text under the title</p>
            <div className="mt-2"><ChoiceChips testid="share-caption" value={share.caption} options={[["auto", "Your bio"], ["own", "Your own"], ["none", "Nothing"]]} onChange={set("caption")} /></div>
            {share.caption === "own" && (
              <Field label="Your text" hint={`${(share.captionText || "").length}/200`}>
                <textarea data-testid="share-caption-text" className={`${inputCls} mt-2 min-h-20`} maxLength={200} value={share.captionText} onChange={(e) => set("captionText")(e.target.value)} placeholder="Come say hi." />
              </Field>
            )}
            {share.caption === "auto" && !p.bio && <p className="mt-2 text-xs text-muted-foreground">You have no bio yet, so there's no text under the title.</p>}
          </div>
        </div>
        <Previews title={title} caption={caption} image={image} large={large} blur={share.blur} color={share.color || p.card.accent} address={address} />
      </div>
    </Panel>
  );
}

export default function ShareTab() {
  const { user, setProfile } = useStore();
  const p = user.profile;
  const share = { ...SHARE_DEFAULTS, ...(p.share || {}) };
  const set = (key) => (value) => setProfile(`share.${key}`, value);
  const username = p.username || user.username;
  const title = `${p.displayName || username} (@${username}) · user.pet`;
  const address = profileFromHost(`${username}.user.pet`) ? `${username}.user.pet` : `user.pet/${username}`;
  const locked = p.entry?.mode === "password";
  const changed = JSON.stringify(share) !== JSON.stringify({ ...SHARE_DEFAULTS, tabTitles: [] });
  return (
    <div data-testid="share-tab" className="contents">
      {locked && (
        <p className="flex items-start gap-2 rounded-lg border border-line bg-surface-raised px-4 py-3 text-sm text-muted-foreground" data-testid="share-locked">
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />Your page has a password, so shared links and search results show only your name until it's opened.
        </p>
      )}
      <BrowserTab p={p} share={share} set={set} fallback={title} />
      <Search p={p} share={share} set={set} title={title} />
      <LinkPreview p={p} share={share} set={set} title={title} address={address} />
      {changed && (
        <button type="button" className={`${ghostCls} justify-self-start`} onClick={() => setProfile("share", { ...SHARE_DEFAULTS, tabTitles: [] })} data-testid="share-reset">
          <RotateCcw className="size-4" aria-hidden="true" />Reset share settings
        </button>
      )}
    </div>
  );
}
