import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowUpRight, Check, Copy, HeartHandshake, ImagePlus, Trash2 } from "lucide-react";
import { useStore, fileToDataUrl } from "../../lib/store";
import { copyText } from "../../lib/links";
import { PROFILE_FONTS } from "../../lib/profileFonts";
import { PageTitle, Panel, Field, ToggleRow, SliderRow, ColorRow, ChoiceChips, inputCls, btnCls, ghostCls } from "../../components/Controls";
import { Iphone } from "../../components/ui/iphone";
import { ProfileScene } from "../../components/ProfileCard";
import { DonateView, DonateButton, donateScene } from "../../components/DonateView";
import { PreviewFrame } from "./editor/EditorPreview";
import { DONATE_CURRENCIES, MAX_AMOUNT, cleanPaypalName, donateAddress, donationsOpen, paypalLink, sanitizeDonate } from "../../../shared/donate.js";
import { PROJECT_PAYPAL_URL } from "../../../shared/links.js";

// Donations: a page at donate.user.pet/name that sends gifts straight to the
// owner's PayPal, and a button on their profile that opens it. Edits are part
// of the same draft as the profile editor: the unsaved bar saves them.

const LAYOUTS = [["card", "Card"], ["banner", "Banner"], ["split", "Split"], ["minimal", "Minimal"]];
const ICONS = [["heart", "Heart"], ["coffee", "Coffee"], ["gift", "Gift"], ["sparkles", "Sparkles"], ["none", "No icon"]];

function ImagePick({ label, value, onChange, kind, testid }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const take = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error(`${label}: choose an image.`);
    if (file.size > 8 * 1024 * 1024) return toast.error(`${label}: choose an image under 8 MB.`);
    setBusy(true);
    try {
      onChange(await fileToDataUrl(file, 8, kind));
    } catch (error) {
      toast.error(error?.message || `${label} couldn't be uploaded.`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center gap-3 rounded-md border border-line bg-surface-raised p-2" data-testid={testid}>
      <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-sm bg-surface-sunken">
        {value ? <img src={value} alt="" className="size-full object-cover" /> : <ImagePlus className="size-5 text-faint" aria-hidden="true" />}
      </div>
      <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{label}</p>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(event) => { const file = event.target.files[0]; event.target.value = ""; take(file); }} />
      <button type="button" className={ghostCls} onClick={() => input.current?.click()} disabled={busy}>{busy ? "Uploading…" : value ? "Change" : "Upload"}</button>
      {value && <button type="button" className="grid size-10 place-items-center rounded-md text-faint hover:text-danger" onClick={() => onChange("")} aria-label={`Remove ${label.toLowerCase()}`}><Trash2 className="size-4" aria-hidden="true" /></button>}
    </div>
  );
}

function PaypalPanel({ d, set }) {
  const [text, setText] = useState(d.paypal);
  const [seen, setSeen] = useState(d.paypal);
  if (d.paypal !== seen) {
    setSeen(d.paypal);
    setText(d.paypal);
  }
  const bad = text.trim() && !cleanPaypalName(text);
  const type = (value) => {
    setText(value);
    const name = cleanPaypalName(value);
    if (name || !value.trim()) set("paypal", name);
  };
  return (
    <Panel title="PayPal" desc="Gifts go from your visitors straight to your PayPal. user.pet never touches the money and takes no cut." testid="donate-paypal">
      <div className="space-y-5">
        <Field label="Your PayPal.me name" hint={bad ? undefined : "The part after paypal.me/. You can paste the whole link."}>
          <div className="flex items-center rounded-md border border-line bg-surface-raised focus-within:border-primary">
            <span className="pl-3 text-sm text-faint">paypal.me/</span>
            <input data-testid="donate-paypal-name" className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-sm text-foreground outline-hidden" value={text} onChange={(event) => type(event.target.value)} placeholder="yourname" spellCheck={false} autoCapitalize="none" autoComplete="off" />
          </div>
        </Field>
        {bad && <p className="text-xs text-danger" role="alert">That isn't a PayPal.me name. It's letters and numbers only, up to 20.</p>}
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {d.paypal ? (
            <a className={ghostCls} href={paypalLink(d.paypal, 0, d.currency)} target="_blank" rel="noopener noreferrer" data-testid="donate-paypal-test">Check it opens your PayPal<ArrowUpRight className="size-4" aria-hidden="true" /></a>
          ) : (
            <a className="text-muted-foreground underline underline-offset-2 hover:text-foreground" href="https://www.paypal.com/paypalme/" target="_blank" rel="noopener noreferrer">No PayPal.me link yet? Make one on PayPal</a>
          )}
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">Currency</p>
          <ChoiceChips testid="donate-currency" label="Currency" as="chips" value={d.currency} onChange={(value) => set("currency", value)} options={Object.keys(DONATE_CURRENCIES).map((code) => [code, code])} />
        </div>
        <ToggleRow testid="donate-enabled" label="Take donations" hint={d.paypal ? "Your page and button go live when you save." : "Add your PayPal.me name first."} checked={d.enabled} onChange={(value) => set("enabled", value)} />
      </div>
    </Panel>
  );
}

