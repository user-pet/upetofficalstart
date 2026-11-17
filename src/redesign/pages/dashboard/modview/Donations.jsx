import { useMemo, useState } from "react";
import { ArrowUpRight, Banknote, Check, CircleAlert, CreditCard, Eye, EyeOff, Flag, HandCoins, Heart, HeartHandshake, Landmark, Lock, Receipt, ShieldCheck, Undo2, UserRound, CirclePause, X } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "../../../components/ui/tabs";
import { Field, ToggleRow, SliderRow, ChoiceChips, inputCls, btnCls, ghostCls } from "../../../components/Controls";
import { hexA } from "../../../components/Widgets";
import { useProfileFont } from "../../../lib/profileFonts";
import { CARD_RATES, CONNECT_COSTS, DISPUTE_FEE, DONATION_LIMITS, donationBreakdown, payoutCost, formatPounds } from "../../../../shared/donationMath.js";

/*
 * Donations, staff only. Not live: nothing here takes money or calls Stripe.
 * It shows how donations would work so the team can agree on it first.
 * The plan: Stripe Connect accounts with Stripe's own sign-up and payout
 * dashboard, Stripe Checkout, and destination charges with an application fee.
 */

const PARTS = [
  ["preview", "Preview", Eye],
  ["how", "How it works", HeartHandshake],
  ["fees", "Fees", Receipt],
  ["tools", "Staff tools", ShieldCheck],
  ["launch", "Before launch", Flag],
];

// A made-up member, drawn the way their page would be: their colours, not the site's.
const MEMBER = { name: "mika", avatar: "/homepage/you.svg", accent: "#9ad7ff", card: "#0f1418", text: "#eef6fb", page: "#05080b" };
const SUPPORTERS = [
  { id: "s1", name: "Ana", message: "Love the new tiles!" },
  { id: "s2", name: "", message: "" },
  { id: "s3", name: "Jun", message: "For the tablet fund" },
];
const AMOUNT_OPTIONS = [200, 300, 500, 1000, 2500, 5000];
const short = (value) => (value % 100 === 0 ? `£${(value / 100).toLocaleString("en-GB")}` : formatPounds(value));
const toPence = (text) => {
  const value = Number(String(text).replace(/[£,\s]/g, ""));
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) : 0;
};
const inLimits = (value) => value >= DONATION_LIMITS.min && value <= DONATION_LIMITS.max;
const LIMITS_TEXT = `between ${short(DONATION_LIMITS.min)} and ${short(DONATION_LIMITS.max)}`;

const Section = ({ title, desc, children, className = "" }) => (
  <section className={`panel min-w-0 p-5 sm:p-6 ${className}`}>
    <h2 className="text-lg font-semibold text-foreground">{title}</h2>
    {desc && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{desc}</p>}
    <div className="mt-5">{children}</div>
  </section>
);

// ── Preview ─────────────────────────────────────────────────────

