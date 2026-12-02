import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, Coffee, Gift, Heart, Loader2, Target, X } from "lucide-react";
import { useStore } from "../../lib/store";
import { inputCls, btnCls, ghostCls } from "../../components/Controls";
import { Logo } from "../../components/Logo";
import { DONATE_CURRENCIES, MAX_AMOUNT, cleanPaypalName, donateAddress, sanitizeDonate } from "../../../shared/donate.js";
import { Avatar } from "../../components/ProfileBits";
import { ImagePick, PreviewButton, PreviewCard, connectPaypal, mainSite } from "./donationsKit";
import { GoalArt, JarArt, LaunchArt, LinkArt, PhotoArt, StoryArt } from "./setupArt";

// The picture and a tip beside each step.
const ART = {
  kind: [JarArt, "Pages with a clear reason get more support. Pick the one that fits best."],
  story: [StoryArt, "Say who you are, what the money's for, and what happens once you get it."],
  money: [GoalArt, "Smaller goals fill up faster, and a page that's nearly there gets noticed. You can raise it later."],
  photo: [PhotoArt, "A bright, clear photo of you or what you're making works best."],
  paypal: [LinkArt, "Gifts land in your PayPal straight away. user.pet never sees card details."],
  review: [LaunchArt, "Share your link where your people are: Discord, your socials, your profile."],
};

/*
 * First-time setup: one question per screen, then publish. Every answer goes
 * into the same draft as the rest of the dashboard, so the preview on the
 * right updates as you type. Nothing is public until "Publish".
 */

const STEPS = ["kind", "story", "money", "photo", "paypal", "review"];
const STEP_KEY = "upet-donate-setup-step";

const KINDS = [
  ["support", Heart, "Support me", "Ongoing support for you and what you make."],
  ["goal", Target, "Something I'm saving for", "A goal with a target and a progress bar."],
  ["tips", Coffee, "A tip jar", "Quick small gifts. No goal, no fuss."],
];

const TITLES = { support: "Support my work", goal: "Help me get there", tips: "Buy me a coffee" };

function Choice({ active, onClick, Icon, title, text, testid }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} data-testid={testid}
      className={`flex w-full items-start gap-4 rounded-lg border p-4 text-left transition-colors ${active ? "border-primary bg-primary/10" : "border-line bg-surface hover:border-line-strong"}`}>
      <span className={`grid size-10 shrink-0 place-items-center rounded-md ${active ? "bg-primary text-primary-foreground" : "bg-surface-raised text-muted-foreground"}`}><Icon className="size-5" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-medium text-foreground">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{text}</span>
      </span>
      {active && <Check className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />}
    </button>
  );
}

const readStep = () => {
  try {
    const saved = sessionStorage.getItem(STEP_KEY);
    return STEPS.includes(saved) ? saved : "kind";
  } catch {
    return "kind";
  }
};

