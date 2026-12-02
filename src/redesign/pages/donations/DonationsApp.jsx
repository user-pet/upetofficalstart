import { useEffect, useLayoutEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, ArrowUpRight, Check, CircleCheck, Circle, Copy, HandHeart, HeartHandshake, LayoutDashboard, Loader2, Menu, Pencil, Share2, Users, Wallet, X, MousePointerClick } from "lucide-react";
import { useStore } from "../../lib/store";
import { copyText } from "../../lib/links";
import { Panel, Field, ToggleRow, SliderRow, ColorRow, ChoiceChips, inputCls, btnCls, ghostCls } from "../../components/Controls";
import { Avatar } from "../../components/ProfileBits";
import { Logo } from "../../components/Logo";
import { Iphone } from "../../components/ui/iphone";
import { DonateButton, donateShareUrl, goalShare } from "../../components/DonateView";
import { PreviewFrame } from "../dashboard/editor/EditorPreview";
import UnsavedBar, { SaveStatus } from "../dashboard/UnsavedBar";
import { DONATE_CURRENCIES, DONATE_KINDS, cleanPaypalName, donateAddress, formatAmount, paypalLink, sanitizeDonate } from "../../../shared/donate.js";
import { PROJECT_PAYPAL_URL } from "../../../shared/links.js";
import DonateSetup, { AmountPicks } from "./DonateSetup";
import { JarArt } from "./setupArt";
import { ImagePick, PreviewCard, connectPaypal, donateApi, mainSite, raisedOf, useDonateStatus } from "./donationsKit";

/*
 * The donations dashboard: donate.user.pet/name/donations (or
 * /name/donations on previews and localhost). Its own rail, the same draft
 * and Save bar as the profile editor. First visit runs the setup steps.
 */

const KIND_NAMES = { support: "Support me", goal: "Something I'm saving for", tips: "Tip jar" };

// The goal ring on the overview.
function Ring({ share, size = 132 }) {
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0 -rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--upet-line)" strokeWidth="10" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--upet-accent)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(c * share) / 100} ${c}`} />
    </svg>
  );
}

function useShare(username) {
  const [copied, setCopied] = useState(false);
  const url = donateShareUrl(username);
  const copy = async () => {
    if (await copyText(url)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ url }); return; } catch (error) { if (error?.name === "AbortError") return; }
    }
    copy();
  };
  return { url, copied, copy, share };
}

