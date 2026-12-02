import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, Coffee, Gift, Heart, Link2, Loader2, Share2, Sparkles } from "lucide-react";
import { Avatar } from "./ProfileBits";
import { hexA } from "./Widgets";
import { useProfileFont } from "../lib/profileFonts";
import { DONATE_CURRENCIES, MAX_AMOUNT, MAX_MESSAGE, MAX_NAME, donatePageUrl, donationsOpen, formatAmount, isDonateHost, paypalLink, sanitizeDonate, validGift } from "../../shared/donate.js";

/*
 * The donation page and the profile's donate button. Part of the public
 * renderer: drawn in the profile's own colours, font, picture and background,
 * never site tokens. See styles/donate.css.
 *
 * Laid out like a fundraiser: title, a big photo, who's running it and the
 * story on the left; a side panel with progress, Donate and Share that stays
 * in view. On a narrow screen (or the phone preview) it's one column with
 * the panel straight after the photo.
 */

const ICONS = { heart: Heart, coffee: Coffee, gift: Gift, sparkles: Sparkles };

// Black or white text, whichever reads better on a colour.
export const inkOn = (hex) => {
  const h = String(hex || "#000000").replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? "#111111" : "#ffffff";
};

// The owner's profile, from a donation page (donate.user.pet → user.pet).
const profileHref = (username) => {
  if (typeof window === "undefined") return `/${username}`;
  const { protocol, hostname, port } = window.location;
  if (isDonateHost(hostname)) return `${protocol}//${hostname.replace(/^donate\./, "")}${port ? `:${port}` : ""}/${username}`;
  return `/${username}`;
};

// The full address of a donation page, for sharing.
export const donateShareUrl = (username) => {
  const url = donatePageUrl(username);
  return url.startsWith("http") || typeof window === "undefined" ? url : `${window.location.origin}${url}`;
};

// The background behind a donation page: always the profile's own. Extra
// pages never stack under it, and a password-protected profile lends nothing
// but its colour.
export function donateScene(profile) {
  const locked = profile.entry?.mode === "password" && Boolean(profile.entry?.passwordHash);
  if (!locked) return { ...profile, pages: [] };
  return { ...profile, pages: [], media: { ...profile.media, background: { ...profile.media.background, src: "", type: "" } }, effects: { ...profile.effects, background: "none" } };
}

export function donateVars(p) {
  const d = sanitizeDonate(p.donate);
  const c = p.card || {};
  const accent = d.look.accent || c.accent || "#ff3d8b";
  const text = c.textColor || "#ffffff";
  const ink = c.cardColor || "#141218";
  return {
    "--dn-text": text,
    "--dn-muted": hexA(text, 0.72),
    "--dn-faint": hexA(text, 0.5),
    "--dn-line": hexA(text, 0.14),
    "--dn-field": hexA(text, 0.06),
    "--dn-accent": accent,
    "--dn-accent-soft": hexA(accent, 0.18),
    "--dn-on-accent": inkOn(accent),
    // Readable over any background, even when the profile card is see-through.
    "--dn-surface": hexA(ink, Math.max(0.8, Number(c.alpha ?? 0.6))),
    "--dn-blur": `${Math.max(8, Number(c.blur ?? 14))}px`,
    "--dn-radius": `${Math.min(28, Number(c.radius ?? 20))}px`,
    "--dn-radius-in": `${Math.max(6, Math.round(Math.min(28, Number(c.radius ?? 20)) * 0.55))}px`,
  };
}

// How far along a goal is, 0 to 100.
export const goalShare = (raised, target) => (target > 0 ? Math.min(100, Math.round((raised / target) * 100)) : 0);

// PayPal's own checkout script, loaded once per page.
const sdkPromises = new Map();
function loadPaypal(clientId, currency) {
  const key = `${clientId}:${currency}`;
  if (!sdkPromises.has(key)) {
    sdkPromises.set(key, new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://www.paypal.com/sdk/js?${new URLSearchParams({ "client-id": clientId, currency, intent: "capture", components: "buttons", "enable-funding": "card", "disable-funding": "paylater,venmo,credit" })}`;
      script.async = true;
      script.onload = () => (window.paypal ? resolve(window.paypal) : reject(new Error("PayPal didn't load.")));
      script.onerror = () => { sdkPromises.delete(key); reject(new Error("PayPal didn't load. Check your connection.")); };
      document.head.appendChild(script);
    }));
  }
  return sdkPromises.get(key);
}

