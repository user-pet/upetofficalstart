import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import PlatformIcon from "./PlatformIcon";
import { BRAND } from "../lib/catalog";
import { platformName as registryName } from "../lib/platforms";
import { liveLinks, isSection, isCopy, copyText } from "../lib/links";
import { hexA } from "./Widgets";

/*
 * Tiles for the wall layout. Part of the public profile renderer: every
 * colour comes from the profile, never from site tokens.
 */
export const tileStyle = (p) => {
  const c = p.card;
  const material = c.material || "glass";
  const base = {
    borderRadius: Math.min(c.radius, 28),
    background: hexA(c.cardColor, c.alpha),
    backdropFilter: `blur(${c.blur}px)`,
    WebkitBackdropFilter: `blur(${c.blur}px)`,
    border: `1px solid ${hexA(c.accent, c.borderAlpha)}`,
    color: c.textColor,
  };
  if (material === "clear") return { ...base, background: "transparent", backdropFilter: "none", WebkitBackdropFilter: "none", border: `1px solid ${hexA(c.textColor, 0.14)}` };
  if (material === "solid") return { ...base, background: c.cardColor, backdropFilter: "none", WebkitBackdropFilter: "none" };
  if (material === "neon") return { ...base, borderColor: c.accent, boxShadow: `0 0 16px ${hexA(c.accent, 0.2)}, inset 0 0 14px ${hexA(c.accent, 0.06)}` };
  if (material === "gradient") return { ...base, background: `linear-gradient(135deg, ${hexA(c.cardColor, c.alpha)}, ${hexA(c.accent, c.alpha * 0.45)})` };
  return base;
};

const platformName = (platform = "website") => (platform === "website" ? "Link" : registryName(platform));
const handleFrom = (url) => {
  try {
    const parsed = new URL(url);
    const path = decodeURIComponent(parsed.pathname).replace(/\/+$/, "");
    return `${parsed.hostname.replace(/^www\./, "")}${path.length > 1 ? path : ""}`;
  } catch {
    return url;
  }
};
const roomy = (size) => size === "wide" || size === "large";

// A link: the platform's mark, large and half off the corner, behind the name.
export function LinkTile({ p, link, size }) {
  const brand = `#${(BRAND[link.platform] || BRAND.website)[0]}`;
  const tone = p.linkStyle.iconColor === "accent" ? p.card.accent : p.linkStyle.iconColor === "white" ? "#ffffff" : brand;
  const big = size === "large" || size === "tall";
  const copy = isCopy(link);
  const [copied, setCopied] = useState(false);
  const icon = (px) => (link.icon
    ? <img src={link.icon} alt="" className="rounded-md object-cover" style={{ width: px, height: px }} />
    : <PlatformIcon platform={link.platform} color={tone} size={px} />);
  const shared = {
    "data-testid": `profile-link-${link.id}`,
    "data-analytics-feature": "Profile links",
    className: "upet-tile upet-tile-link w-full text-left",
    style: { ...tileStyle(p), "--tile-accent": tone, ...(link.highlight ? { outline: `1.5px solid ${p.card.accent}`, outlineOffset: "-1.5px" } : {}) },
  };
  const body = (
    <>
      {!link.icon && (
        <span className="upet-tile-mark" aria-hidden="true">
          <PlatformIcon platform={link.platform} color={tone} size={big ? 150 : 96} />
        </span>
      )}
      <span className="upet-tile-spine" aria-hidden="true" />
      <div className="relative flex items-center justify-between gap-2">
        {icon(big ? 30 : 24)}
        <ArrowUpRight className="upet-tile-arrow size-4" aria-hidden="true" />
      </div>
      <div className="relative mt-auto min-w-0 pt-3">
        <div className={`profile-display truncate font-bold ${big ? "text-[1.375rem]/[1.75rem]" : "text-[1rem]/[1.375rem]"}`}>{link.label || platformName(link.platform)}</div>
        {(roomy(size) || big || link.note || copied) && (
          <div className="truncate text-[0.75rem]/[1.125rem] opacity-55" aria-live="polite">{copied ? "Copied" : link.note || (copy ? link.copy : handleFrom(link.url))}</div>
        )}
      </div>
    </>
  );
  if (copy) {
    return (
      <button type="button" {...shared} onClick={async () => { if (await copyText(link.copy)) { setCopied(true); setTimeout(() => setCopied(false), 1600); } }}>
        {body}
      </button>
    );
  }
  return <a href={link.url} target="_blank" rel="noreferrer" {...shared}>{body}</a>;
}

