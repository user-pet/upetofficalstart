import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Upload, Trash2, SlidersHorizontal, RotateCcw, ArrowUpRight } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "../../../components/ui/popover";
import { useStore, fileToDataUrl } from "../../../lib/store";
import { Panel, SliderRow, Field, inputCls } from "../../../components/Controls";
import { MediaLayer } from "../../../components/ProfileBits";

const SLOTS = {
  avatar: { label: "Profile picture", short: "Picture", max: 20, video: true, hint: "PNG, JPG, GIF or a short video, up to 20 MB. Square works best." },
  banner: { label: "Banner", short: "Banner", max: 50, video: true, hint: "Wide image or video, up to 50 MB." },
  background: { label: "Page background", short: "Background", max: 100, video: true, hint: "Image or video behind your card, up to 100 MB. Kept at up to 4K." },
  cursor: { label: "Cursor", short: "Cursor", max: 5, video: false, hint: "Any picture up to 5 MB; it's sized to work in every browser. Size and click point are in Style › Effects › Cursor. Desktop only." },
};
const DEFAULTS = { zoom: 1, blur: 0, rotate: 0, size: 100, x: 50, y: 50 };
// Below these sizes a picture is stretched on screen and looks soft.
const SHARP = {
  avatar: { least: 300, side: "short", tip: "600 px square or bigger looks sharp." },
  banner: { least: 1000, side: "wide", tip: "Use one at least 1500 px wide." },
  background: { least: 1280, side: "wide", tip: "Use one at least 1920 px wide." },
};

// The real size of an uploaded picture, to say when it's too small to look sharp.
function useImageSize(src, enabled) {
  const [size, setSize] = useState(null);
  useEffect(() => {
    if (!enabled || !src) return undefined;
    let live = true;
    const img = new Image();
    img.onload = () => { if (live) setSize({ src, width: img.naturalWidth, height: img.naturalHeight }); };
    img.src = src;
    return () => { live = false; };
  }, [src, enabled]);
  return size && size.src === src ? size : null;
}

