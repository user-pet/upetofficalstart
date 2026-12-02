import { ArrowUpRight, CalendarDays, Check, Copy, Eye, Languages, MapPin } from "lucide-react";
import { Avatar, BadgeIcon, FxText, MediaLayer, OverlayFx, Tip } from "./ProfileBits";
import { DiscordPresence, hexA } from "./Widgets";
import { AudioBar, CardFrame, LinkAction, LinkIcon } from "./ProfileCard";
import { ClockTile, CountdownTile, ImageTile, NoteTile, ProgressTile, StatTile, StatusTile, VideoTile, WeatherTile, liveLinks } from "./ProfileTiles";
import { DiscordWidget, TikTokWidget } from "./Widgets";
import { useMotionPreference } from "./EffectRenderer";
import { tileSize } from "../lib/effectRegistry";
import { BADGES } from "../lib/catalog";
import { isCopy, isSection } from "../lib/links";
import { platformName } from "../lib/platforms";
import { nameStyle } from "../lib/profileFonts";
import { DonateButton, cardDonate } from "./DonateView";

/*
 * The layouts: Duo, Pane, Portrait, Float and Inline. Each is a different shape.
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
    "--st-fade": hexA(c.cardColor, Math.max(0.85, c.alpha)),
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
// Which links show as icons. "Smart" puts socials in the icon row and other
// links on buttons; each link can also choose for itself (Icon or Button).
const asIcon = (p, l) => {
  const mode = p.linkStyle.mode || "smart";
  if (mode === "icons") return true;
  if (mode === "buttons") return false;
  if (l.display === "icon") return true;
  if (l.display === "row") return false;
  return l.platform !== "website";
};
const socialLinks = (p) => p.links.filter((l) => !isSection(l) && asIcon(p, l));
const textLinks = (p) => p.links.filter((l) => !isSection(l) && !asIcon(p, l));
// Button links with the headings between them, dropping headings left empty.
const plainLinks = (p) => {
  const rows = p.links.filter((l) => isSection(l) || !asIcon(p, l));
  return rows.filter((l, index) => !isSection(l) || (rows[index + 1] && !isSection(rows[index + 1])));
};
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
const Icons = ({ p, links, size: base = 28, className = "" }) => {
  if (!links.length) return null;
  const size = Math.round(base * Math.max(0.7, Math.min(1.6, (p.linkStyle.size || 18) / 18)));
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

// Plain links (websites, shops): one or two as slim pills; more become
// labelled rows, with notes and headings, for people who keep lots of links.
const Pills = ({ p, links }) => {
  if (!links.length) return null;
  if (links.length > 2 || p.linkStyle.mode === "buttons" || links.some((l) => l.note || l.span === "half")) return <Rows p={p} />;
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

// Labelled buttons, in the owner's chosen look and rounding; half-width
// links share a row.
const Rows = ({ p }) => {
  const rows = plainLinks(p);
  const halves = rows.some((l) => !isSection(l) && l.span === "half");
  return (
  <div className="st-rows" data-look={p.linkStyle.look || "classic"} data-halves={halves || undefined} style={{ "--st-link-radius": `${p.linkStyle.radius ?? 12}px` }}>
    {rows.map((l) =>
      isSection(l) ? (
        <p key={l.id} className="st-rows-head" data-testid={`profile-section-${l.id}`}>{l.label}</p>
      ) : (
        <LinkAction key={l.id} l={l} label={l.label || l.url} className="st-linkrow" style={{ ...(halves && l.span !== "half" ? { gridColumn: "1 / -1" } : {}), ...(l.highlight ? { borderColor: p.card.accent, background: hexA(p.card.accent, 0.14) } : {}) }}>
          {(copied) => (
            <>
              <LinkIcon l={l} ls={{ ...p.linkStyle, size: 18, glow: 0 }} accent={p.card.accent} />
              <span className="st-linkrow-text">
                <span className="st-linkrow-label">{l.label || l.url || l.copy}</span>
                {(l.note || copied) && <span className="st-linkrow-note">{copied ? "Copied" : l.note}</span>}
              </span>
              {l.pinned && <span className="st-linkrow-pin" aria-label="Pinned" />}
              {isCopy(l) ? <Copy aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}
            </>
          )}
        </LinkAction>
      ),
    )}
  </div>
  );
};

// The page's overlay effect (grain, scanlines, shine…) inside a card.
const CardOverlay = ({ p, reduce }) =>
  p.effects.overlay && p.effects.overlay !== "none" ? (
    <div className="st-overlay" aria-hidden="true">
      <OverlayFx kind={p.effects.overlay} amount={p.effects.overlayAmount} reducedMotion={reduce} />
    </div>
  ) : null;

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

// In Duo the player sits on a card of its own; elsewhere it brings its own
// panel from the owner's player settings.
const Player = ({ p, panel = true }) =>
  cardPlayer(p) ? <AudioBar skin="stage" panel={panel} audio={{ ...p.audio, reducedMotion: p.effects.reducedMotion }} accent={p.card.accent} cardWidth={p.card.width} /> : null;
// Floating players (left, right or a button) live in the corner on every layout.
const CornerPlayer = ({ p }) =>
  hasAudio(p) && !cardPlayer(p) ? <AudioBar audio={{ ...p.audio, reducedMotion: p.effects.reducedMotion }} accent={p.card.accent} cardWidth={p.card.width} /> : null;

const Presence = ({ p, bare = true }) => {
  const cfg = p.widgets.discord;
  if (!cfg.enabled) return null;
  if (!bare && cfg.layout === "expanded") return <DiscordWidget cfg={cfg} />;
  return <DiscordPresence cfg={cfg} bare={bare} textColor={p.card.textColor} />;
};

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

// One of the owner's tiles in Duo's grid. Music, Discord, TikTok and links
// use the same cards as the rest of the layout; clocks, notes, countdowns and
// pictures keep their own faces on the same card surface.
const FACES = { clock: ClockTile, note: NoteTile, countdown: CountdownTile, image: ImageTile, video: VideoTile, weather: WeatherTile, status: StatusTile, stat: StatTile, progress: ProgressTile };

// One tile in Duo's grid. Its size (small 1×1, wide 2×1, tall 1×2, large 2×2)
// sets its place in the grid; data-tile-id lets the editor find it.
const Tile = ({ p, tile, i }) => {
  const size = tileSize(tile.type, tile.size);
  const cell = (className, children, extra = {}) => (
    <Rise i={i} className={className} data-size={size} data-tile-id={tile.id} {...extra}>
      {children}
    </Rise>
  );
  if (tile.type === "link") {
    const link = p.links.find((item) => item.id === tile.ref && !isSection(item));
    return link ? cell("st-card st-card-link", <LinkCard p={p} l={link} />) : null;
  }
  if (tile.type === "music") {
    if (!hasAudio(p)) return null;
    const lyrics = p.audio.lyrics || {};
    const audio = { ...p.audio, reducedMotion: p.effects.reducedMotion, playerPlacement: "card", lyrics: { ...lyrics, display: ["left", "right"].includes(lyrics.display) ? "player" : lyrics.display } };
    return cell("st-card st-card-player", <AudioBar skin="stage" audio={audio} accent={p.card.accent} cardWidth={p.card.width} />, { "data-testid": "tile-music" });
  }
  if (tile.type === "discord") return p.widgets.discord.enabled ? cell("st-card st-card-tight", <Presence p={p} />, { "data-testid": "tile-discord" }) : null;
  if (tile.type === "tiktok") return p.widgets.tiktok.enabled ? cell("st-cell-bare", <TikTokWidget cfg={{ ...p.widgets.tiktok, videoUrl: size === "large" ? p.widgets.tiktok.videoUrl : "" }} />, { "data-testid": "tile-tiktok" }) : null;
  const Face = FACES[tile.type];
  return Face ? cell("st-cell", <Face p={p} tile={{ ...tile, size }} />) : null;
};

// Duo: an identity card beside music, Discord, and a grid of tiles (or, with
// no tiles chosen, cards for your socials).
const Duo = ({ p, frame, reduce }) => {
  const icons = withTikTok(p, socialLinks(p));
  const pills = textLinks(p);
  const tiles = p.tiles?.length ? p.tiles : [];
  const musicTile = tiles.some((tile) => tile.type === "music");
  const discordTile = tiles.some((tile) => tile.type === "discord");
  const cards = tiles.length ? [] : icons.slice(0, 4);
  const player = cardPlayer(p) && !musicTile;
  const presence = p.widgets.discord.enabled && !discordTile;
  const grid = tiles.length > 0 || cards.length > 0;
  const side = player || presence || grid;
  const banner = p.media.banner.src;
  let order = 0;
  return (
    <div className="st st-duo" data-side={side || undefined} data-profile-layout="duo" style={{ "--st-id": `${Math.min(440, Math.max(320, p.card.width - 60))}px` }}>
      <Rise i={order++} className="st-card st-id st-main" data-banner={banner ? "" : undefined}>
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
        <DonateButton p={p} />
        <CardOverlay p={p} reduce={reduce} />
        <CardFrame kind={frame} p={p} />
      </Rise>
      {side && (
        <div className="st-side">
          {player && <Rise i={order++} className="st-card st-card-player"><Player p={p} panel={false} /></Rise>}
          {presence && (p.widgets.discord.layout === "expanded" ? <Rise i={order++}><DiscordWidget cfg={p.widgets.discord} /></Rise> : <Rise i={order++} className="st-card st-card-tight"><Presence p={p} /></Rise>)}
          {grid && (
            <div className="st-tiles" data-testid="profile-tiles">
              {tiles.map((tile) => <Tile key={tile.id} p={p} tile={tile} i={order++} />)}
              {cards.map((l) => (
                <Rise key={l.id} i={order++} className="st-card st-card-link" data-size="small">
                  <LinkCard p={p} l={l} />
                </Rise>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// One tile drawn by the real renderer on the page's own colours, for the
// editor. It sits in a two-column grid the way Duo shows it.
export function StageTilePreview({ p, tile }) {
  return (
    <div className="st-stage" data-still="" style={stageVars(p)}>
      <div className="st st-duo" style={{ maxWidth: "100%" }}>
        <div className="st-tiles st-tiles-preview">
          <Tile p={{ ...p, links: liveLinks(p.links) }} tile={tile} i={0} />
        </div>
      </div>
    </div>
  );
}

// Float: no card at all. You, over your background.
const Float = ({ p }) => {
  const showPic = Boolean(p.media.avatar.src);
  let i = 0;
  return (
    <div className="st st-float st-main" data-profile-layout="float">
      {showPic && <Rise i={i++}><Pic p={p} size={100} /></Rise>}
      <Rise i={i++}><Name p={p} size="xl" /></Rise>
      <Rise i={i++}><Badges p={p} /></Rise>
      <Rise i={i++}><Bio p={p} /></Rise>
      <Rise i={i++}><Icons p={p} links={withTikTok(p, socialLinks(p))} size={36} /></Rise>
      <Rise i={i++} className="st-row"><Pills p={p} links={textLinks(p)} /></Rise>
      {cardDonate(p) && <Rise i={i++} className="st-row"><DonateButton p={p} /></Rise>}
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
    <div className="st st-inline st-main" data-profile-layout="inline">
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
      <Rise i={i++} className="st-row"><Pills p={p} links={textLinks(p)} /></Rise>
      {cardDonate(p) && <Rise i={i++} className="st-row"><DonateButton p={p} /></Rise>}
      {p.widgets.discord.enabled && <Rise i={i++} className="st-row"><Presence p={p} bare={false} /></Rise>}
      {cardPlayer(p) && <Rise i={i++} className="st-row"><Player p={p} /></Rise>}
    </div>
  );
};

// Pane: one wide glass card; views sit quietly in its corner.
const Pane = ({ p, frame, reduce }) => {
  let i = 0;
  return (
    <div className="st st-pane" data-profile-layout="pane" style={{ maxWidth: Math.min(700, Math.max(420, p.card.width + 120)) }}>
      <Rise i={i++} className="st-card st-pane-card st-main">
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
        <div className="st-row"><Pills p={p} links={textLinks(p)} /></div>
        <DonateButton p={p} />
        {cardPlayer(p) && <div className="st-row"><Player p={p} /></div>}
        {p.widgets.discord.enabled && <div className="st-row"><Presence p={p} bare={false} /></div>}
        <CardOverlay p={p} reduce={reduce} />
        {p.card.showViews && (
          <span className="st-pane-views"><Eye aria-hidden="true" /><span className="sr-only">Views: </span>{Number(p.views || 0).toLocaleString("en-GB")}</span>
        )}
        <CardFrame kind={frame} p={p} />
      </Rise>
    </div>
  );
};

// Portrait: a tall photo card. Your picture fills the top, edge to edge;
// everything else sits underneath, left-aligned.
const Portrait = ({ p, frame, reduce }) => {
  const photo = p.media.avatar.src ? p.media.avatar : p.media.banner.src ? p.media.banner : null;
  let i = 0;
  return (
    <div className="st st-portrait" data-profile-layout="portrait" style={{ maxWidth: Math.min(440, Math.max(320, p.card.width - 60)) }}>
      <Rise i={i++} className="st-card st-portrait-card st-main">
        <div className="st-portrait-photo">
          {photo ? <MediaLayer media={photo} className="h-full w-full" /> : <div className="st-portrait-empty"><span className="profile-display">{(p.displayName || p.username || "?").trim().charAt(0).toUpperCase()}</span></div>}
          <div className="st-portrait-fade" />
          <Badges p={p} className="st-portrait-badges" />
        </div>
        <div className="st-portrait-body">
          <div>
            <Name p={p} size="lg" />
            <Handle p={p} />
          </div>
          <Bio p={p} />
          <Meta p={p} line />
          <Icons p={p} links={withTikTok(p, socialLinks(p))} size={26} />
          <Pills p={p} links={textLinks(p)} />
          <DonateButton p={p} />
          {cardPlayer(p) && <Player p={p} />}
          {p.widgets.discord.enabled && <Presence p={p} bare={false} />}
        </div>
        <CardOverlay p={p} reduce={reduce} />
        <CardFrame kind={frame} p={p} />
      </Rise>
    </div>
  );
};

const LAYOUT = { duo: Duo, pane: Pane, portrait: Portrait, float: Float, inline: Inline };

export function StageCard({ p }) {
  const reduce = useMotionPreference() || p.effects.reducedMotion;
  const Layout = LAYOUT[p.card.layout] || Duo;
  const frame = reduce ? "none" : p.card.frame || "none";
  // The owner's card motion (tilt, float, breathe) and entrance style.
  const motion = reduce ? "none" : p.card.motion || (p.card.tilt ? "tilt" : "none");
  const entrance = p.card.entrance && p.card.entrance !== "none" ? p.card.entrance : "rise";
  // A soft spotlight follows the pointer across cards; tilt leans the main card.
  const follow = (event) => {
    if (reduce || event.pointerType === "touch") return;
    const card = event.target.closest?.(".st-card, .st-cell");
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - r.left}px`);
      card.style.setProperty("--my", `${event.clientY - r.top}px`);
    }
    if (motion === "tilt") {
      const main = event.currentTarget.querySelector(".st-main");
      if (!main) return;
      const r = main.getBoundingClientRect();
      main.style.setProperty("--rx", `${(((event.clientY - r.top) / r.height) - 0.5) * -7}deg`);
      main.style.setProperty("--ry", `${(((event.clientX - r.left) / r.width) - 0.5) * 9}deg`);
    }
  };
  const settle = (event) => {
    const main = event.currentTarget.querySelector(".st-main");
    main?.style.setProperty("--rx", "0deg");
    main?.style.setProperty("--ry", "0deg");
  };
  return (
    <div className="st-stage" data-testid="profile-card" data-stage={p.card.layout} data-motion={motion} data-entrance={entrance} data-still={reduce || undefined} style={stageVars(p)} onPointerMove={follow} onPointerLeave={settle}>
      <Layout p={p} frame={frame} reduce={reduce} />
      <CornerPlayer p={p} />
    </div>
  );
}

// One link exactly as visitors get it, on the page's own card, for the
// editor's add and edit dialog.
export function StageLinkPreview({ p, link }) {
  const social = link.platform !== "website" && !isSection(link);
  const one = { ...p, links: [link] };
  return (
    <div className="st-stage" data-still="" style={{ ...stageVars(p), background: hexA(p.card.cardColor, Math.max(0.9, p.card.alpha)), borderRadius: 14, padding: 16 }} data-testid="link-preview">
      {social ? <Icons p={one} links={[link]} size={30} /> : <Pills p={one} links={[link]} />}
    </div>
  );
}