const useNow = (stepMs) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), stepMs);
    return () => clearInterval(timer);
  }, [stepMs]);
  return now;
};

const zoneParts = (now, zone) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23", timeZone: zone }).formatToParts(now).map((part) => [part.type, part.value]));
  return { hours: Number(parts.hour) || 0, minutes: Number(parts.minute) || 0, seconds: Number(parts.second) || 0 };
};

// A clock with real hands, set to the owner's time zone.
export function ClockTile({ p, tile }) {
  const now = useNow(1000);
  const zone = tile.timezone || undefined;
  const { hours, minutes, seconds } = zoneParts(now, zone);
  const digital = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: Boolean(tile.hour12), timeZone: zone }).format(now).toUpperCase();
  const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: zone }).format(now);
  const place = tile.title || (tile.timezone ? tile.timezone.split("/").pop().replace(/_/g, " ") : "Local time");
  const hand = (angle, length, width, color) => (
    <line x1="50" y1="50" x2={50 + Math.sin((angle * Math.PI) / 180) * length} y2={50 - Math.cos((angle * Math.PI) / 180) * length} stroke={color} strokeWidth={width} strokeLinecap="round" />
  );
  const side = roomy(tile.size);
  return (
    <div className={`upet-tile ${side ? "flex-row items-center gap-5" : ""}`} data-testid="tile-clock" style={tileStyle(p)}>
      <svg viewBox="0 0 100 100" className={`shrink-0 ${side ? "size-24" : "mx-auto size-[5.25rem]"}`} role="img" aria-label={`${digital} in ${place}`}>
        <circle cx="50" cy="50" r="47" fill="none" stroke={hexA(p.card.textColor, 0.18)} strokeWidth="1.5" />
        {Array.from({ length: 12 }, (_, index) => (
          <line key={index} x1="50" y1={index % 3 ? 8 : 6} x2="50" y2={index % 3 ? 11 : 14} stroke={hexA(p.card.textColor, index % 3 ? 0.3 : 0.7)} strokeWidth={index % 3 ? 1 : 2} strokeLinecap="round" transform={`rotate(${index * 30} 50 50)`} />
        ))}
        {hand((hours % 12) * 30 + minutes / 2, 24, 3.5, p.card.textColor)}
        {hand(minutes * 6 + seconds / 10, 34, 2.5, p.card.textColor)}
        {hand(seconds * 6, 38, 1, p.card.accent)}
        <circle cx="50" cy="50" r="3" fill={p.card.accent} />
      </svg>
      <div className={`min-w-0 ${side ? "" : "mt-auto pt-1 text-center"}`}>
        <div className="profile-display truncate text-[1.0625rem]/[1.375rem] font-bold tabular-nums">{digital}</div>
        <div className="truncate text-[0.75rem]/[1.125rem] opacity-60">{place}{side ? ` · ${day}` : ""}</div>
      </div>
    </div>
  );
}

// A status, quote or short note under one oversized quote mark.
export function NoteTile({ p, tile }) {
  if (!tile.text && !tile.title) return null;
  return (
    <div className="upet-tile" data-testid="tile-note" style={tileStyle(p)}>
      <span className="profile-display pointer-events-none absolute right-4 top-1 select-none text-[3rem]/[3rem] font-extrabold opacity-25" style={{ color: p.card.accent }} aria-hidden="true">”</span>
      <p className="profile-display relative my-auto whitespace-pre-line break-words text-[1.0625rem]/[1.5rem] font-semibold">{tile.text}</p>
      {tile.title && <p className="relative truncate pt-2 text-[0.75rem]/[1.125rem] opacity-55">{tile.title}</p>}
    </div>
  );
}

