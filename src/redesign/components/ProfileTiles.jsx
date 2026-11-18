import { useEffect, useState } from "react";
import { ArrowUpRight, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Moon, Sun } from "lucide-react";
import PlatformIcon from "./PlatformIcon";
import { BRAND } from "../lib/catalog";
import { platformName as registryName } from "../lib/platforms";
import { liveLinks, isSection, isCopy, copyText } from "../lib/links";
import { hexA } from "./Widgets";
import { videoEmbed } from "../lib/videoEmbed";

export { videoEmbed };

/*
 * Tiles for Duo's grid. Part of the public profile renderer: every colour
 * comes from the profile, never from site tokens.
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

export function VideoTile({ p, tile }) {
  const embed = videoEmbed(tile.url);
  if (!embed) return null;
  return (
    <div className="upet-tile upet-tile-video" data-testid="tile-video" style={{ ...tileStyle(p), padding: 0 }}>
      <iframe src={embed} title={tile.title || "Video"} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="absolute inset-0 h-full w-full border-0" />
    </div>
  );
}

// Weather codes from Open-Meteo, as a word and a picture.
const weatherLook = (code, day) => {
  if (code === 0 || code === 1) return [code ? "Mostly clear" : "Clear", day ? Sun : Moon];
  if (code === 2) return ["Partly cloudy", day ? CloudSun : Cloud];
  if (code === 3) return ["Cloudy", Cloud];
  if (code === 45 || code === 48) return ["Fog", CloudFog];
  if (code >= 51 && code <= 57) return ["Drizzle", CloudDrizzle];
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return ["Rain", CloudRain];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ["Snow", CloudSnow];
  if (code >= 95) return ["Thunder", CloudLightning];
  return ["", Cloud];
};

// Live weather for the owner's place (Open-Meteo: free, no key). Each browser
// asks at most once every 20 minutes per place.
export function WeatherTile({ p, tile }) {
  const [now, setNow] = useState(null);
  const placed = Boolean(tile.lat || tile.lon);
  useEffect(() => {
    if (!placed) return undefined;
    let live = true;
    const key = `upet-weather-${tile.lat},${tile.lon},${tile.units}`;
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) || "null");
      if (saved && Date.now() - saved.at < 20 * 60_000) { setNow(saved.data); return undefined; }
    } catch { /* private mode */ }
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${tile.lat}&longitude=${tile.lon}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto${tile.units === "f" ? "&temperature_unit=fahrenheit" : ""}`;
    fetch(url)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((json) => {
        const data = { temp: json.current?.temperature_2m, code: json.current?.weather_code, day: json.current?.is_day !== 0, high: json.daily?.temperature_2m_max?.[0], low: json.daily?.temperature_2m_min?.[0] };
        if (!live || !Number.isFinite(data.temp)) return;
        setNow(data);
        try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data })); } catch { /* private mode */ }
      })
      .catch(() => {});
    return () => { live = false; };
  }, [placed, tile.lat, tile.lon, tile.units]);
  if (!placed) return null;
  const [word, Icon] = now ? weatherLook(now.code, now.day) : ["", Cloud];
  const unit = tile.units === "f" ? "°F" : "°C";
  const side = tile.size === "wide";
  return (
    <div className={`upet-tile ${side ? "flex-row items-center gap-5" : ""}`} data-testid="tile-weather" style={tileStyle(p)}>
      <Icon className={`shrink-0 ${side ? "size-14" : "size-9"}`} style={{ color: p.card.accent }} strokeWidth={1.6} aria-hidden="true" />
      <div className={`min-w-0 ${side ? "" : "mt-auto"}`}>
        <div className="profile-display text-[2rem]/[2.25rem] font-extrabold tabular-nums">{now ? `${Math.round(now.temp)}${unit}` : "–"}</div>
        <div className="truncate text-[0.8125rem]/[1.125rem] font-semibold">{tile.title || "Weather"}</div>
        <div className="truncate text-[0.75rem]/[1.125rem] opacity-60">{now ? `${word}${Number.isFinite(now.high) ? ` · ${Math.round(now.high)}° / ${Math.round(now.low)}°` : ""}` : "Loading…"}</div>
      </div>
    </div>
  );
}

const STATUS = { online: ["Online", "#3ba55d"], away: ["Away", "#f0b232"], busy: ["Busy", "#ed4245"], offline: ["Offline", "#80848e"] };
// What the owner is up to, with a coloured dot (it breathes while online).
export function StatusTile({ p, tile }) {
  const [label, color] = STATUS[tile.state] || STATUS.online;
  return (
    <div className="upet-tile justify-center gap-2" data-testid="tile-status" style={tileStyle(p)}>
      <span className="flex items-center gap-2 text-[0.75rem]/[1rem] font-semibold uppercase tracking-[0.08em] opacity-80">
        <span className="upet-status-dot" data-state={tile.state} style={{ "--dot": color }} aria-hidden="true" />
        {label}
      </span>
      {tile.text && <p className="profile-display break-words text-[1.0625rem]/[1.4rem] font-semibold">{tile.text}</p>}
    </div>
  );
}

// One big number with what it means.
export function StatTile({ p, tile }) {
  if (!tile.value) return null;
  return (
    <div className="upet-tile" data-testid="tile-stat" style={tileStyle(p)}>
      <div className="profile-display mt-auto break-words text-[2.75rem]/[2.875rem] font-extrabold tabular-nums" style={{ color: p.card.accent }}>{tile.value}</div>
      {tile.title && <div className="truncate text-[0.875rem]/[1.25rem] font-semibold">{tile.title}</div>}
      {tile.sub && <div className="truncate text-[0.75rem]/[1.125rem] opacity-60">{tile.sub}</div>}
    </div>
  );
}

// How far along something is, as a number and a bar.
export function ProgressTile({ p, tile }) {
  const value = Math.max(0, Math.min(100, Number(tile.value) || 0));
  return (
    <div className="upet-tile justify-between gap-3" data-testid="tile-progress" style={tileStyle(p)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-[0.875rem]/[1.25rem] font-semibold">{tile.title || "Progress"}</span>
        <span className="profile-display shrink-0 text-[1.75rem]/[2rem] font-extrabold tabular-nums">{value}%</span>
      </div>
      <div>
        <div className="h-2 overflow-hidden rounded-full" style={{ background: hexA(p.card.textColor, 0.14) }} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={tile.title || "Progress"}>
          <div className="upet-progress-fill h-full rounded-full" style={{ width: `${value}%`, background: p.card.accent }} />
        </div>
        {tile.note && <div className="mt-2 truncate text-[0.75rem]/[1.125rem] opacity-60">{tile.note}</div>}
      </div>
    </div>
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
