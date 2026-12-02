import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Trash2 } from "lucide-react";
import { fileToDataUrl } from "../../lib/store";
import { ghostCls } from "../../components/Controls";
import { Iphone } from "../../components/ui/iphone";
import { ProfileScene } from "../../components/ProfileCard";
import { DonateView, donateScene } from "../../components/DonateView";
import { auth } from "../../../shared/firebase.js";

// Bits shared by the donations dashboard and its setup steps.

// Our donations API, signed in as the owner.
export async function donateApi(action, body) {
  const token = await auth?.currentUser?.getIdToken?.();
  if (!token) throw new Error("Sign in again to do that.");
  const response = await fetch(`/api/donate?action=${action}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Something went wrong. Try again.");
  return result;
}

/*
 * PayPal connection, totals and supporters. With no account to ask (design
 * preview, local dev without Firebase) it reports "not set up" quietly.
 */
export function useDonateStatus() {
  const [state, setState] = useState({ loading: true, data: null, error: "" });
  const load = useCallback(async () => {
    if (!auth?.currentUser) {
      setState({ loading: false, data: null, error: "" });
      return;
    }
    try {
      setState({ loading: false, data: await donateApi("status"), error: "" });
    } catch (error) {
      setState({ loading: false, data: null, error: error.message });
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

// Sends the owner to PayPal to connect; PayPal sends them back to `back`.
export async function connectPaypal(back) {
  try {
    const { url } = await donateApi("connect", { back });
    window.location.assign(url);
  } catch (error) {
    toast.error(error.message);
  }
}

// What's been raised, in the page's currency, including what the owner
// added by hand.
export const raisedOf = (d, status) => Number(status?.totals?.[d.currency] || 0) + Number(d.goal.raised || 0);

// The main site, from donate.user.pet.
export function mainSite(path = "/") {
  if (typeof window === "undefined") return path;
  const { protocol, hostname, port } = window.location;
  return hostname.startsWith("donate.") ? `${protocol}//${hostname.slice(7)}${port ? `:${port}` : ""}${path}` : path;
}

export function ImagePick({ label, value, onChange, kind = "banner", testid, tall = false }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const take = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image.");
    if (file.size > 8 * 1024 * 1024) return toast.error("Choose an image under 8 MB.");
    setBusy(true);
    try {
      onChange(await fileToDataUrl(file, 8, kind));
    } catch (error) {
      toast.error(error?.message || "That picture couldn't be uploaded.");
    } finally {
      setBusy(false);
    }
  };
  const pick = () => input.current?.click();
  const file = <input ref={input} type="file" accept="image/*" className="hidden" onChange={(event) => { const f = event.target.files[0]; event.target.value = ""; take(f); }} />;
  if (tall) {
    return (
      <div data-testid={testid}>
        {file}
        {value ? (
          <div className="relative overflow-hidden rounded-lg border border-line">
            <img src={value} alt="" className="aspect-video w-full object-cover" />
            <div className="absolute bottom-3 right-3 flex gap-2">
              <button type="button" className={`${ghostCls} bg-background`} onClick={pick} disabled={busy}>{busy ? "Uploading…" : "Change"}</button>
              <button type="button" className={`${ghostCls} bg-background`} onClick={() => onChange("")} aria-label="Remove photo"><Trash2 className="size-4" aria-hidden="true" /></button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={pick} disabled={busy} className="grid aspect-video w-full place-items-center rounded-lg border border-dashed border-line-strong bg-surface text-muted-foreground hover:border-primary hover:text-foreground">
            <span className="grid justify-items-center gap-2 text-sm">
              <ImagePlus className="size-7" aria-hidden="true" />
              {busy ? "Uploading…" : "Add a photo"}
              <span className="text-xs text-faint">JPG, PNG or WebP, up to 8 MB</span>
            </span>
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 rounded-md border border-line bg-surface-raised p-2" data-testid={testid}>
      {file}
      <div className="grid h-14 w-24 shrink-0 place-items-center overflow-hidden rounded-sm bg-surface-sunken">
        {value ? <img src={value} alt="" className="size-full object-cover" /> : <ImagePlus className="size-5 text-faint" aria-hidden="true" />}
      </div>
      <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{label}</p>
      <button type="button" className={ghostCls} onClick={pick} disabled={busy}>{busy ? "Uploading…" : value ? "Change" : "Upload"}</button>
      {value && <button type="button" className="grid size-10 place-items-center rounded-md text-faint hover:text-danger" onClick={() => onChange("")} aria-label={`Remove ${label.toLowerCase()}`}><Trash2 className="size-4" aria-hidden="true" /></button>}
    </div>
  );
}

const inert = (event) => {
  if (event.target.closest("a")) event.preventDefault();
};

// The donation page in a phone, live. Totals come from `status`.
export function PhonePreview({ profile, status, className = "ws-phone-dock", start = "page" }) {
  const live = useMemo(() => ({ connected: false, raised: Number(status?.totals?.[profile.donate?.currency] || 0), count: status?.count || 0, supporters: (status?.supporters || []).map((s) => (s.hidden ? { ...s, amount: 0 } : s)) }),[status, profile.donate?.currency]);
  return (
    <aside className={className} data-testid="donate-preview" aria-label="Live preview">
      <p className="label mb-3 flex items-center gap-2 text-primary"><span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />Live preview</p>
      <Iphone style={{ height: "var(--phone-h, 40rem)", width: "auto" }}>
        <div className="editor-preview-frame relative isolate h-full w-full overflow-hidden" onClickCapture={inert}>
          <ProfileScene p={donateScene({ ...profile, audio: { ...profile.audio, autoplay: false } })} scrollable pageNav={false} className="h-full w-full">
            <div className="w-full pt-10"><DonateView p={profile} live={live} preview start={start} /></div>
          </ProfileScene>
        </div>
      </Iphone>
    </aside>
  );
}