export default function DonateSetup({ base, status, onExit, onPublish }) {
  const { user, setProfile, updateProfile, saveChanges, saveState, unsavedChanges = [] } = useStore();
  const profile = user.profile;
  const d = sanitizeDonate(profile.donate);
  const set = (path, value) => setProfile(`donate.${path}`, value);
  const [step, setStep] = useState(readStep);
  const [connecting, setConnecting] = useState(false);
  const [paypalText, setPaypalText] = useState(d.paypal);
  const index = STEPS.indexOf(step);
  const display = profile.displayName || user.username;
  const connected = Boolean(status?.connected);
  const configured = Boolean(status?.configured);

  useEffect(() => {
    try { sessionStorage.setItem(STEP_KEY, step); } catch { /* fine */ }
  }, [step]);

  // Connecting leaves for PayPal, so save the answers so far first.
  useEffect(() => {
    if (!connecting) return;
    if (saveState === "error") {
      setConnecting(false);
      toast.error("Couldn't save your answers. Try again.");
      return;
    }
    if (saveState !== "saving" && unsavedChanges.length === 0) {
      setConnecting(false);
      connectPaypal(base);
    }
  }, [connecting, saveState, unsavedChanges.length, base]);

  const go = (offset) => setStep(STEPS[Math.min(STEPS.length - 1, Math.max(0, index + offset))]);
  const pickKind = (kind) => {
    const updates = { "donate.kind": kind, "donate.goal.enabled": kind === "goal" };
    if (!d.title || Object.values(TITLES).includes(d.title) || d.title === "Support me") updates["donate.title"] = TITLES[kind];
    if (kind === "tips" && d.amounts.join() === "3,5,10") updates["donate.amounts"] = [2, 3, 5];
    updateProfile(updates);
  };
  const typePaypal = (value) => {
    setPaypalText(value);
    const name = cleanPaypalName(value);
    if (name || !value.trim()) set("paypal", name);
  };
  const startConnect = () => {
    setConnecting(true);
    if (!unsavedChanges.length) return;
    saveChanges();
  };
  // Publish: switch the page on. The dashboard takes over and saves it.
  const publish = () => {
    try { sessionStorage.removeItem(STEP_KEY); } catch { /* fine */ }
    onPublish();
    updateProfile({ "donate.enabled": true, "donate.setupDone": true, "donate.button.show": true });
  };

  const canGo = {
    kind: true,
    story: d.title.trim().length > 0,
    money: !d.goal.enabled || d.goal.target >= 1,
    photo: true,
    paypal: connected || Boolean(d.paypal),
    review: connected || Boolean(d.paypal),
  }[step];

  const body = {
    kind: (
      <>
        <Question title="What's your page for?" text="You can change this any time." />
        <div className="grid gap-3">
          {KINDS.map(([id, Icon, title, text]) => <Choice key={id} active={d.kind === id} onClick={() => pickKind(id)} Icon={Icon} title={title} text={text} testid={`setup-kind-${id}`} />)}
        </div>
      </>
    ),
    story: (
      <>
        <Question title="Give it a title and tell people why" text="Short and honest works best. Say what the money goes towards." />
        <label className="block">
          <span className="mb-2 flex justify-between text-sm text-muted-foreground"><span>Title</span><span className="tabular-nums text-faint">{d.title.length}/60</span></span>
          <input className={`${inputCls} h-12 text-base`} value={d.title} maxLength={60} onChange={(event) => set("title", event.target.value)} placeholder="Help me get a new mic" data-testid="setup-title" autoFocus />
        </label>
        <label className="block">
          <span className="mb-2 flex justify-between text-sm text-muted-foreground"><span>Your story</span><span className="tabular-nums text-faint">{d.story.length}/1000</span></span>
          <textarea className={`${inputCls} min-h-48 resize-y text-base`} value={d.story} maxLength={1000} onChange={(event) => set("story", event.target.value)} placeholder={`Hi, I'm ${display}. I make music in my bedroom and…`} data-testid="setup-story" />
        </label>
      </>
    ),
    money: (
      <>
        <Question title={d.kind === "goal" ? "How much do you need?" : "Money"} text="Pick your currency and the amounts people can tap." />
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Currency</p>
          <div className="flex flex-wrap gap-2">
            {Object.keys(DONATE_CURRENCIES).map((code) => (
              <button key={code} type="button" onClick={() => set("currency", code)} aria-pressed={d.currency === code} className={`h-10 rounded-md border px-4 text-sm ${d.currency === code ? "border-primary bg-primary/10 text-foreground" : "border-line text-muted-foreground hover:border-line-strong"}`}>{code}</button>
            ))}
          </div>
        </div>
        <label className="flex items-center justify-between gap-4 rounded-lg border border-line bg-surface p-4">
          <span>
            <span className="block text-base text-foreground">Show a goal</span>
            <span className="block text-sm text-muted-foreground">A progress bar towards a target.</span>
          </span>
          <input type="checkbox" className="size-5 accent-[var(--upet-accent)]" checked={d.goal.enabled} onChange={(event) => set("goal.enabled", event.target.checked)} data-testid="setup-goal-toggle" />
        </label>
        {d.goal.enabled && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm text-muted-foreground">Target</span>
              <span className="flex h-14 items-center gap-2 rounded-md border border-line bg-surface-raised px-4 focus-within:border-primary">
                <span className="text-xl text-faint">{DONATE_CURRENCIES[d.currency]}</span>
                <input type="number" min={1} max={MAX_AMOUNT} inputMode="decimal" className="min-w-0 flex-1 bg-transparent font-figure text-2xl text-foreground outline-hidden" value={d.goal.target} onChange={(event) => set("goal.target", Math.min(MAX_AMOUNT, Math.max(0, Number(event.target.value) || 0)))} data-testid="setup-goal-target" />
              </span>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-muted-foreground">What it's for (optional)</span>
              <input className={`${inputCls} h-14`} value={d.goal.label} maxLength={60} onChange={(event) => set("goal.label", event.target.value)} placeholder="New microphone" />
            </label>
          </div>
        )}
        <AmountPicks d={d} set={set} />
      </>
    ),
    photo: (
      <>
        <Question title="Add a photo" text="A big picture at the top of your page. Skip it and we'll use your profile picture." />
        <ImagePick label="Photo" value={d.look.cover} onChange={(value) => set("look.cover", value)} tall testid="setup-photo" />
      </>
    ),
    paypal: (
      <>
        <Question title="Connect your PayPal" text="Gifts go from your supporters straight to your PayPal. user.pet never holds the money and takes nothing." />
        {connected ? (
          <div className="flex items-center gap-3 rounded-lg border border-success/40 bg-success/10 p-4" data-testid="setup-paypal-connected">
            <Check className="size-5 text-success" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-base text-foreground">PayPal connected</p>
              <p className="truncate text-sm text-muted-foreground">{status.connected.email}</p>
            </div>
          </div>
        ) : configured ? (
          <button type="button" onClick={startConnect} disabled={connecting} className="flex h-14 w-full items-center justify-center gap-2 rounded-md bg-[#ffc439] text-base font-semibold text-[#111] hover:brightness-105 disabled:opacity-60" data-testid="setup-paypal-connect">
            {connecting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            Connect PayPal
          </button>
        ) : (
          <p className="rounded-lg border border-line bg-surface p-4 text-sm text-muted-foreground">Signing in with PayPal isn't switched on yet. Add your PayPal.me link below for now.</p>
        )}
        {!connected && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">{configured ? "Or use a PayPal.me link" : "Your PayPal.me link"}</p>
            <div className="flex items-center rounded-md border border-line bg-surface-raised focus-within:border-primary">
              <span className="pl-4 text-sm text-faint">paypal.me/</span>
              <input data-testid="setup-paypal-name" className="h-12 min-w-0 flex-1 bg-transparent px-1 text-base text-foreground outline-hidden" value={paypalText} onChange={(event) => typePaypal(event.target.value)} placeholder="yourname" spellCheck={false} autoCapitalize="none" autoComplete="off" />
            </div>
            {paypalText.trim() && !cleanPaypalName(paypalText) && <p className="text-xs text-danger" role="alert">That isn't a PayPal.me name. Letters and numbers only, up to 20.</p>}
            <a className="inline-block text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground" href="https://www.paypal.com/paypalme/" target="_blank" rel="noopener noreferrer">No PayPal.me link? Make one</a>
          </div>
        )}
      </>
    ),
    review: (
      <>
        <Question title="Check it over" text={`Your page will be at ${donateAddress(user.username)}, with a button on your profile that opens it.`} />
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {[
            ["Page", KINDS.find(([id]) => id === d.kind)?.[2], "kind"],
            ["Title", d.title, "story"],
            ["Goal", d.goal.enabled ? `${DONATE_CURRENCIES[d.currency]}${d.goal.target.toLocaleString("en-GB")}` : "No goal", "money"],
            ["Photo", d.look.cover ? "Added" : "Your profile picture", "photo"],
            ["PayPal", connected ? status.connected.email : d.paypal ? `paypal.me/${d.paypal}` : "Not set", "paypal"],
          ].map(([label, value, target]) => (
            <li key={label} className="flex items-center gap-3 px-4 py-3">
              <span className="w-16 shrink-0 text-sm text-faint">{label}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">{value}</span>
              <button type="button" className="text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground" onClick={() => setStep(target)}>Edit</button>
            </li>
          ))}
        </ul>
        <PreviewCard profile={profile} status={status} address={donateAddress(user.username)} />
      </>
    ),
  }[step];

  const [Art, tip] = ART[step];
  return (
    <div className="min-h-screen bg-background text-foreground" data-testid="donate-setup">
      <header className="sticky top-0 z-30 flex h-header items-center gap-4 border-b border-line bg-background px-4 sm:px-8">
        <a href={mainSite("/")} aria-label="user.pet home"><Logo mark /></a>
        <div className="mx-auto hidden w-full max-w-sm items-center gap-1.5 sm:flex" aria-hidden="true">
          {STEPS.map((id, i) => <span key={id} className={`h-1 flex-1 rounded-full ${i <= index ? "bg-primary" : "bg-line"}`} />)}
        </div>
        <span className="ml-auto text-sm tabular-nums text-faint sm:ml-0">Step {index + 1} of {STEPS.length}</span>
        <button type="button" onClick={onExit} className="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-surface-raised hover:text-foreground" aria-label="Leave setup" data-testid="setup-exit"><X className="size-5" aria-hidden="true" /></button>
      </header>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-36 pt-8 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:pt-10">
        <aside className="lg:sticky lg:top-[calc(var(--upet-header-h)+2.5rem)] lg:self-start" data-testid="setup-art">
          <div className="flex flex-col gap-6 rounded-xl border border-line bg-surface p-6 sm:p-8 lg:min-h-[calc(100dvh-var(--upet-header-h)-11rem)]">
            <div className="flex items-center gap-3">
              <Avatar media={profile.media.avatar} name={display} size={40} />
              <div className="min-w-0">
                <p className="truncate text-sm text-foreground">{display}</p>
                <p className="truncate text-xs tabular-nums text-faint">{donateAddress(user.username)}</p>
              </div>
            </div>
            <div className="hidden flex-1 place-items-center py-4 sm:grid"><Art /></div>
            <p className="text-base leading-relaxed text-muted-foreground">{tip}</p>
            <PreviewButton profile={profile} status={status} address={donateAddress(user.username)} className={`${ghostCls} w-full justify-center`} label="Preview my page" />
          </div>
        </aside>
        <main className="w-full max-w-xl space-y-6 lg:pt-4">{body}</main>
      </div>
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-background px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          {index > 0 && <button type="button" className={ghostCls} onClick={() => go(-1)} data-testid="setup-back"><ArrowLeft className="size-4" aria-hidden="true" />Back</button>}
          {step === "photo" && !d.look.cover && <button type="button" className="ml-auto text-sm text-muted-foreground hover:text-foreground" onClick={() => go(1)}>Skip</button>}
          {step === "review" ? (
            <button type="button" className={`${btnCls} ml-auto h-11 px-6`} onClick={publish} disabled={!canGo} data-testid="setup-publish"><Gift className="size-4" aria-hidden="true" />Publish my page</button>
          ) : (
            <button type="button" className={`${btnCls} h-11 px-6 ${step === "photo" && !d.look.cover ? "" : "ml-auto"}`} onClick={() => go(1)} disabled={!canGo} data-testid="setup-next">Continue</button>
          )}
        </div>
        {step === "paypal" && !canGo && <p className="mx-auto mt-2 max-w-7xl text-right text-xs text-faint">Connect PayPal or add a PayPal.me link to carry on.</p>}
      </footer>
    </div>
  );
}