function DonateSheet({ setup, platformPercent, onClose }) {
  const [choice, setChoice] = useState(setup.amounts[1] ?? setup.amounts[0] ?? 500);
  const [custom, setCustom] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [hidden, setHidden] = useState(false);
  const [cover, setCover] = useState(false);
  const [sent, setSent] = useState(false);
  const amount = custom ? toPence(custom) : choice;
  const valid = inLimits(amount);
  const result = valid ? donationBreakdown({ amount, region: "uk", platformPercent, coverFees: cover }) : null;
  const extra = valid ? donationBreakdown({ amount, region: "uk", platformPercent, coverFees: true }).charge - amount : 0;
  const line = hexA(MEMBER.text, 0.14);
  const field = { background: hexA(MEMBER.text, 0.06), border: `1px solid ${line}`, color: MEMBER.text };

  if (sent) {
    return (
      <div className="mt-4 space-y-3 text-sm" data-testid="donate-sent">
        <div className="rounded-xl p-4" style={{ background: hexA(MEMBER.accent, 0.12), border: `1px solid ${hexA(MEMBER.accent, 0.3)}` }}>
          <p className="font-semibold">Stripe's checkout opens here.</p>
          <p className="mt-1 opacity-75">The visitor types their card details on Stripe's page, never on user.pet. This is a preview, so nothing is charged.</p>
        </div>
        <div className="rounded-xl p-4" style={{ background: hexA(MEMBER.text, 0.05) }}>
          <p className="text-xs opacity-60">Then they come back to the page and see</p>
          <p className="mt-1">{setup.thanks || "Thank you!"}</p>
        </div>
        <button type="button" onClick={onClose} className="text-xs underline underline-offset-2 opacity-70 hover:opacity-100">Start again</button>
      </div>
    );
  }

  return (
    <form className="mt-4 space-y-3 text-sm" onSubmit={(event) => { event.preventDefault(); if (valid) setSent(true); }} data-testid="donate-sheet">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Amount">
        {setup.amounts.map((value) => {
          const on = !custom && choice === value;
          return (
            <button key={value} type="button" aria-pressed={on} onClick={() => { setChoice(value); setCustom(""); }} className="h-9 min-w-14 rounded-lg px-3 font-semibold"
              style={on ? { background: MEMBER.accent, color: MEMBER.page } : { ...field }}>
              {short(value)}
            </button>
          );
        })}
        <label className="flex h-9 min-w-24 flex-1 items-center gap-1 rounded-lg px-3" style={field}>
          <span className="opacity-60">£</span>
          <input value={custom} onChange={(event) => setCustom(event.target.value.replace(/[^0-9.]/g, "").slice(0, 7))} inputMode="decimal" placeholder="Other" aria-label="Other amount in pounds" className="w-full min-w-0 bg-transparent outline-hidden placeholder:opacity-50" />
        </label>
      </div>
      {!valid && <p className="text-xs" style={{ color: "#ffb4a8" }} role="alert">Pick an amount {LIMITS_TEXT}.</p>}
      <input value={name} onChange={(event) => setName(event.target.value.slice(0, 40))} placeholder="Your name (optional)" aria-label="Your name" className="h-10 w-full rounded-lg px-3 outline-hidden placeholder:opacity-50" style={field} />
      <textarea value={message} onChange={(event) => setMessage(event.target.value.slice(0, 200))} placeholder="Say something (optional)" aria-label="Message" rows={2} className="w-full resize-none rounded-lg px-3 py-2 outline-hidden placeholder:opacity-50" style={field} />
      <label className="flex items-center gap-2.5">
        <input type="checkbox" checked={hidden} onChange={(event) => setHidden(event.target.checked)} style={{ accentColor: MEMBER.accent }} className="size-4" />
        Keep my name off the page
      </label>
      <label className="flex items-center gap-2.5">
        <input type="checkbox" checked={cover} onChange={(event) => setCover(event.target.checked)} style={{ accentColor: MEMBER.accent }} className="size-4" />
        Add {valid ? formatPounds(extra) : "the fees"} so {MEMBER.name} gets the full amount
      </label>
      {result && (
        <dl className="space-y-1 rounded-xl p-3 text-xs" style={{ background: hexA(MEMBER.text, 0.05) }}>
          <div className="flex justify-between"><dt className="opacity-70">You pay</dt><dd className="font-semibold tabular-nums">{formatPounds(result.charge)}</dd></div>
          <div className="flex justify-between"><dt className="opacity-70">{MEMBER.name} gets</dt><dd className="tabular-nums">{formatPounds(result.memberGets)}</dd></div>
        </dl>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={!valid} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl font-semibold disabled:opacity-50" style={{ background: MEMBER.accent, color: MEMBER.page }} data-testid="donate-continue">
          <Lock className="size-4" aria-hidden="true" />Continue to secure checkout
        </button>
        <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-xl" style={field}><X className="size-4" aria-hidden="true" /></button>
      </div>
    </form>
  );
}

function VisitorView({ setup, platformPercent }) {
  const body = useProfileFont("dmsans");
  const head = useProfileFont("unbounded");
  const [open, setOpen] = useState(false);
  const goal = toPence(setup.goalText);
  const progress = goal ? Math.min(100, Math.round((setup.raised / goal) * 100)) : 0;
  return (
    <section aria-label="What a visitor sees">
      <p className="mb-2 text-sm text-muted-foreground">What a visitor sees on {MEMBER.name}'s page</p>
      <div className="rounded-[28px] border border-line p-4" style={{ background: MEMBER.page, color: MEMBER.text, fontFamily: body || undefined }} data-testid="donation-visitor-view">
        <div className="rounded-[22px] p-5" style={{ background: MEMBER.card, border: `1px solid ${hexA(MEMBER.text, 0.1)}` }}>
          <div className="text-center">
            <img src={MEMBER.avatar} alt="" className="mx-auto size-20 rounded-2xl" />
            <p className="mt-3 text-2xl font-extrabold" style={{ fontFamily: head || undefined, color: MEMBER.accent }}>{MEMBER.name}</p>
            <p className="text-sm opacity-60">@{MEMBER.name}</p>
          </div>
          <div className="mt-5 rounded-2xl p-4" style={{ background: hexA(MEMBER.text, 0.05) }}>
            <p className="font-semibold">{setup.goalTitle || `Support ${MEMBER.name}`}</p>
            {setup.showTotal && goal > 0 && (
              <>
                <div className="mt-3 h-2 overflow-hidden rounded-full" style={{ background: hexA(MEMBER.text, 0.1) }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Raised so far">
                  <div className="h-full rounded-full" style={{ width: `${progress}%`, background: MEMBER.accent }} />
                </div>
                <p className="mt-2 text-xs tabular-nums opacity-70">{short(setup.raised)} of {short(goal)}</p>
              </>
            )}
            {open ? (
              <DonateSheet key={setup.amounts.join("-")} setup={setup} platformPercent={platformPercent} onClose={() => setOpen(false)} />
            ) : (
              <button type="button" onClick={() => setOpen(true)} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold" style={{ background: MEMBER.accent, color: MEMBER.page }} data-testid="donate-open">
                <Heart className="size-4" aria-hidden="true" />Support {MEMBER.name}
              </button>
            )}
            {setup.showSupporters && (
              <ul className="mt-4 space-y-2 text-xs">
                {SUPPORTERS.map((s) => (
                  <li key={s.id} className="flex gap-2">
                    <UserRound className="mt-0.5 size-3.5 shrink-0 opacity-50" aria-hidden="true" />
                    <span><span className="font-semibold">{s.name || "Someone"}</span>{s.message ? <span className="opacity-70"> · {s.message}</span> : <span className="opacity-50"> · sent support</span>}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function PreviewPart({ platformPercent }) {
  const [setup, setSetup] = useState({ goalTitle: "A new drawing tablet", goalText: "250", raised: 14250, amounts: [300, 500, 1000, 2500], thanks: "Thank you! This keeps the commissions coming.", showTotal: true, showSupporters: true });
  const set = (key) => (value) => setSetup((s) => ({ ...s, [key]: value }));
  const toggleAmount = (value) => setSetup((s) => {
    const has = s.amounts.includes(value);
    if (has && s.amounts.length === 1) return s;
    if (!has && s.amounts.length >= 4) return s;
    return { ...s, amounts: has ? s.amounts.filter((a) => a !== value) : [...s.amounts, value].sort((a, b) => a - b) };
  });
  const goalBad = setup.goalText && !toPence(setup.goalText);
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,23rem)] xl:items-start">
      <Section title="What the member sets up" desc="A Donations page in their dashboard. Everything here changes the page on the right, the same way the editor works.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="What it's for"><input className={inputCls} maxLength={60} value={setup.goalTitle} onChange={(e) => set("goalTitle")(e.target.value)} data-testid="donation-goal-title" /></Field>
          <Field label="Goal in pounds (optional)" hint={goalBad ? "Use a number, like 250." : undefined}><input className={inputCls} inputMode="decimal" value={setup.goalText} onChange={(e) => set("goalText")(e.target.value.replace(/[^0-9.]/g, "").slice(0, 7))} data-testid="donation-goal" /></Field>
        </div>
        <div className="mt-4">
          <p className="label">Suggested amounts <span className="text-faint">· up to four</span></p>
          <div className="mt-2 flex flex-wrap gap-2" data-testid="donation-amounts">
            {AMOUNT_OPTIONS.map((value) => {
              const on = setup.amounts.includes(value);
              return <button key={value} type="button" aria-pressed={on} onClick={() => toggleAmount(value)} className={`h-9 rounded-md border px-3 text-sm tabular-nums ${on ? "border-primary bg-primary/10 text-foreground" : "border-line text-muted-foreground hover:border-line-strong hover:text-foreground"}`}>{short(value)}</button>;
            })}
          </div>
          <p className="mt-2 text-xs text-faint">Visitors can also type their own amount, {LIMITS_TEXT}.</p>
        </div>
        <div className="mt-4">
          <Field label="Thank-you message" hint={`${setup.thanks.length}/140`}><textarea className={`${inputCls} min-h-20`} maxLength={140} value={setup.thanks} onChange={(e) => set("thanks")(e.target.value)} /></Field>
        </div>
        <div className="mt-2">
          <ToggleRow label="Show the total raised" checked={setup.showTotal} onChange={set("showTotal")} testid="donation-show-total" />
          <ToggleRow label="Show recent supporters" hint="Supporters can always keep their name off the page." checked={setup.showSupporters} onChange={set("showSupporters")} testid="donation-show-supporters" />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-md border border-line bg-surface-sunken p-4">
          <Landmark className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-foreground">Payouts</p>
            <p className="mt-0.5 text-sm text-muted-foreground">Members add their bank through Stripe's own sign-up. Stripe checks who they are; user.pet never sees their ID or bank details.</p>
          </div>
          <button type="button" disabled className={btnCls} title="Not live yet">Connect with Stripe</button>
        </div>
      </Section>
      <VisitorView setup={setup} platformPercent={platformPercent} />
    </div>
  );
}

// ── How it works ────────────────────────────────────────────────

const FLOW = [
  [UserRound, "The member", "Turns donations on and connects payouts through Stripe's own sign-up. Members must be 18 or over to receive money."],
  [Heart, "A visitor", "Taps Support on the page, picks an amount and can add a name and a message."],
  [CreditCard, "Stripe", "Takes the payment on its own checkout page. Card details never reach user.pet."],
  [HandCoins, "user.pet", "Stripe moves the money to the member's Stripe account straight away, minus our fee. Our webhook records the donation once Stripe confirms it."],
  [Banknote, "The member", "Gets paid out to their bank on Stripe's schedule, and sees every donation and message in their dashboard."],
];
const DUTIES = [
  ["Card details", "Stripe. They never touch user.pet."],
  ["ID and bank checks", "Stripe, during the member's sign-up."],
  ["Payouts", "Stripe, to the member's bank."],
  ["Refunds", "We issue them, and take the money back from the member's Stripe account."],
  ["Chargebacks", `Stripe takes the amount and a ${short(DISPUTE_FEE)} fee from user.pet first; we recover the amount from the member.`],
  ["Tax on what members receive", "The member."],
];
const STORE = [
  ["donationAccounts/{uid}", "Stripe account id and whether it can be paid", "The member and staff"],
  ["donationPages/{uid}", "On or off, goal, suggested amounts, thank-you message", "Everyone, when switched on"],
  ["donations/{id}", "Amount, fees, status, supporter name and message", "The member and staff"],
  ["donationTotals/{uid}", "Total raised and recent supporters who chose to be shown", "Everyone"],
  ["stripeEvents/{id}", "Every Stripe event we've handled, so nothing counts twice", "Server only"],
];

function HowPart() {
  return (
    <div className="grid gap-6">
      <Section title="From a tap to a payout">
        <ol className="divide-y divide-line">
          {FLOW.map(([Icon, who, text], index) => (
            <li key={index} className="flex gap-4 py-4 first:pt-0 last:pb-0">
              <span className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-surface-sunken"><Icon className="size-4 text-muted-foreground" aria-hidden="true" /></span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">{who}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Who handles what">
          <dl className="divide-y divide-line">
            {DUTIES.map(([what, who]) => (
              <div key={what} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <dt className="text-sm text-foreground">{what}</dt>
                <dd className="text-sm text-muted-foreground">{who}</dd>
              </div>
            ))}
          </dl>
        </Section>
        <Section title="Why this setup">
          <div className="space-y-3 text-sm text-muted-foreground">
            <p><span className="text-foreground">Stripe-hosted member accounts.</span> Members sign up and see their payouts in Stripe's simple dashboard, so we never handle ID checks or bank details.</p>
            <p><span className="text-foreground">Destination charges.</span> The payment runs through user.pet's Stripe account and moves to the member straight away. We set the fee in one place and can refund from Modview.</p>
            <p><span className="text-foreground">The catch.</span> Refunds and chargebacks land on user.pet first. So: sensible limits, a short payout delay, Stripe's fraud checks on, and members 18 and over.</p>
            <p><span className="text-foreground">Not chosen:</span> making each member the seller. They'd handle their own refunds and chargebacks, but every member would need a full Stripe account.</p>
          </div>
        </Section>
      </div>
      <Section title="What we'd store" desc="All writes come from the server. Nobody can create or change a donation from the browser.">
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="text-xs text-faint"><tr><th className="px-1 pb-2 font-normal">Where</th><th className="px-1 pb-2 font-normal">What</th><th className="px-1 pb-2 font-normal">Who can read it</th></tr></thead>
            <tbody className="divide-y divide-line">
              {STORE.map(([where, what, who]) => (
                <tr key={where}><td className="px-1 py-2.5 font-mono text-xs text-foreground">{where}</td><td className="px-1 py-2.5 text-muted-foreground">{what}</td><td className="px-1 py-2.5 text-muted-foreground">{who}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

// ── Fees ────────────────────────────────────────────────────────

const Line = ({ label, value, strong, tone = "" }) => (
  <div className="flex items-baseline justify-between gap-4 py-2.5">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className={`tabular-nums ${strong ? "font-figure text-2xl text-foreground" : `text-sm ${tone || "text-foreground"}`}`}>{value}</dd>
  </div>
);

function FeesPart({ platformPercent, setPlatformPercent }) {
  const [amountText, setAmountText] = useState("5");
  const [region, setRegion] = useState("uk");
  const [cover, setCover] = useState(false);
  const [members, setMembers] = useState(20);
  const [perMember, setPerMember] = useState(6);
  const [averageText, setAverageText] = useState("5");
  const [payouts, setPayouts] = useState(4);
  const amount = toPence(amountText);
  const valid = inLimits(amount);
  const result = valid ? donationBreakdown({ amount, region, platformPercent, coverFees: cover }) : null;

  const month = useMemo(() => {
    const average = toPence(averageText);
    if (!inLimits(average) || !members || !perMember) return null;
    const one = donationBreakdown({ amount: average, region: "uk", platformPercent });
    const memberTotal = one.memberGets * perMember;
    const perPayout = Math.floor(memberTotal / payouts);
    const kept = one.platformCut * perMember * members;
    const connect = members * (CONNECT_COSTS.activeAccountMonthly + payouts * payoutCost(perPayout));
    return { kept, connect, net: kept - connect, donations: perMember * members };
  }, [averageText, members, perMember, payouts, platformPercent]);

  const examples = [300, 500, 1000, 2500].map((value) => ({ value, ...donationBreakdown({ amount: value, region: "uk", platformPercent }) }));

  return (
    <div className="grid gap-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Section title="One donation" desc="Stripe's fee comes out of the platform's share on these payments, so our fee covers it.">
          <div className="grid gap-4">
            <Field label="Amount in pounds" hint={valid ? undefined : `Use an amount ${LIMITS_TEXT}.`}>
              <input className={inputCls} inputMode="decimal" value={amountText} onChange={(e) => setAmountText(e.target.value.replace(/[^0-9.]/g, "").slice(0, 7))} data-testid="fee-amount" />
            </Field>
            <div>
              <p className="label">Card</p>
              <div className="mt-2"><ChoiceChips testid="fee-region" value={region} options={Object.entries(CARD_RATES).map(([id, rate]) => [id, `${rate.label} · ${rate.percent}% + ${rate.fixed}p`])} onChange={setRegion} /></div>
            </div>
            <SliderRow testid="fee-platform" label="Our cut" value={platformPercent} min={0} max={10} step={0.5} unit="%" onChange={setPlatformPercent} />
            <ToggleRow label="The visitor covers the fees" checked={cover} onChange={setCover} testid="fee-cover" />
          </div>
          {result && (
            <dl className="mt-4 divide-y divide-line border-t border-line" data-testid="fee-result">
              <Line label="Visitor pays" value={formatPounds(result.charge)} />
              <Line label="Stripe's card fee" value={`−${formatPounds(result.stripeFee)}`} tone="text-muted-foreground" />
              <Line label={`user.pet keeps (${platformPercent}%)`} value={`−${formatPounds(result.platformCut)}`} tone="text-muted-foreground" />
              <Line label={`${MEMBER.name} gets`} value={formatPounds(result.memberGets)} strong />
            </dl>
          )}
        </Section>
        <Section title="A month of donations" desc="What we keep after Stripe Connect's own costs: £2 for each member paid that month, plus 0.25% + 10p for every payout.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Members who get paid"><input className={inputCls} inputMode="numeric" value={members} onChange={(e) => setMembers(Math.min(100000, Number(e.target.value.replace(/\D/g, "")) || 0))} /></Field>
            <Field label="Donations each"><input className={inputCls} inputMode="numeric" value={perMember} onChange={(e) => setPerMember(Math.min(10000, Number(e.target.value.replace(/\D/g, "")) || 0))} /></Field>
            <Field label="Average donation (£)"><input className={inputCls} inputMode="decimal" value={averageText} onChange={(e) => setAverageText(e.target.value.replace(/[^0-9.]/g, "").slice(0, 7))} /></Field>
            <Field label="Payouts per member"><select className={inputCls} value={payouts} onChange={(e) => setPayouts(Number(e.target.value))}><option value={1}>1 (monthly)</option><option value={4}>4 (weekly)</option><option value={20}>20 (every working day)</option></select></Field>
          </div>
          {month ? (
            <dl className="mt-4 divide-y divide-line border-t border-line" data-testid="fee-month">
              <Line label={`Our cut from ${month.donations.toLocaleString("en-GB")} donations`} value={formatPounds(month.kept)} />
              <Line label="Stripe Connect costs" value={`−${formatPounds(month.connect)}`} tone="text-muted-foreground" />
              <Line label="What's left" value={formatPounds(month.net)} strong />
            </dl>
          ) : <p className="mt-4 text-sm text-muted-foreground">Fill in all four to see a month, with an average {LIMITS_TEXT}.</p>}
          {month && month.net < 0 && <p className="mt-3 flex gap-2 text-sm text-warning" role="status"><CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />At this cut, Connect's costs are bigger than what we keep. Small, frequent payouts cost the most.</p>}
        </Section>
      </div>
      <Section title="Common amounts" desc={`A UK card, the visitor not covering fees, and a ${platformPercent}% cut.`}>
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm tabular-nums">
            <thead className="text-xs text-faint"><tr><th className="px-1 pb-2 font-normal">Donation</th><th className="px-1 pb-2 font-normal">Stripe's fee</th><th className="px-1 pb-2 font-normal">Our cut</th><th className="px-1 pb-2 font-normal">Member gets</th></tr></thead>
            <tbody className="divide-y divide-line">
              {examples.map((row) => (
                <tr key={row.value}><td className="px-1 py-2.5 text-foreground">{short(row.value)}</td><td className="px-1 py-2.5 text-muted-foreground">{formatPounds(row.stripeFee)}</td><td className="px-1 py-2.5 text-muted-foreground">{formatPounds(row.platformCut)}</td><td className="px-1 py-2.5 text-foreground">{formatPounds(row.memberGets)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-faint">
          Stripe's published UK prices, checked 17 November 2026:{" "}
          <a href="https://stripe.com/gb/pricing" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">card fees</a> and{" "}
          <a href="https://stripe.com/gb/connect/pricing" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">Connect</a>. Check them again before launch.
        </p>
      </Section>
    </div>
  );
}

// ── Staff tools ─────────────────────────────────────────────────

const LEDGER = [
  { id: "d1", when: "Today, 21:14", member: "mika", amount: 500, status: "paid", supporter: "Ana", message: "Love the new tiles!" },
  { id: "d2", when: "Today, 19:02", member: "mika", amount: 2500, status: "paid", supporter: "", message: "" },
  { id: "d3", when: "Yesterday", member: "sol", amount: 300, status: "refunded", supporter: "Kit", message: "Sent this to the wrong page, sorry" },
  { id: "d4", when: "Monday", member: "juniper", amount: 10000, status: "disputed", supporter: "J", message: "" },
  { id: "d5", when: "Sunday", member: "sol", amount: 1000, status: "hidden", supporter: "freegiftz", message: "Message hidden by a moderator" },
];
const STATUS = {
  paid: ["Paid", "text-success"],
  refunded: ["Refunded", "text-muted-foreground"],
  disputed: ["Chargeback", "text-danger"],
  hidden: ["Message hidden", "text-warning"],
};
const ROLES = [["support_agent", "Support agent"], ["moderator", "Moderator"], ["support_admin", "Support admin"], ["owner", "Owner"]];
const POWERS = [
  ["See donations and messages", ["support_agent", "moderator", "support_admin", "owner"]],
  ["Hide a message", ["moderator", "support_admin", "owner"]],
  ["Turn donations off for a member", ["moderator", "support_admin", "owner"]],
  ["Refund a donation", ["support_admin", "owner"]],
  ["Hold a member's payouts", ["owner"]],
];
const offTitle = "Works once donations are live";
const offCls = `${ghostCls} h-8 px-2.5 text-xs disabled:cursor-not-allowed`;

function ToolsPart({ role }) {
  return (
    <div className="grid gap-6">
      <Section title="Donations" desc="Sample data. The buttons are switched off in this preview; when live, every action is logged in Activity.">
        <ul className="divide-y divide-line" data-testid="donation-ledger">
          {LEDGER.map((row) => {
            const [label, tone] = STATUS[row.status];
            return (
              <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-foreground"><span className="tabular-nums">{formatPounds(row.amount)}</span> to @{row.member} <span className={`ml-2 text-xs ${tone}`}>{label}</span></p>
                  <p className="mt-0.5 truncate text-xs text-faint">{row.when} · from {row.supporter || "someone who kept their name private"}{row.message ? ` · “${row.message}”` : ""}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {row.message && row.status !== "hidden" && <button type="button" disabled title={offTitle} className={offCls}><EyeOff className="size-3.5" aria-hidden="true" />Hide message</button>}
                  {row.status === "paid" && <button type="button" disabled title={offTitle} className={offCls}><Undo2 className="size-3.5" aria-hidden="true" />Refund</button>}
                  <button type="button" disabled title={offTitle} className={offCls}><CirclePause className="size-3.5" aria-hidden="true" />Hold payouts</button>
                </div>
              </li>
            );
          })}
        </ul>
      </Section>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="When a chargeback comes in" desc="Sample: a £100.00 donation to @juniper.">
          <ol className="space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-3"><CircleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" /><span>Stripe takes {formatPounds(10000)} and its {short(DISPUTE_FEE)} dispute fee from user.pet's balance, and tells us by webhook.</span></li>
            <li className="flex gap-3"><Undo2 className="mt-0.5 size-4 shrink-0 text-faint" aria-hidden="true" /><span>We take the {formatPounds(10000)} back from juniper's Stripe account and pause their payouts while we look.</span></li>
            <li className="flex gap-3"><Receipt className="mt-0.5 size-4 shrink-0 text-faint" aria-hidden="true" /><span>If it looks genuine, we send evidence through Stripe before its deadline. Responding costs another {short(DISPUTE_FEE)}, which Stripe refunds if we win.</span></li>
            <li className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /><span>If we win, the money goes back to juniper. If not, the member stays charged and we check their other donations.</span></li>
          </ol>
        </Section>
        <Section title="Who can do what" desc={`Proposed. You're ${ROLES.find(([id]) => id === role)?.[1] || "staff"}.`}>
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[30rem] text-left text-sm" data-testid="donation-roles">
              <thead className="text-xs text-faint">
                <tr><th className="px-1 pb-2 font-normal"><span className="sr-only">Action</span></th>{ROLES.map(([id, label]) => <th key={id} className={`px-1 pb-2 text-center font-normal ${id === role ? "text-foreground" : ""}`}>{label}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-line">
                {POWERS.map(([power, who]) => (
                  <tr key={power}>
                    <td className="px-1 py-2.5 text-muted-foreground">{power}</td>
                    {ROLES.map(([id]) => <td key={id} className={`px-1 py-2.5 text-center ${id === role ? "bg-surface-raised" : ""}`}>{who.includes(id) ? <Check className="mx-auto size-4 text-success" aria-label="Yes" /> : <span className="text-faint" aria-label="No">–</span>}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
    </div>
  );
}

// ── Before launch ───────────────────────────────────────────────

const CHECKLIST = [
  ["The owner", [
    ["Create user.pet's Stripe account with the business details, and turn on Connect.", false],
    ["Fill in Connect's platform profile. Stripe treats creator tips as a restricted business, so expect extra checks before going live.", false],
    ["Put Stripe's test keys in Vercel (never in chat or in the code). Building starts in test mode.", false],
    [`Decide our cut, the limits (suggested ${LIMITS_TEXT}) and who can receive: we suggest UK members aged 18+ first.`, false],
  ]],
  ["Building it", [
    ["Fee maths and this preview.", true],
    ["Member setup: Stripe's sign-up for payouts, plus goal, amounts and thank-you message.", false],
    ["Checkout on Stripe's own page, with our fee set on each payment.", false],
    ["Webhooks that record each donation once, and handle refunds, chargebacks and account changes.", false],
    ["Firestore rules: private records, public totals only, and no writes from the browser.", false],
    ["Rate limits on checkout, a filter for links and slurs in messages, and a way to report a message.", false],
    ["The Staff tools above, wired up and logged in Activity.", false],
  ]],
  ["Rules and words", [
    ["Terms: donations are gifts to the member, not to charity, with no rewards promised. Refunds only for mistakes or fraud.", false],
    ["Privacy: what we keep (amount, name if given, message) and that Stripe handles cards.", false],
    ["Tax: members handle their own. Ask an accountant whether HMRC's reporting rules for platforms apply to us.", false],
    ["Shops stay paused. They're a separate project.", false],
  ]],
];

function LaunchPart() {
  const done = CHECKLIST.flatMap(([, items]) => items).filter(([, isDone]) => isDone).length;
  const total = CHECKLIST.flatMap(([, items]) => items).length;
  return (
    <div className="grid gap-6">
      <p className="text-sm text-muted-foreground"><span className="tabular-nums text-foreground">{done} of {total}</span> done. Nothing goes live until the owner says so.</p>
      <div className="grid gap-6 lg:grid-cols-3">
        {CHECKLIST.map(([group, items]) => (
          <Section key={group} title={group}>
            <ul className="space-y-3">
              {items.map(([item, isDone]) => (
                <li key={item} className="flex gap-3 text-sm">
                  <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border ${isDone ? "border-success bg-success/15 text-success" : "border-line-strong"}`} aria-label={isDone ? "Done" : "To do"}>{isDone && <Check className="size-3" aria-hidden="true" />}</span>
                  <span className={isDone ? "text-muted-foreground line-through decoration-faint" : "text-muted-foreground"}>{item}</span>
                </li>
              ))}
            </ul>
          </Section>
        ))}
      </div>
      <p className="flex items-center gap-2 text-xs text-faint">
        Stripe guides: <a href="https://docs.stripe.com/connect/destination-charges" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground">destination charges<ArrowUpRight className="size-3" aria-hidden="true" /></a>
        <a href="https://docs.stripe.com/connect/marketplace/tasks/refunds-disputes" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground">refunds and disputes<ArrowUpRight className="size-3" aria-hidden="true" /></a>
      </p>
    </div>
  );
}

export default function DonationsPreview({ role }) {
  const [part, setPart] = useState("preview");
  const [platformPercent, setPlatformPercent] = useState(5);
  return (
    <div className="space-y-6" data-testid="modview-donations">
      <div className="panel flex items-start gap-3 p-4">
        <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <div className="text-sm">
          <p className="text-foreground">Staff only, and not live.</p>
          <p className="mt-0.5 text-muted-foreground">Nothing here takes money or talks to Stripe. It shows how donations would work, so we can agree on it before building the real thing.</p>
        </div>
      </div>
      <Tabs value={part} onValueChange={setPart}>
        <TabsList aria-label="Donations" className="max-w-full overflow-x-auto">
          {PARTS.map(([id, label, Icon]) => <TabsTrigger key={id} value={id} data-testid={`donations-part-${id}`}><Icon aria-hidden="true" />{label}</TabsTrigger>)}
        </TabsList>
      </Tabs>
      {part === "preview" && <PreviewPart platformPercent={platformPercent} />}
      {part === "how" && <HowPart />}
      {part === "fees" && <FeesPart platformPercent={platformPercent} setPlatformPercent={setPlatformPercent} />}
      {part === "tools" && <ToolsPart role={role} />}
      {part === "launch" && <LaunchPart />}
    </div>
  );
}
