import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Upload, Trash2, SlidersHorizontal, RotateCcw, ArrowUpRight } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "../../../components/ui/popover";
import { useStore, fileToDataUrl } from "../../../lib/store";
import { Panel, SliderRow, Field, inputCls } from "../../../components/Controls";
import { MediaLayer } from "../../../components/ProfileBits";

const SLOTS = {
  avatar: { label: "Profile picture", max: 20, video: true, hint: "PNG, JPG, GIF or a short video, up to 20 MB. Square works best." },
  banner: { label: "Banner", max: 50, video: true, hint: "Wide image or video, up to 50 MB." },
  background: { label: "Page background", max: 100, video: true, hint: "Image or video behind your card, up to 100 MB. Kept at up to 4K." },
  cursor: { label: "Cursor", max: 5, video: false, hint: "A small PNG, up to 5 MB. Shown on desktop only." },
};
const DEFAULTS = { zoom: 1, blur: 0, rotate: 0, size: 100, x: 50, y: 50 };

function MediaSlot({ slot, frame = "aspect-video" }) {
  const { user, setProfile, updateProfile } = useStore();
  const { label, max, video, hint } = SLOTS[slot];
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
  return (
    <div data-testid={`media-box-${slot}`} className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
      <button
        type="button"
        data-testid={`media-upload-${slot}`}
        onClick={() => file.current.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files?.[0]); }}
        aria-label={`${m.src ? "Replace" : "Upload"} ${label.toLowerCase()}`}
        title="Click or drop a file here"
        className={`group relative grid shrink-0 place-items-center overflow-hidden border border-dashed bg-surface-sunken hover:border-foreground/40 ${over ? "border-primary bg-primary/10" : "border-line-strong"} ${round ? "size-24 rounded-full" : `${frame} w-full rounded-md sm:w-56`}`}
      >
        {m.src ? (
          <MediaLayer media={m} className="absolute inset-0 h-full w-full" style={{ backgroundSize: round ? `${m.zoom * 100}%` : "cover" }} />
        ) : (
          <Upload className="size-5 text-faint group-hover:text-foreground" aria-hidden="true" />
        )}
      </button>
      <input ref={file} type="file" accept={video ? "image/*,video/mp4,video/webm,video/quicktime" : "image/*"} hidden onChange={onFile} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-1 text-xs text-faint">{hint}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => file.current.click()} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line-strong px-3 text-sm text-foreground hover:bg-surface-raised">
            <Upload className="size-4" aria-hidden="true" />
            {m.src ? "Replace" : "Upload"}
          </button>
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" data-testid={`media-settings-${slot}`} className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm text-muted-foreground hover:bg-surface-raised hover:text-foreground">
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
            <button type="button" data-testid={`media-remove-${slot}`} onClick={() => updateProfile({ [`media.${slot}.src`]: "", [`media.${slot}.type`]: "" })} className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm text-muted-foreground hover:bg-danger/10 hover:text-danger">
              <Trash2 className="size-4" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MediaTab() {
  const { storageError, user, setProfile } = useStore();
  const p = user.profile;
  const bannerLayout = ["banner", "poster", "grid"].includes(p.card.layout);
  return (
    <>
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

      <Panel title="Pictures" desc="Click or drop a file, then adjust zoom, blur, rotation and position." testid="media-pictures">
        {storageError && <p role="alert" className="mb-4 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{storageError}</p>}
        <div className="space-y-6">
          <MediaSlot slot="avatar" />
          {bannerLayout ? (
            <MediaSlot slot="banner" frame="aspect-[3/1]" />
          ) : (
            <p className="rounded-md border border-line bg-surface-sunken p-3 text-sm text-muted-foreground">
              Banners show with the <strong className="font-medium text-foreground">Cover</strong>, <strong className="font-medium text-foreground">Poster</strong> and <strong className="font-medium text-foreground">Wall</strong> layouts. Pick one in <Link to="/dashboard/editor?tab=card" className="underline underline-offset-2 hover:text-foreground">Card › Layout</Link>.
            </p>
          )}
        </div>
      </Panel>

      <Panel title="Background" desc="An image or video behind everything. Effects can sit on top of it." testid="media-background">
        <MediaSlot slot="background" />
      </Panel>

      <Panel title="Cursor" desc="Swap the pointer for your own image when visitors use a mouse." testid="media-cursor">
        <MediaSlot slot="cursor" frame="aspect-square sm:!w-32" />
      </Panel>
    </>
  );
}