// Days left, as a number over a row of ticks that empties as the day comes.
export function CountdownTile({ p, tile }) {
  const now = useNow(60_000);
  const target = Date.parse(tile.date || "");
  if (!Number.isFinite(target)) return null;
  const left = target - now;
  const days = Math.floor(left / 86_400_000);
  const hours = Math.floor((left % 86_400_000) / 3_600_000);
  const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(target);
  const ticks = 14;
  const lit = left <= 0 ? 0 : Math.min(ticks, Math.max(1, Math.ceil(days / 7)));
  return (
    <div className="upet-tile" data-testid="tile-countdown" style={tileStyle(p)}>
      <div className="truncate text-[0.8125rem]/[1.125rem] font-medium opacity-70">{tile.title || "Countdown"}</div>
      <div className="my-auto">
        {left > 0 ? (
          <div className="profile-display flex flex-wrap items-baseline gap-x-2 text-[2.5rem]/[2.75rem] font-extrabold tabular-nums">
            {days > 0 ? days : hours}
            <span className="text-[0.8125rem]/[1rem] font-semibold opacity-60">{days > 0 ? (days === 1 ? "day to go" : "days to go") : hours === 1 ? "hour to go" : "hours to go"}</span>
          </div>
        ) : (
          <div className="profile-display text-[1.5rem]/[2rem] font-extrabold" style={{ color: p.card.accent }}>It's here</div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className="flex flex-1 gap-[3px]" aria-hidden="true">
          {Array.from({ length: ticks }, (_, index) => <i key={index} className="h-2.5 flex-1 rounded-[2px]" style={{ background: index < lit ? p.card.accent : hexA(p.card.textColor, 0.14) }} />)}
        </span>
        <span className="shrink-0 text-[0.6875rem]/[1rem] tabular-nums opacity-55">{date}</span>
      </div>
    </div>
  );
}

export function ImageTile({ p, tile }) {
  if (!tile.src) return null;
  const Tag = tile.url ? "a" : "div";
  return (
    <Tag
      {...(tile.url ? { href: tile.url, target: "_blank", rel: "noreferrer", "data-analytics-feature": "Profile links" } : {})}
      className="upet-tile upet-tile-image"
      data-testid="tile-image"
      style={{ ...tileStyle(p), padding: 0 }}
    >
      <img src={tile.src} alt={tile.title || ""} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      {tile.title && (
        <span className="relative m-2 mt-auto max-w-[calc(100%-1rem)] self-start truncate rounded-full bg-black/60 px-3 py-1 text-[0.75rem]/[1.125rem] font-medium text-white">{tile.title}</span>
      )}
    </Tag>
  );
}

// Links visitors see right now: scheduled links only inside their window,
// pinned links first. (Scheduling hides a link; it is not a secret.)
// Kept here for older imports; the rules live in lib/links.js.
export { liveLinks };

// The tiles a wall shows. With nothing chosen yet, a sensible set appears.
export function boardTiles(p) {
  if (p.tiles?.length) return p.tiles;
  const tiles = [];
  if (p.audio?.src || p.audio?.embedUrl) tiles.push({ id: "auto-music", type: "music", size: "wide" });
  if (p.widgets?.discord?.enabled) tiles.push({ id: "auto-discord", type: "discord", size: "wide" });
  if (p.widgets?.tiktok?.enabled) tiles.push({ id: "auto-tiktok", type: "tiktok", size: "wide" });
  p.links.filter((link) => !isSection(link)).forEach((link, index) => {
    tiles.push({ id: `auto-link-${link.id}`, type: "link", ref: link.id, size: link.span === "full" || index === 0 ? "wide" : "small" });
  });
  return tiles;
}
