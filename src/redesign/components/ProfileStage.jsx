import { ArrowUpRight, CalendarDays, Check, Copy, Eye, Languages, MapPin } from "lucide-react";
import { Avatar, BadgeIcon, FxText, MediaLayer, Tip } from "./ProfileBits";
import { DiscordPresence, hexA } from "./Widgets";
import { AudioBar, BoardTile, CardFrame, LinkAction, LinkIcon, tileSpan } from "./ProfileCard";
import { useMotionPreference } from "./EffectRenderer";
import { BADGES } from "../lib/catalog";
import { isCopy, isSection } from "../lib/links";
import { platformName } from "../lib/platforms";
import { nameStyle } from "../lib/profileFonts";

/*
 * The stage layouts: Duo, Float, Inline, Pane and Whisper.
 *
 * Built for how people look at a profile: who is this (picture, name,
 * badges), where do I find them (big icons), what are they into (music,
 * Discord, their tiles). Thin hairlines instead of thick bezels, and blocks
 * that rise in one after another. Part of the public profile renderer: every
 * colour comes from the profile itself (see profile-stage.css), never from
 * site tokens.
 */

const surface = (c) => {
  const material = c.material || "glass";
  if (material === "clear") return "transparent";
  if (material === "solid") return c.cardColor;
  if (material === "gradient") return `linear-gradient(135deg, ${hexA(c.cardColor, c.alpha)}, ${hexA(c.accent, c.alpha * 0.45)})`;
  return hexA(c.cardColor, c.alpha);
};

const stageVars = (p) => {
  const c = p.card;
  const t = c.textColor;
  const neon = c.material === "neon";
  return {
    "--st-text": t,
    "--st-muted": hexA(t, 0.68),
    "--st-faint": hexA(t, 0.46),
    "--st-line": neon ? hexA(c.accent, 0.7) : hexA(t, Math.max(0.08, Math.min(0.2, (c.borderAlpha ?? 0.15) * 0.8))),
    "--st-hover": hexA(t, 0.07),
    "--st-accent": c.accent,
    "--st-ink": c.cardColor,
    "--st-accent-soft": hexA(c.accent, 0.16),
    "--st-glow": hexA(c.accent, 0.5),
    "--st-surface": surface(c),
    "--st-blur": c.material === "solid" || c.material === "clear" ? "0px" : `${c.blur}px`,
    "--st-radius": `${c.radius}px`,
    "--st-radius-in": `${Math.max(8, Math.round(c.radius * 0.7))}px`,
    "--st-spot": hexA(t, 0.09),
    "--st-neon": neon ? `0 0 22px ${hexA(c.accent, 0.22)}` : "none",
    "--motion-speed": p.effects.speed || 1,
    color: t,
  };
};

// Blocks rise in one after another: `i` is the order.
const Rise = ({ i = 0, as: Tag = "div", className = "", style, children, ...rest }) => (
  <Tag className={`st-rise ${className}`} style={{ "--i": i, ...style }} {...rest}>
    {children}
  </Tag>
);