function Question({ title, text }) {
  return (
    <div className="mb-2">
      <h1 className="font-display text-3xl leading-tight text-foreground sm:text-4xl">{title}</h1>
      {text && <p className="mt-3 text-base text-muted-foreground">{text}</p>}
    </div>
  );
}

export function AmountPicks({ d, set }) {
  const amounts = [...d.amounts, "", "", "", ""].slice(0, 4);
  const change = (index, value) => {
    const next = [...amounts];
    next[index] = value === "" ? "" : Math.min(MAX_AMOUNT, Number(value));
    set("amounts", next.filter((n) => n !== "" && Number(n) >= 1));
  };
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Quick amounts (up to four)</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {amounts.map((value, index) => (
          <label key={index} className="flex items-center gap-1 rounded-md border border-line bg-surface-raised px-3 focus-within:border-primary">
            <span className="text-sm text-faint">{DONATE_CURRENCIES[d.currency]}</span>
            <input type="number" min={1} max={MAX_AMOUNT} inputMode="decimal" className="h-11 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-hidden" value={value} placeholder="—" aria-label={`Amount ${index + 1}`} data-testid={`donate-amount-input-${index}`} onChange={(event) => change(index, event.target.value)} />
          </label>
        ))}
      </div>
    </div>
  );
}