function Overview({ d, status, base, username }) {
  const { user } = useStore();
  const { url, copied, copy, share } = useShare(username);
  const first = (user.profile.displayName || username).split(/\s+/)[0];
  const raised = raisedOf(d, status);
  const count = status?.count || 0;
  const connected = Boolean(status?.connected);
  const checks = [
    ["Add a photo", Boolean(d.look.cover), `${base}/page`],
    ["Write your story", d.story.trim().length >= 40, `${base}/page`],
    ["Connect PayPal", connected || Boolean(d.paypal), `${base}/paypal`],
    ["Put the button on your profile", d.button.show, `${base}/button`],
    ["Take donations", d.enabled, `${base}/paypal`],
  ];
  const done = checks.filter(([, ok]) => ok).length;
  const supporters = status?.supporters || [];
  return (
    <div className="ws-page space-y-6" data-testid="donations-overview">
      <div>
        <p className="text-base text-muted-foreground">Hi, {first}</p>
        <h1 className="mt-1 font-display text-3xl text-foreground sm:text-4xl">{d.title || "Your donation page"}</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          <NavLink to={`${base}/page`} className={ghostCls}><Pencil className="size-4" aria-hidden="true" />Edit</NavLink>
          <button type="button" className={ghostCls} onClick={copy} data-testid="donations-copy">{copied ? <Check className="size-4 text-success" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}{copied ? "Copied" : "Copy link"}</button>
          <button type="button" className={ghostCls} onClick={share}><Share2 className="size-4" aria-hidden="true" />Share</button>
          <a className={btnCls} href={url} target="_blank" rel="noreferrer">View page<ArrowUpRight className="size-4" aria-hidden="true" /></a>
        </div>
        {!d.enabled && <p className="mt-3 text-sm text-warning">Your page is switched off. Turn on "Take donations" in PayPal.</p>}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="flex items-center gap-6 rounded-lg border border-line bg-surface p-6" data-testid="donations-progress">
          {d.goal.enabled ? (
            <div className="relative grid place-items-center">
              <Ring share={goalShare(raised, d.goal.target)} />
              <span className="absolute font-figure text-2xl tabular-nums text-foreground">{goalShare(raised, d.goal.target)}%</span>
            </div>
          ) : (
            <span className="grid size-20 shrink-0 place-items-center rounded-full bg-primary/15 text-primary"><HandHeart className="size-8" aria-hidden="true" /></span>
          )}
          <div className="min-w-0">
            <p className="font-figure text-4xl tabular-nums text-foreground">{formatAmount(raised, d.currency)}</p>
            <p className="mt-1 text-sm text-muted-foreground">{d.goal.enabled ? `raised of ${formatAmount(d.goal.target, d.currency)}` : "raised so far"}</p>
            <p className="mt-3 text-sm text-faint">{count} {count === 1 ? "supporter" : "supporters"}{status ? "" : " · totals show once you're signed in"}</p>
          </div>
        </section>
        <section className="rounded-lg border border-line bg-surface p-6" data-testid="donations-checklist">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">Get more support</h2>
            <span className="text-sm tabular-nums text-faint">{done}/{checks.length}</span>
          </div>
          <ul className="mt-3 space-y-1">
            {checks.map(([label, ok, to]) => (
              <li key={label}>
                <NavLink to={to} className="flex items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-surface-raised">
                  {ok ? <CircleCheck className="size-4 text-success" aria-hidden="true" /> : <Circle className="size-4 text-faint" aria-hidden="true" />}
                  <span className={ok ? "text-muted-foreground line-through decoration-line-strong" : "text-foreground"}>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="rounded-lg border border-line bg-surface p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-foreground">Latest gifts</h2>
            {supporters.length > 0 && <NavLink to={`${base}/supporters`} className="text-sm text-muted-foreground hover:text-foreground">See all</NavLink>}
          </div>
          {supporters.length ? <SupporterList list={supporters.slice(0, 5)} currency={d.currency} /> : (
            <div className="grid justify-items-center gap-3 py-6 text-center">
              <div className="w-full max-w-[13rem]"><JarArt /></div>
              <p className="text-base text-foreground">No gifts yet</p>
              <p className="max-w-xs text-sm text-muted-foreground">Share <span className="text-foreground">{url.replace(/^https?:\/\//, "")}</span> to get the first one.</p>
              <button type="button" className={ghostCls} onClick={share}><Share2 className="size-4" aria-hidden="true" />Share my page</button>
            </div>
          )}
        </section>
        <section className="rounded-lg border border-line bg-surface p-6"><PreviewCard profile={user.profile} status={status} address={donateAddress(username)} /></section>
      </div>

      <SupportUs />
    </div>
  );
}

function SupporterList({ list, currency }) {
  return (
    <ul className="mt-3 divide-y divide-line">
      {list.map((entry, index) => (
        <li key={`${entry.at}-${index}`} className="flex gap-3 py-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/15 text-sm font-semibold text-foreground" aria-hidden="true">{(entry.name || "S").charAt(0).toUpperCase()}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-foreground">
              <span className="font-medium">{entry.name}</span>
              <span className="text-muted-foreground"> gave {formatAmount(entry.amount, entry.currency || currency)}</span>
              {entry.hidden && <span className="ml-2 text-xs text-faint">(amount hidden on your page)</span>}
            </p>
            {entry.message && <p className="mt-1 whitespace-pre-line break-words text-sm text-muted-foreground">{entry.message}</p>}
          </div>
          <span className="shrink-0 text-xs text-faint">{entry.at ? new Date(entry.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : ""}</span>
        </li>
      ))}
    </ul>
  );
}

function Supporters({ d, status, loading }) {
  const list = status?.supporters || [];
  return (
    <div className="ws-page space-y-6" data-testid="donations-supporters">
      <Header title="Supporters" sub="Everyone who's given through your page, newest first. The last 20 show here." />
      <section className="rounded-lg border border-line bg-surface p-6">
        {loading ? <Loader2 className="size-5 animate-spin text-faint" aria-label="Loading" /> : list.length ? <SupporterList list={list} currency={d.currency} /> : <p className="text-sm text-muted-foreground">No gifts yet. Gifts made with a PayPal.me link go straight to PayPal, so they show in your PayPal account, not here.</p>}
      </section>
    </div>
  );
}

function Header({ title, sub }) {
  return (
    <div className="mb-2">
      <h1 className="font-display text-3xl text-foreground">{title}</h1>
      {sub && <p className="mt-2 max-w-2xl text-base text-muted-foreground">{sub}</p>}
    </div>
  );
}

function EditPage({ d, set, status }) {
  const { user } = useStore();
  const number = (value) => (value === "" ? 0 : Math.max(0, Number(value) || 0));
  return (
    <div className="ws-page" data-testid="donations-edit">
      <div className="ws-editor">
        <div className="min-w-0 space-y-4">
          <Header title="Edit your page" sub="Changes show in the preview straight away. Press Save to publish them." />
          <Panel title="The basics">
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">What it's for</p>
                <ChoiceChips label="What it's for" as="chips" value={d.kind} onChange={(value) => set("kind", value)} options={DONATE_KINDS.map((id) => [id, KIND_NAMES[id]])} testid="donate-kind" />
              </div>
              <Field label="Title" hint={`${d.title.length}/60`}><input className={inputCls} value={d.title} maxLength={60} onChange={(event) => set("title", event.target.value)} data-testid="donate-title" /></Field>
              <Field label="Your story" hint={`${d.story.length}/1000`}>
                <textarea className={`${inputCls} min-h-40 resize-y`} value={d.story} maxLength={1000} onChange={(event) => set("story", event.target.value)} data-testid="donate-story" />
              </Field>
              <ImagePick label="Photo at the top" value={d.look.cover} onChange={(value) => set("look.cover", value)} testid="donate-cover" />
            </div>
          </Panel>
          <Panel title="Goal">
            <ToggleRow label="Show a goal" checked={d.goal.enabled} onChange={(value) => set("goal.enabled", value)} testid="donate-goal-toggle" />
            {d.goal.enabled && (
              <div className="mt-4 grid gap-5 sm:grid-cols-3">
                <Field label="What for"><input className={inputCls} value={d.goal.label} maxLength={60} onChange={(event) => set("goal.label", event.target.value)} placeholder="New microphone" /></Field>
                <Field label={`Target (${DONATE_CURRENCIES[d.currency]})`}><input type="number" min={1} className={inputCls} value={d.goal.target} onChange={(event) => set("goal.target", number(event.target.value))} /></Field>
                <Field label={`Raised elsewhere (${DONATE_CURRENCIES[d.currency]})`} hint="Added to what comes through this page."><input type="number" min={0} className={inputCls} value={d.goal.raised} onChange={(event) => set("goal.raised", number(event.target.value))} /></Field>
              </div>
            )}
          </Panel>
          <Panel title="Amounts">
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">Currency</p>
                <ChoiceChips label="Currency" as="chips" value={d.currency} onChange={(value) => set("currency", value)} options={Object.keys(DONATE_CURRENCIES).map((code) => [code, code])} testid="donate-currency" />
              </div>
              <AmountPicks d={d} set={set} />
              <ToggleRow label="Let people type any amount" checked={d.customAmount} onChange={(value) => set("customAmount", value)} testid="donate-custom-toggle" />
            </div>
          </Panel>
          <Panel title="Supporters">
            <ToggleRow label="Let people leave a note" checked={d.askMessage} onChange={(value) => set("askMessage", value)} testid="donate-ask-message" />
            <ToggleRow label="Show supporters and notes on my page" checked={d.showSupporters} onChange={(value) => set("showSupporters", value)} testid="donate-show-supporters" />
            <div className="mt-4"><Field label="Thank-you message" hint="Shows after someone gives."><input className={inputCls} value={d.thanks} maxLength={200} onChange={(event) => set("thanks", event.target.value)} data-testid="donate-thanks" /></Field></div>
          </Panel>
          <Panel title="Colour" desc="Your page uses your profile's background, picture, font and colours. Pick a different accent here if you like.">
            <ColorRow label="Accent" value={d.look.accent || user.profile.card?.accent || "#ff3d8b"} onChange={(value) => set("look.accent", value)} testid="donate-accent" />
            {d.look.accent && <button type="button" className="mt-3 text-sm text-faint hover:text-foreground" onClick={() => set("look.accent", "")}>Use my profile's accent</button>}
          </Panel>
        </div>
        <PreviewCard profile={user.profile} status={status} address={donateAddress(user.username)} className="xl:sticky xl:top-[calc(var(--upet-header-h)+1.5rem)] xl:w-[28rem] 2xl:w-[34rem]" />
      </div>
    </div>
  );
}

function PaypalPage({ d, set, status, loading, reload, base }) {
  const [text, setText] = useState(d.paypal);
  const [busy, setBusy] = useState(false);
  const bad = text.trim() && !cleanPaypalName(text);
  const connected = status?.connected;
  const type = (value) => {
    setText(value);
    const name = cleanPaypalName(value);
    if (name || !value.trim()) set("paypal", name);
  };
  const disconnect = async () => {
    setBusy(true);
    try {
      await donateApi("disconnect", {});
      toast.success("PayPal disconnected.");
      reload();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };
  const connect = async () => {
    setBusy(true);
    await connectPaypal(`${base}/paypal`);
    setBusy(false);
  };
  return (
    <div className="ws-page space-y-4" data-testid="donations-paypal">
      <Header title="PayPal" sub="Gifts go from your supporters straight to your PayPal. user.pet never holds the money and takes nothing." />
      <section className="rounded-lg border border-line bg-surface p-6">
        {loading ? <Loader2 className="size-5 animate-spin text-faint" aria-label="Loading" /> : connected ? (
          <div className="flex flex-wrap items-center gap-4" data-testid="paypal-connected">
            <span className="grid size-12 place-items-center rounded-full bg-[#ffc439] text-lg font-bold italic text-[#003087]" aria-hidden="true">P</span>
            <div className="min-w-0 flex-1">
              <p className="text-base text-foreground">Connected{connected.name ? ` as ${connected.name}` : ""}</p>
              <p className="truncate text-sm text-muted-foreground">{connected.email}{connected.verified ? " · verified" : ""}{status.env === "sandbox" ? " · test mode" : ""}</p>
            </div>
            <button type="button" className={ghostCls} onClick={disconnect} disabled={busy}>Disconnect</button>
          </div>
        ) : status?.configured ? (
          <div className="space-y-3">
            <p className="text-base text-foreground">Connect your PayPal so people can give with PayPal or a card without leaving your page.</p>
            <button type="button" onClick={connect} disabled={busy} className="inline-flex h-12 items-center gap-2 rounded-md bg-[#ffc439] px-6 text-base font-semibold text-[#111] hover:brightness-105 disabled:opacity-60" data-testid="paypal-connect">
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}Connect PayPal
            </button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Signing in with PayPal isn't switched on yet. Your PayPal.me link below works in the meantime: people are sent to PayPal to finish.</p>
        )}
      </section>
      <Panel title="PayPal.me link" desc={connected ? "Not needed while PayPal is connected. Kept as a backup." : "Used when PayPal isn't connected."}>
        <div className="flex items-center rounded-md border border-line bg-surface-raised focus-within:border-primary">
          <span className="pl-3 text-sm text-faint">paypal.me/</span>
          <input data-testid="donate-paypal-name" className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-sm text-foreground outline-hidden" value={text} onChange={(event) => type(event.target.value)} placeholder="yourname" spellCheck={false} autoCapitalize="none" autoComplete="off" />
        </div>
        {bad && <p className="mt-2 text-xs text-danger" role="alert">That isn't a PayPal.me name. Letters and numbers only, up to 20.</p>}
        {d.paypal && <a className="mt-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground" href={paypalLink(d.paypal, 0, d.currency)} target="_blank" rel="noopener noreferrer">Check it opens your PayPal<ArrowUpRight className="size-4" aria-hidden="true" /></a>}
      </Panel>
      <Panel title="Your page">
        <ToggleRow testid="donate-enabled" label="Take donations" hint={connected || d.paypal ? "Your page and profile button are live while this is on." : "Connect PayPal or add a PayPal.me link first."} checked={d.enabled} onChange={(value) => set("enabled", value)} />
      </Panel>
    </div>
  );
}

const ICON_OPTIONS = [["heart", "Heart"], ["coffee", "Coffee"], ["gift", "Gift"], ["sparkles", "Sparkles"], ["none", "No icon"]];

function ButtonPage({ d, set }) {
  const { user } = useStore();
  const b = d.button;
  const accent = user.profile.card?.accent || "#ff3d8b";
  const shown = { ...user.profile, audio: { ...user.profile.audio, autoplay: false }, pages: [], donate: { ...user.profile.donate, enabled: true } };
  return (
    <div className="ws-page" data-testid="donations-button">
      <div className="ws-editor">
        <div className="min-w-0 space-y-4">
          <Header title="Button on your profile" sub="A button on user.pet/you that opens your donation page." />
          <Panel title="Button">
            <ToggleRow label="Show the button" checked={b.show} onChange={(value) => set("button.show", value)} testid="donate-button-show" />
            {b.show && (
              <div className="mt-4 space-y-6">
                <Field label="Label"><input className={inputCls} value={b.label} maxLength={32} onChange={(event) => set("button.label", event.target.value)} data-testid="donate-button-label" /></Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2"><p className="text-sm font-medium text-foreground">Where</p><ChoiceChips label="Where" as="chips" value={b.placement} onChange={(value) => set("button.placement", value)} options={[["card", "Under my links"], ["corner", "Top corner"]]} testid="donate-button-placement" /></div>
                  <div className="space-y-2"><p className="text-sm font-medium text-foreground">Icon</p><ChoiceChips label="Icon" as="menu" value={b.icon} onChange={(value) => set("button.icon", value)} options={ICON_OPTIONS} testid="donate-button-icon" /></div>
                  <div className="space-y-2"><p className="text-sm font-medium text-foreground">Style</p><ChoiceChips label="Style" as="chips" value={b.style} onChange={(value) => set("button.style", value)} options={[["solid", "Solid"], ["soft", "Soft"], ["outline", "Outline"]]} testid="donate-button-style" /></div>
                  <div className="space-y-2"><p className="text-sm font-medium text-foreground">Size</p><ChoiceChips label="Size" as="chips" value={b.size} onChange={(value) => set("button.size", value)} options={[["sm", "Small"], ["md", "Medium"], ["lg", "Large"]]} testid="donate-button-size" /></div>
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
        </div>
        <aside className="ws-phone-dock" aria-label="Profile preview">
          <p className="label mb-3 flex items-center gap-2 text-primary"><span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />Your profile</p>
          <Iphone style={{ height: "var(--phone-h, 40rem)", width: "auto" }}>
            <div className="relative h-full w-full" onClickCapture={(event) => event.target.closest("a") && event.preventDefault()}>
              <PreviewFrame profile={shown} view="profile" className="h-full w-full" />
              <div className="absolute right-3 top-[max(0.75rem,var(--preview-safe-top,0px))] z-20"><DonateButton p={shown} corner /></div>
            </div>
          </Iphone>
        </aside>
      </div>
    </div>
  );
}

function SupportUs() {
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface p-6" data-testid="donate-support-project">
      <HeartHandshake className="size-6 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-semibold text-foreground">Support user.pet</h2>
        <p className="mt-1 text-sm text-muted-foreground">We don't take a cut of your gifts, so user.pet runs on donations too.</p>
      </div>
      {PROJECT_PAYPAL_URL ? (
        <a className={btnCls} href={PROJECT_PAYPAL_URL} target="_blank" rel="noopener noreferrer" data-testid="donate-support-link">Chip in</a>
      ) : (
        <span className="text-sm text-faint" data-testid="donate-support-link">Our PayPal is coming soon.</span>
      )}
    </section>
  );
}

export default function DonationsApp({ username }) {
  const { user, setProfile, saveChanges } = useStore();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { data: status, loading, error, reload } = useDonateStatus();
  const [menu, setMenu] = useState(false);
  const [skipSetup, setSkipSetup] = useState(false);
  const [published, setPublished] = useState(false);
  const base = `/${encodeURIComponent(username)}/donations`;
  const d = sanitizeDonate(user.profile.donate);
  const set = (path, value) => setProfile(`donate.${path}`, value);
  const display = user.profile.displayName || user.username;

  useLayoutEffect(() => { setMenu(false); window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }, [pathname]);
  useEffect(() => {
    document.title = "Donations · user.pet";
    const previous = document.documentElement.dataset.workspace;
    document.documentElement.dataset.workspace = "true";
    return () => {
      if (previous) document.documentElement.dataset.workspace = previous;
      else delete document.documentElement.dataset.workspace;
    };
  }, []);
  // Back from PayPal.
  useEffect(() => {
    const result = new URLSearchParams(search).get("paypal");
    if (!result) return;
    if (result === "connected") toast.success("PayPal connected.");
    else if (result === "cancelled") toast("PayPal wasn't connected.");
    else toast.error("PayPal couldn't be connected. Try again.");
    navigate(pathname, { replace: true });
  }, [search, pathname, navigate]);
  useEffect(() => { if (error) toast.error(error); }, [error]);
  // Straight after setup: save the newly switched-on page.
  useEffect(() => {
    if (!published || !d.setupDone) return;
    saveChanges();
    setPublished(false);
    toast.success("Your donation page is live.");
  }, [published, d.setupDone, saveChanges]);

  if (!d.setupDone && !skipSetup) return <DonateSetup base={base} status={status} onPublish={() => setPublished(true)} onExit={() => (d.enabled ? setSkipSetup(true) : (window.location.href = mainSite("/dashboard/overview")))} />;

  const NAV = [
    ["", "Overview", LayoutDashboard],
    ["page", "Edit page", Pencil],
    ["supporters", "Supporters", Users],
    ["paypal", "PayPal", Wallet],
    ["button", "Profile button", MousePointerClick],
  ];
  return (
    <div className="workspace" data-testid="donations-app">
      {menu && <button aria-label="Close menu" className="fixed inset-0 z-40 bg-background/80 lg:hidden" onClick={() => setMenu(false)} />}
      <aside className="ws-rail" data-open={menu}>
        <div className="ws-rail-brand gap-3">
          <a href={mainSite("/")} aria-label="user.pet home"><Logo mark /></a>
          <span className="text-sm text-faint">Donations</span>
        </div>
        <nav className="ws-rail-nav" aria-label="Donations">
          <p className="ws-rail-group">Your page</p>
          {NAV.map(([id, label, Icon]) => (
            <NavLink key={id || "home"} end to={id ? `${base}/${id}` : base} className={({ isActive }) => `ws-rail-item ${isActive ? "active" : ""}`} data-testid={`donations-nav-${id || "overview"}`}>
              <Icon aria-hidden="true" />{label}
            </NavLink>
          ))}
          <p className="ws-rail-group">More</p>
          <a className="ws-rail-item" href={donateShareUrl(username)} target="_blank" rel="noreferrer"><ArrowUpRight aria-hidden="true" />View my page</a>
          <a className="ws-rail-item" href={mainSite("/dashboard/overview")} data-testid="donations-back"><ArrowLeft aria-hidden="true" />Main dashboard</a>
        </nav>
        <div className="ws-rail-foot">
          <div className="ws-account">
            <Avatar media={user.profile.media.avatar} name={display} size={32} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-foreground">{display}</p>
              <p className="truncate text-xs tabular-nums text-faint">{donateAddress(username)}</p>
            </div>
          </div>
        </div>
      </aside>
      <header className="ws-topbar">
        <button className="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface-raised lg:hidden" onClick={() => setMenu((v) => !v)} aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu}>
          {menu ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <p className="truncate text-sm text-foreground lg:hidden">Donations</p>
        <span className="ml-auto" />
        <SaveStatus />
        <a href={donateShareUrl(username)} target="_blank" rel="noreferrer" className="hidden h-9 shrink-0 items-center gap-2 rounded-md border border-line-strong px-3 text-sm text-foreground hover:bg-surface-raised sm:inline-flex">
          View page<ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
      </header>
      <main className="ws-content">
        <Routes>
          <Route index element={<Overview d={d} status={status} base={base} username={username} />} />
          <Route path="page" element={<EditPage d={d} set={set} status={status} />} />
          <Route path="supporters" element={<Supporters d={d} status={status} loading={loading} />} />
          <Route path="paypal" element={<PaypalPage d={d} set={set} status={status} loading={loading} reload={reload} base={base} />} />
          <Route path="button" element={<ButtonPage d={d} set={set} />} />
          <Route path="*" element={<Navigate to={base} replace />} />
        </Routes>
      </main>
      <UnsavedBar />
    </div>
  );
}
