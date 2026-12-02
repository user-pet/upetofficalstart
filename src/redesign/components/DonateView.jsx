import { useState } from "react";
import { ArrowUpRight, Coffee, Gift, Heart, Sparkles } from "lucide-react";
import { Avatar } from "./ProfileBits";
import { hexA } from "./Widgets";
import { useProfileFont } from "../lib/profileFonts";
import { DONATE_CURRENCIES, MAX_AMOUNT, donatePageUrl, donationsOpen, formatAmount, isDonateHost, paypalLink, sanitizeDonate } from "../../shared/donate.js";

/*
 * The donation page and the profile's donate button. Part of the public
 * renderer: colours come from the owner's donation settings (or their card),
 * never from site tokens. See styles/donate.css.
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

// The background behind a donation page: the profile's own, or one set just
// for donations. A password-protected profile never lends its background.
export function donateScene(profile) {
  const d = sanitizeDonate(profile.donate);
  const locked = profile.entry?.mode === "password" && Boolean(profile.entry?.passwordHash);
  // Extra pages never stack under a donation page.
  if (d.look.background === "profile" && !locked) return { ...profile, pages: [] };
  return {
    ...profile,
    pages: [],
    card: { ...profile.card, bgColor: d.look.bgColor, accent: d.look.accent || profile.card.accent },
    media: { ...profile.media, background: { ...profile.media.background, src: d.look.bgImage, type: d.look.bgImage ? "image" : "", zoom: 1, size: 100, blur: 0, rotate: 0, x: 50, y: 50 } },
    effects: { ...profile.effects, background: "none" },
  };
}

export function donateVars(p) {
  const d = sanitizeDonate(p.donate);
  const accent = d.look.accent || p.card?.accent || "#ff3d8b";
  const text = d.look.textColor;
  return {
    "--dn-text": text,
    "--dn-muted": hexA(text, 0.72),
    "--dn-faint": hexA(text, 0.5),
    "--dn-line": hexA(text, 0.16),
    "--dn-accent": accent,
    "--dn-accent-soft": hexA(accent, 0.18),
    "--dn-on-accent": inkOn(accent),
    "--dn-surface": hexA(d.look.cardColor, d.look.cardAlpha),
    "--dn-radius": `${d.look.radius}px`,
    "--dn-radius-in": `${Math.max(6, Math.round(d.look.radius * 0.6))}px`,
  };
}

function Goal({ goal, currency }) {
  const share = goal.target > 0 ? Math.min(100, Math.round((goal.raised / goal.target) * 100)) : 0;
  return (
    <div className="dn-goal" data-testid="donate-goal">
      <div className="dn-goal-top">
        <span>{goal.label || "Goal"}</span>
        <span><strong>{formatAmount(goal.raised, currency)}</strong> of {formatAmount(goal.target, currency)}</span>
      </div>
      <div className="dn-goal-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={share} aria-label={`${share}% of the goal`}>
        <div className="dn-goal-fill" style={{ width: `${share}%` }} />
      </div>
    </div>
  );
}

// The page itself: who, why, how much, and a button to PayPal.
export function DonateView({ p, preview = false }) {
  const d = sanitizeDonate(p.donate);
  const open = donationsOpen(d);
  const [pick, setPick] = useState(d.amounts[1] ?? d.amounts[0] ?? 5);
  const [custom, setCustom] = useState("");
  const [thanked, setThanked] = useState(false);
  const font = useProfileFont(d.look.font || p.card?.font || "", p.card?.customFontUrl || "");
  const headline = useProfileFont(d.look.font || p.card?.nameFont || "", p.card?.customFontUrl || "");
  const typed = Number(custom);
  const chosen = custom ? (Number.isFinite(typed) ? Math.min(MAX_AMOUNT, typed) : 0) : pick;
  const valid = chosen >= 1;
  const href = open && valid ? paypalLink(d.paypal, chosen, d.currency) : undefined;
  const name = p.displayName || p.username;
  const cover = d.look.cover && d.look.layout !== "minimal" ? (
    <div className="dn-cover"><img src={d.look.cover} alt="" /></div>
  ) : null;
  const style = { ...donateVars(p), ...(font ? { "--dn-font": font } : {}), ...(headline ? { "--dn-headline": headline } : {}) };
  return (
    <div className="dn" data-layout={d.look.layout} style={style} data-testid="donate-view">
      <div className="dn-card">
        {(d.look.layout === "banner" || d.look.layout === "split") && cover}
        <div className="dn-body">
          {d.showAvatar && (
            <div className="dn-who">
              <Avatar media={p.media.avatar} name={name} size={44} />
              <div className="min-w-0">
                <p className="dn-who-name truncate">{name}</p>
                <p className="dn-who-handle">@{p.username}</p>
              </div>
            </div>
          )}
          <h1 className="dn-title">{d.title || `Support ${name}`}</h1>
          {d.story && <p className="dn-story">{d.story}</p>}
          {d.goal.enabled && <Goal goal={d.goal} currency={d.currency} />}
          {open || preview ? (
            <>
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
                <label className="dn-custom">
                  <span aria-hidden="true">{DONATE_CURRENCIES[d.currency]}</span>
                  <input inputMode="decimal" placeholder="Other amount" value={custom} aria-label="Other amount" data-testid="donate-custom" onChange={(event) => setCustom(event.target.value.replace(/[^0-9.]/g, "").slice(0, 8))} />
                </label>
              )}
              <a
                className="dn-pay"
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={!href}
                onClick={() => href && setThanked(true)}
                data-testid="donate-pay"
              >
                {d.payLabel}{valid ? ` · ${formatAmount(chosen, d.currency)}` : ""}
                <ArrowUpRight aria-hidden="true" />
              </a>
              {thanked && d.thanks && <p className="dn-thanks" role="status">{d.thanks}</p>}
              <p className="dn-note">PayPal opens in a new tab and sends your gift straight to {name}. user.pet never sees your card or the money.</p>
              {preview && !open && <p className="dn-thanks">Add your PayPal.me name and switch donations on to take gifts.</p>}
            </>
          ) : (
            <p className="dn-closed" data-testid="donate-closed">{name} isn't taking donations right now.</p>
          )}
          {d.showProfileLink && (
            <div className="dn-links">
              <a href={profileHref(p.username)}>Visit {name}'s page</a>
            </div>
          )}
        </div>
        {d.look.layout === "card" && cover}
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
      {b.label}
    </a>
  );
  return corner ? button : <div className="dn-btn-row">{button}</div>;
}

export default DonateView;