// PayPal's buttons (PayPal, and debit or credit card in a form right here).
function PaypalButtons({ live, currency, username, amountRef, extrasRef, onDone }) {
  const box = useRef(null);
  const [state, setState] = useState({ busy: true, error: "" });
  useEffect(() => {
    let buttons;
    let gone = false;
    loadPaypal(live.clientId, currency).then((paypal) => {
      if (gone || !box.current) return;
      buttons = paypal.Buttons({
        style: { layout: "vertical", shape: "rect", color: "gold", label: "paypal", height: 46 },
        createOrder: async () => {
          if (!validGift(amountRef.current)) throw new Error("Pick an amount first.");
          const response = await fetch("/api/donate?action=order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, amount: amountRef.current }) });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || "Couldn't start the payment.");
          return result.id;
        },
        onApprove: async ({ orderID }) => {
          const response = await fetch("/api/donate?action=capture", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: orderID, username, ...extrasRef.current }) });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || "PayPal didn't finish the payment.");
          onDone(result.status);
        },
        onError: (error) => setState({ busy: false, error: error?.message || "Something went wrong with PayPal. Try again." }),
      });
      buttons.render(box.current).then(() => !gone && setState({ busy: false, error: "" }));
    }).catch((error) => !gone && setState({ busy: false, error: error.message }));
    return () => { gone = true; buttons?.close?.().catch?.(() => {}); };
  }, [live.clientId, currency, username, amountRef, extrasRef, onDone]);
  return (
    <div className="dn-paypal" data-testid="donate-paypal-buttons">
      {state.busy && <p className="dn-note dn-center"><Loader2 className="dn-spin" aria-hidden="true" /> Loading PayPal…</p>}
      <div ref={box} />
      {state.error && <p className="dn-error" role="alert">{state.error}</p>}
    </div>
  );
}

