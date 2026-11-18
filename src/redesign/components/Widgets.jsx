import { useState } from "react";
import { Copy, UserPlus } from "lucide-react";
import { iconUrl } from "../lib/catalog";
import { discordBadgeLabels } from "../../shared/discordProfile";

const hexA = (hex, a) => {
  const h = (hex || "#000000").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
export { hexA };

const safeBannerCssUrl = (raw) => {
  const s = String(raw || "").trim();
  if (!s || !/^(https?:\/\/|\/)/i.test(s)) return "";
  return s.replace(/["'()\\\r\n]/g, "");
};

// A slim Discord row: picture, name, handle, and add/copy buttons. Used by the
// new layouts and as the compact Discord widget everywhere. `bare` drops the
// row's own background, for layouts that already sit it on a card.
export const DiscordPresence = ({ cfg, bare = false, textColor = "#ffffff" }) => {
  const [copied, setCopied] = useState(false);
  const handle = String(cfg.handle || "").replace(/^@/, "").trim();
  const name = cfg.username || handle || "Discord user";
  const userId = /^\d{17,20}$/.test(String(cfg.userId || "")) ? String(cfg.userId) : "";
  const accent = cfg.accent || "#5865f2";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(handle);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard blocked */ }
  };
  return (
    <div
      data-testid="widget-discord"
      data-bare={bare || undefined}
      className="upet-presence"
      style={{ color: textColor, "--presence-accent": accent, ...(bare ? {} : { background: hexA("#0a1422", cfg.alpha ?? 0.5), borderRadius: Math.min(cfg.radius ?? 16, 22), border: `1px solid ${hexA("#ffffff", 0.1)}`, boxShadow: cfg.glow ? `0 0 ${Math.round(cfg.glow * 28)}px ${hexA(accent, cfg.glow * 0.45)}` : undefined }) }}
    >
      <span className="upet-presence-avatar">
        <span className="upet-presence-img">{cfg.avatar ? <img src={cfg.avatar} alt="" /> : <img src={iconUrl("discord", "ffffff")} alt="" className="upet-presence-glyph" />}</span>
        {cfg.decoration && <img src={cfg.decoration} alt="" className="upet-presence-deco" />}
        <span className="upet-presence-mark" aria-hidden="true"><img src={iconUrl("discord", "ffffff")} alt="" /></span>
      </span>
      <span className="upet-presence-text">
        <span className="upet-presence-name">
          <span className="truncate">{name}</span>
          {cfg.guildTag && <span className="upet-presence-tag" title="Server tag">{cfg.guildBadge && <img src={cfg.guildBadge} alt="" />}{cfg.guildTag}</span>}
        </span>
        <span className="upet-presence-sub" aria-live="polite">{copied ? "Username copied" : handle ? `@${handle} · Discord` : "On Discord"}</span>
      </span>
      {userId && (
        <a href={`https://discord.com/users/${userId}`} target="_blank" rel="noopener noreferrer" className="upet-presence-btn" aria-label={`Open ${handle || name}'s Discord profile to add them as a friend`} title="Add on Discord">
          <UserPlus aria-hidden="true" />
        </a>
      )}
      {handle && (
        <button type="button" onClick={copy} className="upet-presence-btn" aria-label="Copy Discord username" title="Copy username">
          <Copy aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

// The Discord widget: the slim row, or with "expanded" the same row under a
// thin banner strip, with the account's public Discord badges.
export const DiscordWidget = ({ cfg }) => {
  if (cfg.layout !== "expanded") return <DiscordPresence cfg={cfg} />;
  const badges = cfg.showBadges === false ? [] : discordBadgeLabels(cfg.publicFlags);
  const bannerUrl = safeBannerCssUrl(cfg.banner);
  const accent = cfg.accent || "#5865f2";
  return (
    <div className="upet-widget-card" style={{ background: hexA("#0a1422", cfg.alpha ?? 0.5), borderRadius: Math.min(cfg.radius ?? 16, 22), boxShadow: cfg.glow ? `0 0 ${Math.round(cfg.glow * 28)}px ${hexA(accent, cfg.glow * 0.45)}` : undefined }}>
      <div className="upet-widget-strip" style={{ background: cfg.showBanner !== false && bannerUrl ? `url("${bannerUrl}") center / cover` : `radial-gradient(circle at 80% 0%, ${hexA(accent, 0.55)}, transparent 60%), linear-gradient(125deg, #151a32, #22214b)` }} />
      <DiscordPresence cfg={cfg} bare />
      {badges.length > 0 && (
        <div className="upet-widget-chips" aria-label="Discord public badges">
          {badges.map((badge) => <span key={badge}>{badge}</span>)}
        </div>
      )}
    </div>
  );
};

const tiktokVideoId = (url = "") => (url.match(/video\/(\d+)/) || [])[1];

// TikTok: the same slim row as Discord, with a Follow button, and the video
// underneath when one is set.
export const TikTokWidget = ({ cfg }) => {
  const vid = tiktokVideoId(cfg.videoUrl);
  const handle = (cfg.username || "").replace("@", "");
  const accent = cfg.accent || "#25f4ee";
  return (
    <div data-testid="widget-tiktok" className="upet-widget-card" style={{ background: hexA("#0a1422", cfg.alpha ?? 0.5), borderRadius: Math.min(cfg.radius ?? 16, 22) }}>
      <div className="upet-presence" data-bare="" style={{ color: "#ffffff", "--presence-accent": accent }}>
        <span className="upet-presence-avatar">
          <span className="upet-presence-img upet-presence-tiktok"><img src={iconUrl("tiktok", "ffffff")} alt="" className="upet-presence-glyph" style={{ filter: `drop-shadow(1px 1px 0 #fe2c55) drop-shadow(-1px -1px 0 ${accent})` }} /></span>
        </span>
        <span className="upet-presence-text">
          <span className="upet-presence-name"><span className="truncate">@{handle || "username"}</span></span>
          <span className="upet-presence-sub">TikTok</span>
        </span>
        <a href={`https://www.tiktok.com/@${encodeURIComponent(handle)}`} target="_blank" rel="noreferrer" className="upet-widget-follow" style={{ background: accent }}>Follow</a>
      </div>
      {vid && <iframe title="TikTok video" src={`https://www.tiktok.com/embed/v2/${vid}`} className="upet-widget-video" allow="encrypted-media" />}
    </div>
  );
};