// One compact tile per picture: a drop zone, its status, and Adjust / Remove.
function MediaSlot({ slot, frame = "h-28" }) {
  const { user, setProfile, updateProfile } = useStore();
  const { label, short, max, video, hint } = SLOTS[slot];
  const m = user.profile.media[slot];
  const file = useRef(null);
  const set = (k) => (v) => setProfile(`media.${slot}.${k}`, v);
  const [over, setOver] = useState(false);
  const take = async (f) => {
    if (!f) return;
    if (!f.type.startsWith("image/") && !(video && f.type.startsWith("video/"))) return toast.error(`${label}: use ${video ? "an image or a video" : "an image"}.`);
    if (f.size > max * 1024 * 1024) return toast.error(`${label}: choose a file under ${max} MB.`);
    try {
      const src = await fileToDataUrl(f, max, slot);
      updateProfile({ [`media.${slot}.src`]: src, [`media.${slot}.type`]: f.type.startsWith("video/") ? "video" : "image" });
    } catch (error) {
      toast.error(error?.message || `${label} could not be uploaded.`);
    }
  };
  const onFile = (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    take(f);
  };
  const round = slot === "avatar";
  const sharp = SHARP[slot];
  const size = useImageSize(m.src, Boolean(sharp) && m.type !== "video");
  const small = sharp && size && (sharp.side === "short" ? Math.min(size.width, size.height) : size.width) < sharp.least;
  const status = m.src ? (m.type === "video" ? "Video" : "Image") : "Empty";
  return (
    <div data-testid={`media-box-${slot}`} className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-line bg-surface-sunken p-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="truncate text-sm font-medium text-foreground">{short}</p>
        <span className={`text-xs ${m.src ? "text-muted-foreground" : "text-faint"}`}>{status}</span>
      </div>
      <button
        type="button"
        data-testid={`media-upload-${slot}`}
        onClick={() => file.current.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files?.[0]); }}
        aria-label={`${m.src ? "Replace" : "Upload"} ${label.toLowerCase()}`}
        title={`Click or drop a file. ${hint}`}
        className={`group relative grid w-full place-items-center overflow-hidden rounded-md border border-dashed hover:border-foreground/40 ${over ? "border-primary bg-primary/10" : "border-line-strong bg-surface"} ${frame}`}
      >
        {m.src ? (
          round ? (
            <span className="relative block aspect-square h-[80%] overflow-hidden rounded-full">
              <MediaLayer media={m} className="absolute inset-0 h-full w-full" style={{ backgroundSize: `${m.zoom * 100}%` }} />
            </span>
          ) : (
            <MediaLayer media={m} className="absolute inset-0 h-full w-full" style={{ backgroundSize: "cover" }} />
          )
        ) : (
          <Upload className="size-5 text-faint group-hover:text-foreground" aria-hidden="true" />
        )}
      </button>
      <input ref={file} type="file" accept={video ? "image/*,video/mp4,video/webm,video/quicktime" : "image/*"} hidden onChange={onFile} />
      {small && <p className="text-xs text-warning" data-testid={`media-${slot}-small`}>{size.width} × {size.height} is small, so it looks soft. {sharp.tip}</p>}
      {m.src && m.blur > 0 && <p className="text-xs text-faint" data-testid={`media-${slot}-blurred`}>Blurred by {m.blur} px (in Adjust).</p>}
      <div className="flex gap-1.5">
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" data-testid={`media-settings-${slot}`} className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md border border-line-strong text-sm text-foreground hover:bg-surface-raised">
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Adjust
            </button>
          </PopoverTrigger>
          <PopoverContent collisionPadding={12} className="max-h-[75dvh] w-72 max-w-[calc(100vw-1.5rem)] space-y-5 overflow-y-auto" align="start">
            <p className="text-sm font-medium">{label}</p>
            <SliderRow testid={`media-${slot}-zoom`} label="Zoom" value={m.zoom} min={1} max={4} step={0.05} unit="x" onChange={set("zoom")} />
            <SliderRow testid={`media-${slot}-blur`} label="Blur" value={m.blur} min={0} max={30} unit="px" onChange={set("blur")} />
            <SliderRow testid={`media-${slot}-rotate`} label="Rotate" value={m.rotate} min={-180} max={180} unit="°" onChange={set("rotate")} />
            <SliderRow testid={`media-${slot}-size`} label="Size" value={m.size} min={50} max={200} unit="%" onChange={set("size")} />
            <SliderRow testid={`media-${slot}-x`} label="Horizontal position" value={m.x} min={0} max={100} unit="%" onChange={set("x")} />
            <SliderRow testid={`media-${slot}-y`} label="Vertical position" value={m.y} min={0} max={100} unit="%" onChange={set("y")} />
            <Field label="Or use an image link">
              <input data-testid={`media-${slot}-url`} className={inputCls} placeholder="https://…" defaultValue={m.src.startsWith("data:") ? "" : m.src} onBlur={(e) => e.target.value && set("src")(e.target.value)} />
            </Field>
            <button type="button" data-testid={`media-${slot}-reset`} onClick={() => updateProfile(Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [`media.${slot}.${k}`, v])))} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
              <RotateCcw className="size-4" aria-hidden="true" />
              Reset adjustments
            </button>
          </PopoverContent>
        </Popover>
        {m.src && (
          <button type="button" data-testid={`media-remove-${slot}`} onClick={() => updateProfile({ [`media.${slot}.src`]: "", [`media.${slot}.type`]: "" })} aria-label={`Remove ${label.toLowerCase()}`} title="Remove" className="grid size-8 shrink-0 place-items-center rounded-md text-faint hover:bg-danger/10 hover:text-danger">
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

// Banners only show on some layouts; elsewhere the tile says where to switch.
function BannerOff() {
  return (
    <div data-testid="media-box-banner-off" className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-line bg-surface-sunken p-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-foreground">Banner</p>
        <span className="text-xs text-faint">Off</span>
      </div>
      <div className="grid h-28 place-items-center rounded-md border border-dashed border-line bg-surface px-3 text-center text-xs leading-4 text-faint">
        Shows with the Cover, Poster and Wall layouts.
      </div>
      <Link to="/dashboard/editor?tab=card" className="inline-flex h-8 items-center justify-center rounded-md border border-line-strong text-sm text-foreground hover:bg-surface-raised">Pick a layout</Link>
    </div>
  );
}

export default function MediaTab() {
  const { storageError, user, setProfile } = useStore();
  const p = user.profile;
  // Duo and Pane show a banner across the top of the card; Portrait uses it when there is no picture.
  const bannerLayout = ["duo", "pane", "portrait"].includes(p.card.layout);
  return (
    <>
      <Panel title="Pictures" desc="Click or drop a file on a tile, then use Adjust for zoom, blur, rotation and position. The background can be a video; the cursor shows on desktop only." testid="media-pictures">
        {storageError && <p role="alert" className="mb-4 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{storageError}</p>}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MediaSlot slot="avatar" />
          {bannerLayout ? <MediaSlot slot="banner" /> : <BannerOff />}
          <MediaSlot slot="background" />
          <MediaSlot slot="cursor" />
        </div>
        <p className="mt-3 text-xs text-faint">Picture up to 20 MB, banner 50 MB, background 100 MB (kept at up to 4K), cursor 5 MB.</p>
      </Panel>

      <Panel title="Name and bio" desc="The first thing people read on your page." testid="identity-settings">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Display name">
            <input data-testid="card-display-name" className={inputCls} value={p.displayName} maxLength={40} placeholder={user.username} onChange={(e) => setProfile("displayName", e.target.value)} />
          </Field>
          <Field label="Your address" hint={<>Change it in <Link to="/dashboard/settings" className="text-muted-foreground underline underline-offset-2 hover:text-foreground">Settings</Link>.</>}>
            <span className="flex h-11 items-center justify-between rounded-md border border-line bg-surface-sunken px-3 text-sm tabular-nums text-muted-foreground">
              user.pet/{user.username}
              <a href={`/${user.username}`} target="_blank" rel="noreferrer" aria-label="Open your page" className="text-faint hover:text-foreground"><ArrowUpRight className="size-4" /></a>
            </span>
          </Field>
          <div className="md:col-span-2">
            <Field label={<span className="flex justify-between">Bio <span className="text-xs tabular-nums font-normal text-faint">{p.bio.length} / 500</span></span>}>
              <textarea data-testid="card-bio" rows={3} maxLength={500} className={inputCls} value={p.bio} placeholder="A few words about you" onChange={(e) => setProfile("bio", e.target.value)} />
            </Field>
          </div>
          <Field label="Location" hint="A city, a time zone, or somewhere that doesn't exist.">
            <input data-testid="card-location" className={inputCls} value={p.location} maxLength={80} onChange={(e) => setProfile("location", e.target.value)} />
          </Field>
          <Field label="Languages" hint="Shown under your location, e.g. English, Japanese.">
            <input data-testid="card-languages" className={inputCls} value={p.languages || ""} maxLength={60} onChange={(e) => setProfile("languages", e.target.value)} />
          </Field>
          <Field label="Alias" hint="A short nickname shown in some layouts.">
            <input data-testid="overview-alias" className={inputCls} value={p.alias} maxLength={40} onChange={(e) => setProfile("alias", e.target.value)} />
          </Field>
        </div>
      </Panel>

    </>
  );
}