const shownBadges = (p) => (p.shownBadges || []).filter((id) => p.badges.includes(id));
const socialLinks = (p) => p.links.filter((l) => !isSection(l) && l.platform !== "website");
const textLinks = (p) => p.links.filter((l) => !isSection(l) && l.platform === "website");
const hasAudio = (p) => Boolean(p.audio.src || p.audio.embedUrl);
const cardPlayer = (p) => hasAudio(p) && (p.audio.playerPlacement || "card") === "card";
const joinedText = (time) => (Number(time) > 0 ? `Joined ${new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(Number(time))}` : "");
const handleOf = (l) => {
  if (isCopy(l)) return l.copy;
  try {
    const path = decodeURIComponent(new URL(l.url).pathname).split("/").filter(Boolean);
    const last = path[path.length - 1] || "";
    return last ? `@${last.replace(/^@/, "")}` : new URL(l.url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

const Badges = ({ p, size, className = "" }) => {
  const list = shownBadges(p);
  if (!list.length) return null;
  return (
    <div className={`st-badges ${className}`} data-testid="profile-badges">
      {list.map((id) => (
        <Tip key={id} cfg={p.tooltips} label={(BADGES.find((badge) => badge.id === id) || {}).label}>
          <BadgeIcon id={id} cfg={size ? { ...p.badgeStyle, size } : p.badgeStyle} />
        </Tip>
      ))}
    </div>
  );
};

// The owner's name size scales each layout's own base size.
const NAME_SCALE = { sm: 0.85, md: 1, lg: 1.15, xl: 1.32 };
const Name = ({ p, size = "md", className = "" }) => {
  const color = p.effects.textColor || p.card.textColor;
  return (
    <h1 className={`st-name profile-display ${className}`} data-size={size} style={{ color, "--st-name-scale": NAME_SCALE[p.card.nameSize] || 1, ...nameStyle(p.card) }}>
      <FxText
        fx={p.effects.text}
        speed={p.effects.speed}
        reducedMotion={p.effects.reducedMotion}
        text={p.displayName || p.username}
        style={{ color, "--fx-color": color, textShadow: p.effects.glow ? `0 0 ${p.effects.glow}px ${p.effects.textColor || p.card.accent}` : undefined }}
      />
    </h1>
  );
};

const Handle = ({ p }) => (
  <p className="st-handle">
    <FxText fx={p.effects.handleText} speed={p.effects.speed} reducedMotion={p.effects.reducedMotion} text={`@${p.username}`} />
  </p>
);

const Bio = ({ p, rules = false, className = "" }) => {
  if (!p.bio) return null;
  const quote = (p.card.bioStyle || "normal") === "quote";
  return (
    <div className={`st-bio ${rules ? "st-bio-rules" : ""} ${className}`} data-italic={p.card.bioStyle && p.card.bioStyle !== "normal" ? "" : undefined}>
      <FxText fx={p.effects.bioText} speed={p.effects.speed} reducedMotion={p.effects.reducedMotion} text={quote ? `“${p.bio}”` : p.bio} />
    </div>
  );
};

// Location, languages, joined date and views, as stacked rows or one line.
const Meta = ({ p, line = false, skip = [] }) => {
  const items = [
    p.location && !skip.includes("location") && [MapPin, p.location, "location"],
    p.languages && !skip.includes("languages") && [Languages, p.languages, "languages"],
    p.card.showJoined && joinedText(p.joinedAt) && [CalendarDays, joinedText(p.joinedAt), "joined"],
    p.card.showViews && !skip.includes("views") && [Eye, Number(p.views || 0).toLocaleString("en-GB"), "views"],
  ].filter(Boolean);
  if (!items.length) return null;
  return (
    <div className={line ? "st-meta-line" : "st-meta"}>
      {items.map(([Icon, label, key]) => (
        <span key={key} data-meta={key}>
          <Icon aria-hidden="true" />
          {key === "views" ? <><span className="sr-only">Views: </span>{label}</> : label}
        </span>
      ))}
    </div>
  );
};

// Big icons, the way people expect socials on a profile. Copy links say "Copied".
const Icons = ({ p, links, size = 28, className = "" }) => {
  if (!links.length) return null;
  const ls = { ...p.linkStyle, size };
  return (
    <div className={`st-icons ${className}`} data-testid="profile-link-icons" style={{ "--icon": `${size}px` }}>
      {links.map((l) => {
        const label = l.label || platformName(l.platform);
        return (
          <Tip key={l.id} cfg={p.tooltips} label={isCopy(l) ? `Copy ${label}` : label}>
            <LinkAction l={l} label={label} className="st-icon" style={l.highlight ? { "--st-icon-ring": p.card.accent } : undefined}>
              {(copied) => (copied ? <Check className="st-icon-done" aria-hidden="true" /> : <LinkIcon l={l} ls={ls} accent={p.card.accent} />)}
            </LinkAction>
          </Tip>
        );
      })}
    </div>
  );
};

// Plain links (websites, shops) as slim pills under the icons.
const Pills = ({ p, links }) => {
  if (!links.length) return null;
  return (
    <div className="st-pills">
      {links.map((l) => (
        <LinkAction key={l.id} l={l} label={l.label || l.url} className="st-pill" style={l.highlight ? { borderColor: p.card.accent } : undefined}>
          {(copied) => (
            <>
              <LinkIcon l={l} ls={{ ...p.linkStyle, size: 15, glow: 0 }} accent={p.card.accent} />
              <span className="truncate">{copied ? "Copied" : l.label || l.url || l.copy}</span>
              {isCopy(l) ? <Copy aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}
            </>
          )}
        </LinkAction>
      ))}
    </div>
  );
};

// A social link as a card in Duo's grid: mark, name, handle and a go-to pill.
const LinkCard = ({ p, l }) => {
  const label = l.label || platformName(l.platform);
  return (
    <LinkAction l={l} label={label} className="st-linkcard">
      {(copied) => (
        <>
          <span className="st-linkcard-top">
            <span className="st-linkcard-mark"><LinkIcon l={l} ls={{ ...p.linkStyle, size: 22, glow: 0 }} accent={p.card.accent} /></span>
            <span className="st-linkcard-go">{isCopy(l) ? (copied ? "Copied" : "Copy") : "Open"}{isCopy(l) ? <Copy aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}</span>
          </span>
          <span className="st-linkcard-name">{label}</span>
          <span className="st-linkcard-handle">{handleOf(l)}</span>
        </>
      )}
    </LinkAction>
  );
};

const Player = ({ p }) =>
  cardPlayer(p) ? <AudioBar skin="stage" audio={{ ...p.audio, reducedMotion: p.effects.reducedMotion }} accent={p.card.accent} cardWidth={p.card.width} /> : null;
// Floating players (left, right or a button) live in the corner on every layout.
const CornerPlayer = ({ p }) =>
  hasAudio(p) && !cardPlayer(p) ? <AudioBar audio={{ ...p.audio, reducedMotion: p.effects.reducedMotion }} accent={p.card.accent} cardWidth={p.card.width} /> : null;

const Presence = ({ p, bare = true }) => (p.widgets.discord.enabled ? <DiscordPresence cfg={p.widgets.discord} bare={bare} textColor={p.card.textColor} /> : null);

// TikTok set up as a widget shows with the other socials.
const withTikTok = (p, links) => {
  const tiktok = p.widgets.tiktok;
  if (!tiktok?.enabled || !tiktok.username || links.some((l) => l.platform === "tiktok")) return links;
  const name = tiktok.username.replace(/^@/, "");
  return [...links, { id: "widget-tiktok", platform: "tiktok", label: "TikTok", url: `https://www.tiktok.com/@${encodeURIComponent(name)}` }];
};

const Pic = ({ p, size, className = "" }) => (
  <Avatar
    media={p.media.avatar}
    name={p.username}
    size={Math.round(size * ((p.card.avatarSize || 104) / 104))}
    shape={p.card.avatarShape}
    ring={p.card.avatarRing}
    ringColor={p.card.accent}
    decoration={p.effects.decoration}
    hue={p.effects.decoHue}
    decoSize={p.effects.decoSize}
    className={`st-pic ${className}`}
  />
);

// Duo: an identity card beside a grid of music, Discord, tiles and link cards.
const Duo = ({ p, frame }) => {
  const icons = withTikTok(p, socialLinks(p));
  const pills = textLinks(p);
  const tiles = p.tiles?.length ? p.tiles : [];
  const musicTile = tiles.some((tile) => tile.type === "music");
  const discordTile = tiles.some((tile) => tile.type === "discord");
  const cards = tiles.length ? [] : icons.slice(0, 4);
  const player = cardPlayer(p) && !musicTile;
  const presence = p.widgets.discord.enabled && !discordTile;
  const side = player || presence || tiles.length > 0 || cards.length > 0;
  const banner = p.media.banner.src;
  let order = 0;
  return (
    <div className="st st-duo" data-side={side || undefined} data-profile-layout="duo">
      <Rise i={order++} className="st-card st-id" data-banner={banner ? "" : undefined}>
        {banner && (
          <div className="st-banner">
            <MediaLayer media={p.media.banner} className="h-full w-full" />
          </div>
        )}
        <div className="st-id-head">
          <Pic p={p} size={banner ? 84 : 92} />
          <div className="st-id-text">
            <Badges p={p} />
            <Name p={p} size="md" />
            <Handle p={p} />
            <Meta p={p} />
          </div>
        </div>
        <Bio p={p} rules />
        <Icons p={p} links={icons} size={30} />
        <Pills p={p} links={pills} />
        <CardFrame kind={frame} p={p} />
      </Rise>
      {side && (
        <div className="st-side" data-testid="profile-tiles">
          {player && <Rise i={order++} className="st-card st-wide st-card-player"><Player p={p} /></Rise>}
          {presence && <Rise i={order++} className="st-card st-wide st-card-tight"><Presence p={p} /></Rise>}
          {tiles.map((tile) => (
            <Rise key={tile.id} i={order++} className="st-cell" data-size={tileSpan(tile)}>
              <BoardTile p={p} tile={tile} />
            </Rise>
          ))}
          {cards.map((l) => (
            <Rise key={l.id} i={order++} className="st-card st-card-link">
              <LinkCard p={p} l={l} />
            </Rise>
          ))}
        </div>
      )}
    </div>
  );
};

// Float: no card at all. You, over your background.
const Float = ({ p }) => {
  const showPic = Boolean(p.media.avatar.src);
  let i = 0;
  return (
    <div className="st st-float" data-profile-layout="float">
      {showPic && <Rise i={i++}><Pic p={p} size={100} /></Rise>}
      <Rise i={i++}><Name p={p} size="xl" /></Rise>
      <Rise i={i++}><Badges p={p} /></Rise>
      <Rise i={i++}><Bio p={p} /></Rise>
      <Rise i={i++}><Icons p={p} links={withTikTok(p, socialLinks(p))} size={36} /></Rise>
      <Rise i={i++}><Pills p={p} links={textLinks(p)} /></Rise>
      {p.widgets.discord.enabled && <Rise i={i++} className="st-row"><Presence p={p} bare={false} /></Rise>}
      {cardPlayer(p) && <Rise i={i++} className="st-row"><Player p={p} /></Rise>}
      <Rise i={i++}><Meta p={p} line /></Rise>
    </div>
  );
};

// Inline: picture beside your name and badges, the rest underneath.
const Inline = ({ p }) => {
  let i = 0;
  return (
    <div className="st st-inline" data-profile-layout="inline">
      <Rise i={i++} className="st-inline-head">
        <Pic p={p} size={108} />
        <div className="st-inline-text">
          <div className="st-inline-name">
            <Name p={p} size="lg" />
            <Badges p={p} className="st-badges-inline" />
          </div>
          <Bio p={p} />
          <Meta p={p} line />
        </div>
      </Rise>
      <Rise i={i++}><Icons p={p} links={withTikTok(p, socialLinks(p))} size={30} /></Rise>
      <Rise i={i++}><Pills p={p} links={textLinks(p)} /></Rise>
      {p.widgets.discord.enabled && <Rise i={i++} className="st-row"><Presence p={p} bare={false} /></Rise>}
      {cardPlayer(p) && <Rise i={i++} className="st-row"><Player p={p} /></Rise>}
    </div>
  );
};

// Pane: one wide glass card; views sit quietly in its corner.
const Pane = ({ p, frame }) => {
  let i = 0;
  return (
    <div className="st st-pane" data-profile-layout="pane">
      <Rise i={i++} className="st-card st-pane-card">
        {p.media.banner.src && (
          <div className="st-pane-cover">
            <MediaLayer media={p.media.banner} className="h-full w-full" />
          </div>
        )}
        <Pic p={p} size={104} />
        <Name p={p} size="lg" />
        <div className="st-pane-sub">
          <Handle p={p} />
          <Badges p={p} />
        </div>
        <Bio p={p} />
        <Meta p={p} line skip={["views"]} />
        <Icons p={p} links={withTikTok(p, socialLinks(p))} size={28} />
        <Pills p={p} links={textLinks(p)} />
        {cardPlayer(p) && <div className="st-row"><Player p={p} /></div>}
        {p.widgets.discord.enabled && <div className="st-row"><Presence p={p} bare={false} /></div>}
        {p.card.showViews && (
          <span className="st-pane-views"><Eye aria-hidden="true" /><span className="sr-only">Views: </span>{Number(p.views || 0).toLocaleString("en-GB")}</span>
        )}
        <CardFrame kind={frame} p={p} />
      </Rise>
    </div>
  );
};

// Whisper: tiny and quiet.
const Whisper = ({ p }) => {
  let i = 0;
  return (
    <div className="st st-whisper" data-profile-layout="whisper">
      <Rise i={i++}><Badges p={p} size={13} /></Rise>
      <Rise i={i++}><Name p={p} size="sm" /></Rise>
      <Rise i={i++}><Bio p={p} /></Rise>
      <Rise i={i++}><Icons p={p} links={withTikTok(p, socialLinks(p))} size={20} /></Rise>
      <Rise i={i++}><Pills p={p} links={textLinks(p)} /></Rise>
      {cardPlayer(p) && <Rise i={i++} className="st-row"><Player p={p} /></Rise>}
      <Rise i={i++}><Meta p={p} line /></Rise>
    </div>
  );
};

const LAYOUT = { duo: Duo, float: Float, inline: Inline, pane: Pane, whisper: Whisper };

export function StageCard({ p }) {
  const reduce = useMotionPreference() || p.effects.reducedMotion;
  const Layout = LAYOUT[p.card.layout] || Duo;
  const frame = reduce ? "none" : p.card.frame || "none";
  // A soft spotlight follows the pointer across cards.
  const follow = (event) => {
    if (reduce || event.pointerType === "touch") return;
    const card = event.target.closest?.(".st-card, .st-cell");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${event.clientX - r.left}px`);
    card.style.setProperty("--my", `${event.clientY - r.top}px`);
  };
  return (
    <div className="st-stage" data-testid="profile-card" data-stage={p.card.layout} data-still={reduce || undefined} style={stageVars(p)} onPointerMove={follow}>
      <Layout p={p} frame={frame} />
      <CornerPlayer p={p} />
    </div>
  );
}