const ago = (at) => {
  const minutes = Math.max(0, Math.round((Date.now() - Number(at || 0)) / 60000));
  if (!at) return "";
  if (minutes < 60) return minutes <= 1 ? "just now" : `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days} d ago` : new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

const Mark = ({ name }) => <span className="dn-mark" aria-hidden="true">{(name || "S").charAt(0).toUpperCase()}</span>;

function ShareButton({ username, className = "dn-ghost" }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = donateShareUrl(username);
    try {
      if (navigator.share) {
        await navigator.share({ url });
        return;
      }
    } catch (error) {
      if (error?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* nothing to do */ }
  };
  return (
    <button type="button" className={className} onClick={share} data-testid="donate-share">
      {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
      {copied ? "Link copied" : "Share"}
    </button>
  );
}

/*
 * Picking an amount, an optional note, then PayPal. Lives inside the side
 * panel once someone presses Donate.
 */
function GiveForm({ d, p, live, preview, display, onDone, onBack }) {
  const [pick, setPick] = useState(d.amounts[1] ?? d.amounts[0] ?? 5);
  const [custom, setCustom] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [hideAmount, setHideAmount] = useState(false);
  const typed = Number(custom);
  const chosen = custom ? (Number.isFinite(typed) ? Math.min(MAX_AMOUNT, Math.round(typed * 100) / 100) : 0) : pick;
  const valid = validGift(chosen);
  const amountRef = useRef(chosen);
  amountRef.current = chosen;
  const extrasRef = useRef({});
  extrasRef.current = { name, message, hideAmount };
  const doneRef = useRef(onDone);
  const connected = Boolean(live?.connected && live?.clientId);
  const fallback = !connected && d.paypal ? paypalLink(d.paypal, valid ? chosen : 0, d.currency) : "";

  return (
    <div className="dn-give" data-testid="donate-form">
      <button type="button" className="dn-back" onClick={onBack}><ArrowLeft aria-hidden="true" /> Back</button>
      <div className="dn-step">
        <p className="dn-label">How much?</p>
        {d.amounts.length > 0 && (
          <div className="dn-amounts" role="group" aria-label="Amount" style={{ gridTemplateColumns: `repeat(${d.amounts.length}, minmax(0, 1fr))` }}>
            {d.amounts.map((value) => (
              <button key={value} type="button" className="dn-amount" aria-pressed={!custom && pick === value} onClick={() => { setPick(value); setCustom(""); }} data-testid={`donate-amount-${value}`}>
                {formatAmount(value, d.currency)}
              </button>
            ))}
          </div>
        )}
        {d.customAmount && (
          <label className="dn-field dn-custom">
            <span aria-hidden="true">{DONATE_CURRENCIES[d.currency]}</span>
            <input inputMode="decimal" placeholder="Other amount" value={custom} aria-label="Other amount" data-testid="donate-custom" onChange={(event) => setCustom(event.target.value.replace(/[^0-9.]/g, "").slice(0, 8))} />
          </label>
        )}
      </div>
      {(connected || preview) && d.askMessage && (
        <div className="dn-step">
          <p className="dn-label">Leave a note (optional)</p>
          <input className="dn-field" value={name} maxLength={MAX_NAME} onChange={(event) => setName(event.target.value)} placeholder="Your name" aria-label="Your name" data-testid="donate-name" />
          <textarea className="dn-field dn-message" value={message} maxLength={MAX_MESSAGE} onChange={(event) => setMessage(event.target.value)} placeholder={`Something for ${display}`} aria-label="Message" data-testid="donate-message" />
          <label className="dn-check"><input type="checkbox" checked={hideAmount} onChange={(event) => setHideAmount(event.target.checked)} /> Hide how much I gave</label>
        </div>
      )}
      {preview ? (
        <div className="dn-paypal-mock" aria-hidden="true">
          <span className="dn-mock-pp">PayPal</span>
          <span className="dn-mock-card">Debit or credit card</span>
        </div>
      ) : connected ? (
        <>
          {!valid && <p className="dn-error">Pick an amount from 1 to {MAX_AMOUNT.toLocaleString("en-GB")}.</p>}
          {/* Stays mounted while the amount changes, so PayPal doesn't reload. */}
          <PaypalButtons live={live} currency={d.currency} username={p.username} amountRef={amountRef} extrasRef={extrasRef} onDone={doneRef.current} />
        </>
      ) : (
        <a className="dn-pay" href={valid ? fallback : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!valid} data-testid="donate-pay">
          Give {valid ? formatAmount(chosen, d.currency) : ""} on PayPal <ArrowUpRight aria-hidden="true" />
        </a>
      )}
      <p className="dn-note">Paid through PayPal, straight to {display}. user.pet never sees your card or holds the money.</p>
    </div>
  );
}

/*
 * The page. `live` comes from our server: whether PayPal is connected, totals
 * and recent supporters. Without a connection it falls back to the owner's
 * PayPal.me link, if they set one. `preview` is the editor's copy: PayPal is
 * drawn, not loaded. `start` opens straight on the amount picker.
 */
export function DonateView({ p, live = null, preview = false, start = "page" }) {
  const d = sanitizeDonate(p.donate);
  const [mode, setMode] = useState(start); // page | give | done
  const [doneStatus, setDoneStatus] = useState("");
  const panel = useRef(null);
  const font = useProfileFont(p.card?.font || "", p.card?.customFontUrl || "");
  const headline = useProfileFont(p.card?.nameFont || p.card?.font || "", p.card?.customFontUrl || "");
  const display = p.displayName || p.username;
  const connected = Boolean(live?.connected && live?.clientId);
  const open = donationsOpen(d) && (connected || Boolean(d.paypal));
  const raised = (live?.raised || 0) + d.goal.raised;
  const count = live?.count || 0;
  const supporters = d.showSupporters ? (live?.supporters || []) : [];
  const notes = supporters.filter((entry) => entry.message);
  const showGoal = d.goal.enabled;
  const share = goalShare(raised, d.goal.target);
  const style = { ...donateVars(p), ...(font ? { "--dn-font": font } : {}), ...(headline ? { "--dn-headline": headline } : {}) };

  useEffect(() => { setMode(start); }, [start]);
  const go = (next) => {
    setMode(next);
    if (!preview) requestAnimationFrame(() => panel.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" }));
  };
  const finished = (status) => { setDoneStatus(status || "completed"); go("done"); };

  return (
    <div className="dn" style={style} data-testid="donate-view" data-kind={d.kind}>
      <div className="dn-layout">
        <section className="dn-head dn-surface">
          <div className="dn-cover" data-empty={d.look.cover ? undefined : ""}>
            {d.look.cover ? <img src={d.look.cover} alt="" /> : <Avatar media={p.media.avatar} name={display} size={96} />}
          </div>
          <div className="dn-head-body">
            <h1 className="dn-title">{d.title || `Support ${display}`}</h1>
            <div className="dn-who">
              <Avatar media={p.media.avatar} name={display} size={40} />
              <p className="min-w-0">
                <span className="dn-who-name">{display}</span>
                <span className="dn-who-handle">@{p.username} · <a href={profileHref(p.username)}>See their page</a></span>
              </p>
            </div>
          </div>
        </section>

        <aside className="dn-side dn-surface" ref={panel} data-testid="donate-panel">
          {mode === "give" && (open || preview) ? (
            <GiveForm d={d} p={p} live={live} preview={preview} display={display} onDone={finished} onBack={() => go("page")} />
          ) : mode === "done" ? (
            <div className="dn-done" role="status" data-testid="donate-done">
              <Heart aria-hidden="true" />
              <p className="dn-done-title">{d.thanks || "Thank you!"}</p>
              <p className="dn-note">{doneStatus === "pending" ? `PayPal is still checking the payment. It'll reach ${display} once it clears.` : `Your gift went straight to ${display} through PayPal.`}</p>
              <ShareButton username={p.username} className="dn-ghost" />
              <button type="button" className="dn-link" onClick={() => go("give")}>Give again</button>
            </div>
          ) : (
            <>
              <div className="dn-total">
                {d.kind === "tips" && !showGoal ? (
                  <p><strong>{count}</strong> {count === 1 ? "tip" : "tips"} so far</p>
                ) : (
                  <p><strong>{formatAmount(raised, d.currency)}</strong> {showGoal ? `raised of ${formatAmount(d.goal.target, d.currency)}` : "raised"}</p>
                )}
                {showGoal && (
                  <div className="dn-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={share} aria-label={`${share}% of the goal`} data-testid="donate-goal">
                    <div style={{ width: `${share}%` }} />
                  </div>
                )}
                <p className="dn-total-sub">
                  {count ? `${count} ${count === 1 ? "supporter" : "supporters"}` : "Be the first to give"}
                  {showGoal && d.goal.label ? ` · ${d.goal.label}` : ""}
                </p>
              </div>
              {open || preview ? (
                <div className="dn-actions">
                  <button type="button" className="dn-pay" onClick={() => go("give")} data-testid="donate-open">
                    <Heart aria-hidden="true" /> Donate
                  </button>
                  <ShareButton username={p.username} />
                </div>
              ) : (
                <p className="dn-closed" data-testid="donate-closed">{display} isn't taking donations right now.</p>
              )}
              {supporters.length > 0 && (
                <ul className="dn-recent" data-testid="donate-supporters">
                  {supporters.slice(0, 4).map((entry, index) => (
                    <li key={`${entry.at}-${index}`}>
                      <Mark name={entry.name} />
                      <p className="min-w-0">
                        <span className="dn-recent-name">{entry.name}</span>
                        <span className="dn-recent-meta">{entry.amount ? formatAmount(entry.amount, entry.currency || d.currency) : "Gift"}{entry.at ? ` · ${ago(entry.at)}` : ""}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <p className="dn-note dn-safe">Gifts go straight to {display}'s PayPal.</p>
            </>
          )}
        </aside>

        <section className="dn-body dn-surface">
          {d.story ? (
            <div>
              <h2 className="dn-h2">About this</h2>
              <p className="dn-story">{d.story}</p>
            </div>
          ) : (
            <p className="dn-story">{display} hasn't written anything here yet.</p>
          )}
          {d.showSupporters && (
            <div className="dn-words" data-testid="donate-words">
              <h2 className="dn-h2">Notes from supporters {notes.length > 0 && <span>({notes.length})</span>}</h2>
              {notes.length ? (
                <ul>
                  {notes.map((entry, index) => (
                    <li key={`${entry.at}-${index}`}>
                      <Mark name={entry.name} />
                      <div className="min-w-0">
                        <p className="dn-recent-name">{entry.name}<span className="dn-recent-meta">{entry.amount ? ` · ${formatAmount(entry.amount, entry.currency || d.currency)}` : ""}{entry.at ? ` · ${ago(entry.at)}` : ""}</span></p>
                        <p className="dn-words-msg">{entry.message}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="dn-note">Notes people leave with a gift show up here.</p>
              )}
            </div>
          )}
          <div className="dn-foot">
            <ShareButton username={p.username} />
            <a className="dn-ghost" href={profileHref(p.username)}><Link2 aria-hidden="true" /> {display}'s page</a>
          </div>
        </section>
      </div>
    </div>
  );
}

// Whether the donate button sits on the card (rather than in a corner).
export const cardDonate = (p) => {
  const d = sanitizeDonate(p.donate);
  return donationsOpen(d) && d.button.show && d.button.placement === "card";
};

// The button on a profile that opens the donation page. Only shows once the
// owner has switched donations on, so pages without it render as before.
export function DonateButton({ p, corner = false }) {
  const d = sanitizeDonate(p.donate);
  if (!donationsOpen(d) || !d.button.show || (d.button.placement === "corner") !== corner) return null;
  const b = d.button;
  const bg = b.color || p.card?.accent || "#ff3d8b";
  const Icon = ICONS[b.icon];
  const button = (
    <a
      href={donatePageUrl(p.username)}
      className="dn-btn"
      data-style={b.style}
      data-size={b.size}
      data-full={(!corner && b.fullWidth) || undefined}
      data-testid="profile-donate-button"
      style={{
        "--dn-btn-bg": bg,
        "--dn-btn-text": b.textColor || inkOn(bg),
        "--dn-btn-ink": b.textColor || (b.style === "solid" ? inkOn(bg) : p.card?.textColor || "#ffffff"),
        "--dn-btn-soft": hexA(bg, 0.2),
        "--dn-btn-radius": `${b.radius}px`,
      }}
    >
      {Icon && <Icon aria-hidden="true" />}
      {b.label.trim() || "Support me"}
    </a>
  );
  return corner ? button : <div className="dn-btn-row">{button}</div>;
}

export default DonateView;