function AddressPanel({ username, open }) {
  const [copied, setCopied] = useState(false);
  const address = donateAddress(username);
  const copy = async () => {
    if (await copyText(`https://${address}`)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-4" data-testid="donate-address">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-faint">{open ? "Your donation page" : "Your donation page (off)"}</p>
        <p className="truncate text-base text-foreground">{address}</p>
      </div>
      <button type="button" className={ghostCls} onClick={copy}>{copied ? <Check className="size-4 text-success" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}{copied ? "Copied" : "Copy"}</button>
      <a className={ghostCls} href={`/${username}/donate`} target="_blank" rel="noreferrer">Open<ArrowUpRight className="size-4" aria-hidden="true" /></a>
    </div>
  );
}

function AmountsPanel({ d, set }) {
  const amounts = [...d.amounts, "", "", "", ""].slice(0, 4);
  const change = (index, value) => {
    const next = [...amounts];
    next[index] = value === "" ? "" : Math.min(MAX_AMOUNT, Number(value));
    set("amounts", next.filter((n) => n !== "" && Number(n) >= 1));
  };
  return (
    <Panel title="Amounts" desc="Up to four quick picks. Visitors can still type their own." testid="donate-amounts">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {amounts.map((value, index) => (
          <label key={index} className="flex items-center gap-1 rounded-md border border-line bg-surface-raised px-3 focus-within:border-primary">
            <span className="text-sm text-faint">{DONATE_CURRENCIES[d.currency]}</span>
            <input type="number" min={1} max={MAX_AMOUNT} inputMode="decimal" className="h-10 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-hidden" value={value} placeholder="—" aria-label={`Amount ${index + 1}`} data-testid={`donate-amount-input-${index}`} onChange={(event) => change(index, event.target.value)} />
          </label>
        ))}
      </div>
      <div className="mt-3">
        <ToggleRow testid="donate-custom-toggle" label="Let people type any amount" checked={d.customAmount} onChange={(value) => set("customAmount", value)} />
      </div>
    </Panel>
  );
}

function PagePanel({ d, set }) {
  return (
    <Panel title="Your page" desc="What visitors read before they give." testid="donate-page-text">
      <div className="space-y-5">
        <Field label="Title"><input className={inputCls} value={d.title} maxLength={60} onChange={(event) => set("title", event.target.value)} placeholder="Support me" data-testid="donate-title" /></Field>
        <Field label="Your story" hint={`${d.story.length}/1000. Say what gifts go towards.`}>
          <textarea className={`${inputCls} min-h-32 resize-y`} value={d.story} maxLength={1000} onChange={(event) => set("story", event.target.value)} placeholder="I make music in my bedroom. Gifts pay for a new mic." data-testid="donate-story" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Button text"><input className={inputCls} value={d.payLabel} maxLength={32} onChange={(event) => set("payLabel", event.target.value)} data-testid="donate-pay-label" /></Field>
          <Field label="Thank-you message" hint="Shows after someone heads to PayPal."><input className={inputCls} value={d.thanks} maxLength={200} onChange={(event) => set("thanks", event.target.value)} data-testid="donate-thanks" /></Field>
        </div>
        <div>
          <ToggleRow label="Show my picture and name" checked={d.showAvatar} onChange={(value) => set("showAvatar", value)} testid="donate-show-avatar" />
          <ToggleRow label="Link back to my profile" checked={d.showProfileLink} onChange={(value) => set("showProfileLink", value)} testid="donate-show-profile" />
        </div>
      </div>
    </Panel>
  );
}

function GoalPanel({ d, set }) {
  const number = (value) => (value === "" ? 0 : Math.min(MAX_AMOUNT, Math.max(0, Number(value) || 0)));
  return (
    <Panel title="Goal" desc="A progress bar towards something you're saving for." testid="donate-goal-panel">
      <ToggleRow label="Show a goal" checked={d.goal.enabled} onChange={(value) => set("goal.enabled", value)} testid="donate-goal-toggle" />
      {d.goal.enabled && (
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          <Field label="What for"><input className={inputCls} value={d.goal.label} maxLength={60} onChange={(event) => set("goal.label", event.target.value)} placeholder="New microphone" /></Field>
          <Field label={`Goal (${DONATE_CURRENCIES[d.currency]})`}><input type="number" min={1} className={inputCls} value={d.goal.target} onChange={(event) => set("goal.target", number(event.target.value))} /></Field>
          <Field label={`Raised so far (${DONATE_CURRENCIES[d.currency]})`} hint="You update this. We can't see your PayPal."><input type="number" min={0} className={inputCls} value={d.goal.raised} onChange={(event) => set("goal.raised", number(event.target.value))} /></Field>
        </div>
      )}
    </Panel>
  );
}

function LookPanel({ d, set, accent }) {
  const look = d.look;
  return (
    <Panel title="Look" desc="Style the page your own way." testid="donate-look">
      <div className="space-y-6">
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">Layout</p>
          <ChoiceChips testid="donate-layout" label="Layout" as="chips" value={look.layout} onChange={(value) => set("look.layout", value)} options={LAYOUTS} />
        </div>
        {look.layout !== "minimal" && <ImagePick label="Cover picture" value={look.cover} onChange={(value) => set("look.cover", value)} kind="banner" testid="donate-cover" />}
        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">Background</p>
          <ChoiceChips testid="donate-background" label="Background" as="chips" value={look.background} onChange={(value) => set("look.background", value)} options={[["profile", "Same as my profile"], ["own", "Its own"]]} />
          {look.background === "own" && (
            <div className="grid gap-3">
              <ColorRow label="Background colour" value={look.bgColor} onChange={(value) => set("look.bgColor", value)} testid="donate-bg-color" />
              <ImagePick label="Background picture" value={look.bgImage} onChange={(value) => set("look.bgImage", value)} kind="background" testid="donate-bg-image" />
            </div>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <ColorRow label="Accent" value={look.accent || accent} onChange={(value) => set("look.accent", value)} testid="donate-accent" />
          <ColorRow label="Text" value={look.textColor} onChange={(value) => set("look.textColor", value)} testid="donate-text" />
          {look.layout !== "minimal" && <ColorRow label="Card" value={look.cardColor} onChange={(value) => set("look.cardColor", value)} testid="donate-card" />}
        </div>
        {look.accent && <button type="button" className="text-sm text-faint hover:text-foreground" onClick={() => set("look.accent", "")}>Use my profile's accent</button>}
        {look.layout !== "minimal" && <SliderRow label="Card opacity" value={Math.round(look.cardAlpha * 100)} onChange={(value) => set("look.cardAlpha", value / 100)} unit="%" testid="donate-card-alpha" />}
        <SliderRow label="Corners" value={look.radius} max={40} onChange={(value) => set("look.radius", value)} unit="px" testid="donate-radius" />
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">Font</p>
          <ChoiceChips testid="donate-font" label="Font" as="menu" value={look.font} onChange={(value) => set("look.font", value)} options={PROFILE_FONTS.map((font) => [font.id, font.id ? font.name : "Same as my profile"])} />
        </div>
      </div>
    </Panel>
  );
}

function ButtonPanel({ d, set, accent }) {
  const b = d.button;
  return (
    <Panel title="Button on your profile" desc="A button on user.pet/you that opens your donation page." testid="donate-button-panel">
      <ToggleRow label="Show the button" hint={d.enabled ? undefined : "It appears once you take donations."} checked={b.show} onChange={(value) => set("button.show", value)} testid="donate-button-show" />
      {b.show && (
        <div className="mt-4 space-y-6">
          <Field label="Label"><input className={inputCls} value={b.label} maxLength={32} onChange={(event) => set("button.label", event.target.value)} data-testid="donate-button-label" /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Where</p>
              <ChoiceChips testid="donate-button-placement" label="Where" as="chips" value={b.placement} onChange={(value) => set("button.placement", value)} options={[["card", "Under my links"], ["corner", "Top corner"]]} />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Icon</p>
              <ChoiceChips testid="donate-button-icon" label="Icon" as="menu" value={b.icon} onChange={(value) => set("button.icon", value)} options={ICONS} />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Style</p>
              <ChoiceChips testid="donate-button-style" label="Style" as="chips" value={b.style} onChange={(value) => set("button.style", value)} options={[["solid", "Solid"], ["soft", "Soft"], ["outline", "Outline"]]} />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Size</p>
              <ChoiceChips testid="donate-button-size" label="Size" as="chips" value={b.size} onChange={(value) => set("button.size", value)} options={[["sm", "Small"], ["md", "Medium"], ["lg", "Large"]]} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <ColorRow label="Colour" value={b.color || accent} onChange={(value) => set("button.color", value)} testid="donate-button-color" />
            <ColorRow label="Text" value={b.textColor || "#ffffff"} onChange={(value) => set("button.textColor", value)} testid="donate-button-text" />
          </div>
          {(b.color || b.textColor) && <button type="button" className="text-sm text-faint hover:text-foreground" onClick={() => { set("button.color", ""); set("button.textColor", ""); }}>Match my profile's colours</button>}
          <SliderRow label="Corners" value={b.radius} max={40} onChange={(value) => set("button.radius", value)} unit="px" testid="donate-button-radius" />
          {b.placement === "card" && <ToggleRow label="Full width" checked={b.fullWidth} onChange={(value) => set("button.fullWidth", value)} testid="donate-button-full" />}
        </div>
      )}
    </Panel>
  );
}

function SupportPanel() {
  return (
    <Panel title="Support user.pet" desc="We don't take a cut of your gifts, so user.pet runs on donations too. If you like it, chip in." testid="donate-support-project">
      <div className="flex flex-wrap items-center gap-3">
        {PROJECT_PAYPAL_URL ? (
          <a className={btnCls} href={PROJECT_PAYPAL_URL} target="_blank" rel="noopener noreferrer" data-testid="donate-support-link"><HeartHandshake className="size-4" aria-hidden="true" />Donate to user.pet</a>
        ) : (
          <>
            <button type="button" className={btnCls} disabled data-testid="donate-support-link"><HeartHandshake className="size-4" aria-hidden="true" />Donate to user.pet</button>
            <span className="text-sm text-faint">Our PayPal is coming soon.</span>
          </>
        )}
      </div>
    </Panel>
  );
}

const Segmented = ({ value, onChange, options }) => (
  <div className="inline-flex rounded-md border border-line p-0.5" role="group" aria-label="Preview">
    {options.map(([id, text]) => (
      <button key={id} type="button" onClick={() => onChange(id)} aria-pressed={value === id} data-testid={`donate-preview-${id}`} className={`inline-flex h-7 items-center rounded-sm px-2.5 text-xs ${value === id ? "bg-surface-raised text-foreground" : "text-faint hover:text-foreground"}`}>{text}</button>
    ))}
  </div>
);

const inert = (event) => {
  if (event.target.closest("a")) event.preventDefault();
};

// The donation page (or the profile with its button) in a phone, live.
function Preview({ profile }) {
  const [view, setView] = useState("donate");
  // The button shows in the preview even before donations are switched on.
  const shown = useMemo(() => ({ ...profile, audio: { ...profile.audio, autoplay: false }, donate: { ...profile.donate, enabled: true, paypal: profile.donate.paypal || "preview" } }), [profile]);
  return (
    <aside className="ws-phone-dock" data-testid="donate-preview" aria-label="Live preview">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="label flex items-center gap-2 text-primary"><span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />Live</p>
        <Segmented value={view} onChange={setView} options={[["donate", "Donate page"], ["profile", "Profile"]]} />
      </div>
      <Iphone style={{ height: "var(--phone-h, 40rem)", width: "auto" }}>
        {view === "donate" ? (
          <div className="editor-preview-frame relative isolate h-full w-full overflow-hidden" onClickCapture={inert}>
            <ProfileScene p={donateScene(profile)} scrollable pageNav={false} className="h-full w-full">
              <div className="w-full pt-6"><DonateView p={profile} preview /></div>
            </ProfileScene>
          </div>
        ) : (
          <div className="relative h-full w-full" onClickCapture={inert}>
            <PreviewFrame profile={{ ...shown, pages: [] }} view="profile" className="h-full w-full" />
            <div className="absolute right-3 top-[max(0.75rem,var(--preview-safe-top,0px))] z-20"><DonateButton p={shown} corner /></div>
          </div>
        )}
      </Iphone>
    </aside>
  );
}

export default function Donations() {
  const { user, setProfile } = useStore();
  const username = user.profile.username || user.username;
  const d = sanitizeDonate(user.profile.donate);
  const set = (path, value) => setProfile(`donate.${path}`, value);
  const accent = user.profile.card?.accent || "#ff3d8b";
  return (
    <div className="ws-page" data-testid="donations-page">
      <div className="ws-editor">
        <div className="min-w-0">
          <PageTitle title="Donations" sub="A page where people can send you money through PayPal, and a button on your profile that opens it. Press Save to publish." />
          <AddressPanel username={username} open={donationsOpen(d)} />
          <div className="editor-sections mt-6">
            <PaypalPanel d={d} set={set} />
            <PagePanel d={d} set={set} />
            <AmountsPanel d={d} set={set} />
            <GoalPanel d={d} set={set} />
            <LookPanel d={d} set={set} accent={accent} />
            <ButtonPanel d={d} set={set} accent={accent} />
            <SupportPanel />
          </div>
        </div>
        <Preview profile={user.profile} />
      </div>
    </div>
  );
}
