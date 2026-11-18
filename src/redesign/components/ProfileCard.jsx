import {
  AnimatePresence,
  motion,
  useSpring,
  useReducedMotion,
  useMotionValue,
  useAnimationFrame,
} from "framer-motion";
import { CursorFx, useMotionPreference } from "./EffectRenderer";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Play,
  Pause,
  Music2,
  ChevronDown,
  MapPin,
  X,
  Captions,
  SkipBack,
  SkipForward,
  ArrowUpRight,
  Eye,
  Languages,
  CalendarDays,
  Check,
  Copy,
} from "lucide-react";
import {
  Avatar,
  BadgeIcon,
  isVideoMedia,
  BackgroundFx,
  FxText,
  MediaLayer,
  OverlayFx,
  Tip,
} from "./ProfileBits";
import { DiscordWidget, TikTokWidget, hexA } from "./Widgets";
import { platformName } from "../lib/platforms";
import { isSection, isCopy, copyText } from "../lib/links";
import PlatformIcon from "./PlatformIcon";
import { BRAND, BADGES } from "../lib/catalog";
import { activeLyricIndex, nextLyricIndex, waitingForLyric } from "../lib/lyrics";
import StreamingPlayer from "./StreamingPlayer";
import ProfileFloatingLayer from "./ProfileFloatingLayer";
import { useProfileFont, nameStyle, profileFontFamily } from "../lib/profileFonts";
import { pointerCss } from "../lib/pointers";
import { LinkTile, ClockTile, NoteTile, CountdownTile, ImageTile, boardTiles, tileStyle, liveLinks } from "./ProfileTiles";
import { PageDots, PageView, PageReveal, pageDotsSide, stacksPages } from "./ProfilePages";
import { StageCard } from "./ProfileStage";
import { STAGE_LAYOUTS } from "../lib/effectRegistry";

const formatTime = (seconds) => {
  const safe = Math.max(0, Number(seconds) || 0);
  return `${Math.floor(safe / 60)}:${String(Math.floor(safe % 60)).padStart(2, "0")}`;
};

const AudioSeek = ({ audio, value, max, onChange, className = "" }) => {
  const seekable = Number.isFinite(max) && max > 0;
  const safeMax = seekable ? max : 1;
  const progress = Math.max(
    0,
    Math.min(100, ((Number(value) || 0) / safeMax) * 100),
  );
  const height = audio.playerProgressHeight ?? 4;
  const color = audio.playerProgressColor || "#6cc4ff";
  const rounded = audio.playerProgressStyle !== "line";
  const glow = audio.playerProgressStyle === "glow" || audio.playerProgressGlow;
  return (
    <label
      className={`relative block cursor-pointer py-2 ${className}`}
      style={{ minHeight: Math.max(16, height + 8) }}
    >
      <span
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 bg-white/10"
        style={{ height, borderRadius: rounded ? 999 : 0 }}
      >
        <span
          className="absolute inset-y-0 left-0"
          style={{
            width: `${progress}%`,
            borderRadius: rounded ? 999 : 0,
            background: color,
            boxShadow: glow ? `0 0 10px ${color}` : undefined,
          }}
        />
        {audio.playerProgressStyle === "rounded" && (
          <span
            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-black/60"
            style={{ left: `${progress}%`, background: color }}
          />
        )}
      </span>
      <input
        aria-label="Seek song"
        disabled={!seekable}
        type="range"
        min="0"
        max={safeMax}
        step="0.1"
        value={Math.min(Number(value) || 0, safeMax)}
        onChange={(event) => onChange(Number(event.target.value))}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </label>
  );
};

const lyricStyle = (audio, index, active, accent) => ({
  color:
    audio.lyrics?.textEffect === "gradient" && index === active
      ? "transparent"
      : index === active
        ? audio.lyrics?.activeColor || "#ffffff"
        : audio.lyrics?.textColor || "rgba(255,255,255,.38)",
  fontSize: `${((audio.lyrics?.textSize || 18) * (index === active ? 1.08 : 1)) / 16}rem`,
  fontWeight: index === active ? 700 : 500,
  transform: index === active ? "scale(1.02)" : "scale(1)",
  textShadow:
    audio.lyrics?.textEffect === "glow" && index === active
      ? `0 0 18px ${accent}`
      : undefined,
  opacity: audio.lyrics?.textEffect === "fade" && index !== active ? 0.45 : 1,
  background:
    audio.lyrics?.textEffect === "gradient" && index === active
      ? `linear-gradient(90deg, ${audio.lyrics?.activeColor || "#fff"}, ${accent})`
      : undefined,
  backgroundClip:
    audio.lyrics?.textEffect === "gradient" && index === active
      ? "text"
      : undefined,
});

const LyricWaiting = ({ accent, reducedMotion = false }) => {
  const reduce = useReducedMotion() || reducedMotion;
  return (
    <span
      data-testid="profile-lyrics-waiting"
      role="status"
      aria-label="Waiting for the next lyric"
      className="inline-flex items-center justify-center gap-2 py-4"
    >
      {[0, 1, 2].map((index) => (
        <motion.span
          key={index}
          className="h-2.5 w-2.5 rounded-full"
          style={{ background: accent }}
          animate={
            reduce
              ? { opacity: 0.6 }
              : {
                  opacity: [0.28, 1, 0.28],
                  y: [0, -4, 0],
                  scale: [0.82, 1, 0.82],
                }
          }
          transition={{
            duration: 1.25,
            delay: index * 0.18,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </span>
  );
};
const RecordArtwork = ({ playing, children, className, style }) => {
  const angle = useMotionValue(0);
  const reduce = useReducedMotion();
  useAnimationFrame((_, delta) => {
    if (playing && !reduce && !document.hidden)
      angle.set((angle.get() + Math.min(delta, 50) * 0.04) % 360);
  });
  return (
    <motion.div className={className} style={{ ...style, rotate: angle }}>
      {children}
    </motion.div>
  );
};

const LyricsSheet = ({
  audio,
  currentTime,
  duration,
  playing,
  accent,
  audioRef,
  mobile = false,
  inline = false,
  onToggle,
  onClose,
}) => {
  const reduce = useReducedMotion() || audio.reducedMotion;
  const lines = audio.lyrics?.lines || [];
  const active = activeLyricIndex(lines, currentTime);
  const waiting = waitingForLyric(lines, currentTime);
  const playerText = audio.expandedTextColor || "#ffffff";
  const playerBg = audio.expandedBackground || "#111319";
  const playerEffect = audio.expandedEffect || "none";
  const artworkStyle = audio.expandedStyle || "vinyl";
  const showLyrics = Boolean(audio.lyrics?.enabled);
  const lyricsInsideDesktop =
    audio.expandedShowLyrics !== false && audio.lyrics?.display === "player";
  useEffect(() => {
    if (inline) return;
    const close = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose, inline]);
  useEffect(() => {
    if (inline) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previous;
    };
  }, [inline]);
  const panelStyle = {
    maxWidth: inline || mobile ? "100%" : `${audio.expandedWidth ?? 512}px`,
    borderRadius: `${mobile ? Math.min(audio.expandedRadius ?? 30, 24) : (audio.expandedRadius ?? 30)}px`,
    color: playerText,
    backgroundColor: hexA(playerBg, audio.expandedOpacity ?? 0.98),
    backgroundImage:
      playerEffect === "gradient"
        ? `radial-gradient(circle at 50% 0%, ${hexA(accent, 0.4)}, transparent 56%)`
        : undefined,
    backdropFilter: `blur(${(audio.expandedBlur ?? 16) + (playerEffect === "glass" ? 10 : 0)}px)`,
    WebkitBackdropFilter: `blur(${(audio.expandedBlur ?? 16) + (playerEffect === "glass" ? 10 : 0)}px)`,
    boxShadow:
      playerEffect === "glow"
        ? `0 0 55px ${hexA(accent, 0.42)}, 0 28px 80px rgba(0,0,0,.5)`
        : "0 28px 80px rgba(0,0,0,.5)",
  };
  const artworkSize = inline ? Math.min(audio.expandedArtworkSize ?? 250, 128) : mobile
    ? Math.min(audio.expandedArtworkSize ?? 250, 188)
    : Math.min(audio.expandedArtworkSize ?? 250, 330);
  const artwork =
    artworkStyle === "minimal" ? null : (
      <RecordArtwork
        playing={artworkStyle === "vinyl" && playing && !reduce}
        className={`relative mx-auto mb-4 grid aspect-square max-w-full place-items-center overflow-hidden sm:mb-6 ${artworkStyle === "vinyl" ? "rounded-full border border-white/10 bg-[repeating-radial-gradient(circle,#181a20_0px,#181a20_2px,#0a0b0e_3px,#0a0b0e_6px)]" : "rounded-[20px] border border-white/10 bg-white/5 sm:rounded-[24px]"}`}
        style={{ width: artworkSize }}
      >
        {artworkStyle === "vinyl" && (
          <div className="absolute inset-[22%] rounded-full border border-white/10 bg-[repeating-radial-gradient(circle,#21242a_0px,#21242a_1px,#111319_2px,#111319_4px)]" />
        )}
        <div
          className={`${artworkStyle === "vinyl" ? "relative z-[1] h-[48%] w-[48%] rounded-full border-[5px] border-[#08090c]" : "h-full w-full"} overflow-hidden bg-white/10 shadow-lg`}
        >
          {audio.cover ? (
            <img
              src={audio.cover}
              alt={`${audio.title || "Track"} cover art`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="grid h-full w-full place-items-center"
              style={{ background: `${accent}30` }}
            >
              <Music2 className="h-9 w-9" style={{ color: accent }} />
            </div>
          )}
        </div>
        {artworkStyle === "vinyl" && (
          <span className="absolute h-2 w-2 rounded-full bg-white/70" />
        )}
      </RecordArtwork>
    );
  return (
    <div
      className={inline ? "upet-inline-music" : "fixed inset-0 z-[100] grid place-items-end bg-black/80 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))] backdrop-blur-md sm:place-items-center sm:p-5"}
      role={inline ? "region" : "dialog"}
      aria-modal={inline ? undefined : true}
      aria-label={`${audio.title || "Track"} player and lyrics`}
      onMouseDown={(event) => {
        if (!inline && event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={inline ? "relative h-full w-full overflow-hidden border border-white/15" : "relative max-h-[calc(100svh-24px)] w-full overscroll-contain overflow-y-auto border border-white/15 sm:max-h-[90svh]"}
        style={panelStyle}
      >
        <header
          className="sticky top-0 z-10 flex items-center gap-3 border-b border-white/10 px-4 py-3 backdrop-blur sm:p-4"
          style={{ background: hexA(playerBg, 0.92) }}
        >
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[.22em] opacity-40">
              Now playing
            </p>
            <h3 className="truncate profile-display text-[1rem]/[1.5rem] font-bold">
              {audio.title || "Untitled"}
            </h3>
            <p className="truncate text-[0.75rem]/[1rem] opacity-55">
              {audio.artist || "Unknown artist"}
            </p>
          </div>
          {!inline && <button
            type="button"
            onClick={onClose}
            aria-label="Close player"
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 opacity-70 hover:bg-white/20 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>}
        </header>
        {mobile && showLyrics && (active >= 0 || waiting) && (
          <div
            data-testid="profile-mobile-current-lyric"
            className="sticky top-[65px] z-[9] border-b border-white/10 px-4 py-3 text-center backdrop-blur-xl"
            style={{ background: hexA(playerBg, 0.92) }}
          >
            {waiting ? (
              <LyricWaiting
                accent={accent}
                reducedMotion={audio.reducedMotion}
              />
            ) : (
              <>
                <motion.p
                  key={lines[active].id}
                  initial={
                    !reduce && audio.lyrics?.popout !== false
                      ? { opacity: 0, y: 12, filter: "blur(5px)" }
                      : false
                  }
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{
                    duration: reduce ? 0 : 0.45,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="break-words text-[1.25rem]/[1.75rem] font-bold leading-tight"
                  style={{
                    ...lyricStyle(audio, active, active, accent),
                    fontSize: `${Math.min(30, Math.max(20, (audio.lyrics?.textSize || 18) * 0.72))}px`,
                  }}
                >
                  {lines[active].text}
                </motion.p>
                {lines[active + 1] && (
                  <p className="mt-2 truncate text-[0.875rem]/[1.25rem] opacity-30">
                    {lines[active + 1].text}
                  </p>
                )}
              </>
            )}
          </div>
        )}
        <div className={inline ? "upet-inline-music-body px-5 py-4" : "px-4 pb-4 pt-4 sm:px-6 sm:pb-7 sm:pt-6"}>
          {artwork}
          {artworkStyle === "minimal" && (
            <div
              className="mx-auto mb-7 h-1 w-20 rounded-full"
              style={{ background: accent }}
            />
          )}
          <div className="flex items-center gap-3 text-[11px] opacity-50">
            {audio.expandedShowTimes !== false && (
              <span>{formatTime(currentTime)}</span>
            )}
            <AudioSeek
              audio={audio}
              value={currentTime}
              max={duration}
              onChange={(value) => {
                if (audioRef.current) audioRef.current.currentTime = value;
              }}
              className="min-w-0 flex-1"
            />
            {audio.expandedShowTimes !== false && (
              <span>{formatTime(duration)}</span>
            )}
          </div>
          <div className="mt-2 flex items-center justify-center gap-7 sm:mt-3">
            {audio.expandedShowSkip !== false && (
              <button
                type="button"
                aria-label="Back 10 seconds"
                onClick={() => {
                  if (audioRef.current)
                    audioRef.current.currentTime = Math.max(
                      0,
                      currentTime - 10,
                    );
                }}
                className="grid h-10 w-10 place-items-center rounded-full bg-white/5 opacity-70 hover:opacity-100"
              >
                <SkipBack className="h-5 w-5" />
              </button>
            )}
            <button
              type="button"
              data-testid="profile-audio-toggle"
              onClick={onToggle}
              aria-label={playing ? "Pause" : "Play"}
              className="grid h-12 w-12 place-items-center rounded-full text-black"
              style={{ background: accent }}
            >
              {playing ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5" />
              )}
            </button>
            {audio.expandedShowSkip !== false && (
              <button
                type="button"
                aria-label="Forward 10 seconds"
                onClick={() => {
                  if (audioRef.current)
                    audioRef.current.currentTime = Math.min(
                      duration || currentTime + 10,
                      currentTime + 10,
                    );
                }}
                className="grid h-10 w-10 place-items-center rounded-full bg-white/5 opacity-70 hover:opacity-100"
              >
                <SkipForward className="h-5 w-5" />
              </button>
            )}
          </div>
          {inline && showLyrics && <div className="upet-inline-lyrics" aria-label="Synced lyrics" data-testid="showcase-lyrics" style={{textAlign:audio.lyrics.alignment || 'center'}}>
            {waiting ? <LyricWaiting accent={accent} reducedMotion={audio.reducedMotion} /> : active >= 0 ? lines.slice(Math.max(0,active-1),active+2).map(line => {
              const index=lines.indexOf(line);
              return <motion.p key={line.id} data-active-lyric={index===active ? 'true' : 'false'} initial={false} animate={{opacity:index===active ? 1 : .35}} transition={{duration:reduce ? 0 : .3}} style={{...lyricStyle(audio,index,active,accent),fontSize:index===active ? 'clamp(20px,2.2vw,30px)' : '14px'}}>{line.text}</motion.p>;
            }) : <p className="text-[0.875rem]/[1.25rem] opacity-50">Lyrics appear with the song.</p>}
          </div>}
          {!inline && !mobile && showLyrics && lyricsInsideDesktop && (
            <div className="mt-7 border-t border-white/10 pt-5">
              <p className="mb-4 text-center text-[10px] font-semibold uppercase tracking-[.22em] opacity-40">
                Lyrics
              </p>
              <div
                className="max-h-[30svh] space-y-3 overflow-y-auto px-2"
                style={{ textAlign: audio.lyrics.alignment || "center" }}
              >
                {waiting ? (
                  <div className="text-center">
                    <LyricWaiting
                      accent={accent}
                      reducedMotion={audio.reducedMotion}
                    />
                  </div>
                ) : (
                  lines.map((line, index) => (
                    <motion.p
                      key={line.id}
                      initial={false}
                      animate={lyricStyle(audio, index, active, accent)}
                      transition={{ duration: reduce ? 0 : 0.3 }}
                    >
                      {line.text}
                    </motion.p>
                  ))
                )}
                {!lines.length && (
                  <p className="text-center text-[0.875rem]/[1.25rem] opacity-45">
                    Lyrics haven’t been added yet.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
        <div
          style={{
            height: audio.playerProgressHeight ?? 4,
            background: audio.playerProgressColor || accent,
            boxShadow: audio.playerProgressGlow
              ? `0 0 12px ${audio.playerProgressColor || accent}`
              : undefined,
          }}
        />
      </section>
    </div>
  );
};

const SideLyrics = ({ audio, currentTime, accent, side, cardWidth = 440 }) => {
  const reduce = useReducedMotion() || audio.reducedMotion;
  if (
    !audio.lyrics?.enabled ||
    audio.lyrics.display !== side ||
    !audio.lyrics.lines?.length
  )
    return null;
  const lines = audio.lyrics.lines;
  const active = activeLyricIndex(lines, currentTime);
  const waiting = waitingForLyric(lines, currentTime);
  const focus = active;
  if (focus < 0 && !waiting) return null;
  const visible = lines.slice(
    Math.max(0, focus - 1),
    Math.min(lines.length, focus + 2),
  );
  const vertical = audio.lyrics.sideVertical || "center";
  const position =
    vertical === "top"
      ? "top-[13%]"
      : vertical === "bottom"
        ? "bottom-[13%]"
        : "top-1/2 -translate-y-1/2";
  const activeSize = audio.lyrics.sideTextSize || 56;
  return (
    <aside
      data-testid="profile-side-lyrics"
      data-lyrics-on-pages={audio.lyrics.onPages || "show"}
      aria-label="Synced lyrics"
      className={`upet-side-lyrics pointer-events-none absolute ${side === "left" ? "left-[var(--lyric-inset)]" : "right-[var(--lyric-inset)]"} ${position} z-20`}
      style={{
        "--lyric-width": `${audio.lyrics.sideWidth || 420}px`,
        "--lyric-inset": `${audio.lyrics.sideInset ?? 4}cqw`,
        "--profile-half": `${cardWidth / 2}px`,
        textAlign:
          audio.lyrics.alignment || (side === "left" ? "right" : "left"),
      }}
    >
      <div className="space-y-5">
        {waiting ? (
          <LyricWaiting accent={accent} reducedMotion={audio.reducedMotion} />
        ) : (
          visible.map((line) => {
            const index = lines.indexOf(line);
            const isFocus = index === focus;
            const isActive = index === active;
            return (
              <motion.p
                key={line.id}
                initial={
                  !reduce && isActive && audio.lyrics.popout !== false
                    ? { opacity: 0, y: 14, filter: "blur(6px)" }
                    : false
                }
                animate={{
                  opacity: isActive ? 1 : isFocus ? 0.5 : 0.28,
                  y: 0,
                  filter: "blur(0px)",
                }}
                transition={{
                  duration: reduce ? 0 : 0.48,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="break-words leading-[1.05]"
                style={{
                  ...lyricStyle(audio, index, active, accent),
                  fontSize: `${isFocus ? activeSize : Math.max(16, activeSize * 0.48)}px`,
                  lineHeight: isFocus ? 1.03 : 1.18,
                }}
              >
                {line.text}
              </motion.p>
            );
          })
        )}
      </div>
    </aside>
  );
};

const hasSyncedLines = (lines) => (lines || []).some((line) => line.synced !== false);

// The current line in the owner's colours and text effect.
const currentLineStyle = (lyrics, accent) => {
  const ink = lyrics.activeColor || "#ffffff";
  const effect = lyrics.textEffect || "none";
  return effect === "gradient"
    ? { color: "transparent", backgroundImage: `linear-gradient(90deg, ${ink}, ${accent})`, WebkitBackgroundClip: "text", backgroundClip: "text" }
    : { color: ink, textShadow: effect === "glow" ? `0 0 18px ${accent}` : undefined };
};

// Lyrics as captions across the top or bottom of the screen, like subtitles:
// shown once the song has started, and empty between lines.
const CaptionLyrics = ({ audio, currentTime, playing, accent, place, narrowOnly = false }) => {
  const reduce = useReducedMotion() || audio.reducedMotion;
  const lyrics = audio.lyrics || {};
  const lines = lyrics.lines || [];
  if (!lyrics.enabled || !hasSyncedLines(lines) || (!playing && currentTime === 0)) return null;
  const active = activeLyricIndex(lines, currentTime);
  const line = active >= 0 ? lines[active] : null;
  const backdrop = lyrics.captionBackdrop !== false;
  const lift = place === "top" ? -8 : 8;
  return (
    <aside
      data-testid="profile-lyric-captions"
      data-lyrics-on-pages={lyrics.onPages || "show"}
      aria-label="Synced lyrics"
      className={`pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4 ${place === "top" ? "top-[max(4.5rem,calc(env(safe-area-inset-top)+3.5rem))]" : "bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+4.25rem))]"} ${narrowOnly ? "upet-lyrics-narrow-only" : ""}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {line && (
          <motion.p
            key={line.id}
            initial={reduce ? false : { opacity: 0, y: lift }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -lift / 2 }}
            transition={{ duration: reduce ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-[min(92%,44rem)] break-words text-center font-bold"
            style={{ fontSize: `${lyrics.captionSize || 28}px`, lineHeight: 1.22 }}
          >
            <span
              style={backdrop ? { background: "rgba(0,0,0,.58)", padding: "0.1em 0.45em", borderRadius: "0.4em", WebkitBoxDecorationBreak: "clone", boxDecorationBreak: "clone" } : { textShadow: "0 2px 12px rgba(0,0,0,.8)" }}
            >
              <span style={currentLineStyle(lyrics, accent)}>{line.text}</span>
            </span>
          </motion.p>
        )}
      </AnimatePresence>
    </aside>
  );
};

// Lyrics under the player: the line before, the current line, the next one.
// Before the song starts, and between lines, the next line waits faintly.
const InlineLyrics = ({ audio, currentTime, accent, narrowOnly = false }) => {
  const lyrics = audio.lyrics || {};
  const lines = lyrics.lines || [];
  if (!lyrics.enabled || !hasSyncedLines(lines)) return null;
  const active = activeLyricIndex(lines, currentTime);
  const upcoming = nextLyricIndex(lines, currentTime);
  const focus = active >= 0 ? active : upcoming >= 0 ? upcoming : lines.length - 1;
  const quiet = { color: lyrics.textColor || "#b8c0cc", opacity: 0.6 };
  return (
    <div
      data-testid="profile-inline-lyrics"
      aria-label="Synced lyrics"
      className={`flex h-[5.75rem] w-full min-w-0 flex-col justify-center gap-1 overflow-hidden px-1 ${narrowOnly ? "upet-lyrics-narrow-only" : ""}`}
      style={{ textAlign: lyrics.alignment || "center" }}
    >
      <p className="truncate text-[0.8125rem]/[1.125rem]" style={quiet}>{lines[focus - 1]?.text || "\u00a0"}</p>
      <p className="line-clamp-2 break-words text-[1.0625rem]/[1.375rem] font-bold" style={{ ...currentLineStyle(lyrics, accent), opacity: active >= 0 ? 1 : 0.5 }}>{lines[focus]?.text || "\u00a0"}</p>
      <p className="truncate text-[0.8125rem]/[1.125rem]" style={quiet}>{lines[focus + 1]?.text || "\u00a0"}</p>
    </div>
  );
};

// Bar heights for the stage player's waveform: made up, but always the same for a track.
const waveform = (seed, count = 44) => {
  let h = 2166136261;
  for (const ch of String(seed || "track")) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return Array.from({ length: count }, (_, i) => {
    h = Math.imul(h ^ (i + 1), 2246822507) >>> 0;
    const wave = 0.55 + 0.35 * Math.sin(i / 3.1) * Math.cos(i / 7.3);
    return Math.max(0.18, Math.min(1, wave * 0.7 + ((h % 1000) / 1000) * 0.45));
  });
};

export const AudioBar = ({ audio, accent, cardWidth = 440, showcase = false, skin = "" }) => {
  const ref = useRef(null);
  const host = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [popupVisible, setPopupVisible] = useState(false);
  const [overlayRoot, setOverlayRoot] = useState(null);
  const [mobileViewport, setMobileViewport] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 639px)").matches,
  );
  useEffect(() => {
    setPopupVisible(Boolean(audio.popupOnLoad && audio.src));
  }, [audio.popupOnLoad, audio.src]);
  useEffect(() => {
    if (ref.current) ref.current.volume = audio.volume ?? 0.6;
  }, [audio.volume]);
  useEffect(() => {
    const element = ref.current;
    return () => element?.pause();
  }, [audio.src]);
  useLayoutEffect(() => {
    setOverlayRoot(
      host.current
        ?.closest("[data-profile-scene]")
        ?.querySelector("[data-profile-overlay-root]") || document.body,
    );
  }, [audio.sourceType, audio.src]);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const update = () => setMobileViewport(media.matches);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);
  if (audio.sourceType === "embed" && audio.embedUrl)
    return <StreamingPlayer audio={audio} accent={accent} />;
  if (!audio.src) return null;
  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    setPlaybackError(false);
    if (a.error) a.load();
    if (a.paused)
      a.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    else {
      a.pause();
      setPlaying(false);
    }
  };
  const placement = audio.playerPlacement || "card";
  const floating = placement !== "card";
  const positionClass =
    placement === "left" ? "left-4 sm:left-6" : "right-4 sm:right-6";
  const compactButton = placement === "button";
  // Where the lyrics go. Beside the card needs room; phones (and narrow
  // screens) get the owner's choice for them instead.
  const lyricDisplay = audio.lyrics?.enabled ? audio.lyrics.display || "player" : "";
  const besideCard = lyricDisplay === "left" || lyricDisplay === "right";
  const phonePlace = besideCard ? audio.lyrics.phone || "player" : "";
  const captionPlace = lyricDisplay === "top" || lyricDisplay === "bottom" ? lyricDisplay : "";
  const showInline = lyricDisplay === "card" || phonePlace === "card";
  const mobileSideLyrics = mobileViewport && besideCard && phonePlace === "player";
  const expandedAvailable = Boolean(audio.expandedEnabled) || mobileSideLyrics;
  const openExpanded = () => {
    if (expandedAvailable) setPlayerOpen(true);
  };
  const playerEffect = audio.playerEffect || "none";
  const playerOpacity = audio.playerOpacity ?? 0.3;
  const playerStyle = {
    backgroundColor: hexA(audio.playerBackground || "#000000", playerOpacity),
    backgroundImage:
      playerEffect === "gradient"
        ? `linear-gradient(135deg, ${hexA(audio.playerBackground || "#000000", playerOpacity)}, ${hexA(accent, playerOpacity)})`
        : playerEffect === "scanlines"
          ? `repeating-linear-gradient(0deg, transparent 0 3px, ${hexA("#ffffff", 0.08)} 4px, transparent 5px)`
          : undefined,
    border:
      audio.playerBorder === false
        ? "none"
        : `1px solid ${hexA("#ffffff", 0.1)}`,
    borderRadius: `${audio.playerRadius ?? 12}px`,
    backdropFilter: `blur(${(audio.playerBlur || 0) + (playerEffect === "glass" ? 12 : 0)}px)`,
    WebkitBackdropFilter: `blur(${(audio.playerBlur || 0) + (playerEffect === "glass" ? 12 : 0)}px)`,
    boxShadow:
      playerEffect === "glow"
        ? `0 0 24px ${hexA(accent, 0.45)}`
        : "0 12px 32px rgba(0,0,0,.24)",
    color: audio.playerTextColor || "#ffffff",
    width: `${audio.playerScale ?? 100}%`,
    maxWidth: "100%",
    transformOrigin: compactButton ? "right center" : "center",
  };
  const coverSize = audio.playerCoverSize ?? 36;
  const playerControls = ({ compact = false, isFloating = false } = {}) => (
    <div
      className={`relative flex w-full items-center gap-3 overflow-hidden p-2.5 text-left ${audio.playerShowProgress && !compact ? "pb-6" : ""} ${isFloating && compact ? "w-auto rounded-full" : ""}`}
      style={{ ...playerStyle, width: compact ? "auto" : playerStyle.width }}
    >
      <button
        type="button"
        onClick={openExpanded}
        disabled={!expandedAvailable}
        aria-label={
          expandedAvailable ? "Open music player" : "Expanded player disabled"
        }
        data-testid="profile-player-open"
        data-analytics-feature="Music player"
        className={`relative shrink-0 ${expandedAvailable ? "cursor-pointer" : "cursor-default"}`}
      >
        {audio.playerShowCover !== false && audio.cover ? (
          <img
            src={audio.cover}
            alt=""
            className="rounded-full object-cover"
            style={{
              width: compact ? 48 : coverSize,
              height: compact ? 48 : coverSize,
            }}
          />
        ) : (
          <span
            className="grid place-items-center rounded-full border border-white/20"
            style={{
              width: compact ? 48 : coverSize,
              height: compact ? 48 : coverSize,
            }}
          >
            <Music2
              className="h-4 w-4"
              style={{ color: audio.playerTextColor || "#ffffff" }}
            />
          </span>
        )}
      </button>
      {!compact && (
        <button
          type="button"
          onClick={openExpanded}
          disabled={!expandedAvailable}
          className={`min-w-0 flex-1 text-left ${expandedAvailable ? "cursor-pointer" : "cursor-default"}`}
          style={{ color: audio.playerTextColor || "#ffffff" }}
        >
          <span className="flex items-center gap-1 truncate text-[0.875rem]/[1.25rem] font-semibold">
            <span className="truncate">{audio.title || "Untitled"}</span>
            {audio.lyrics?.enabled && (
              <Captions className="h-3.5 w-3.5 shrink-0" />
            )}
          </span>
          {audio.playerShowArtist !== false && (
            <span className="block truncate text-[11px] opacity-65">
              {audio.artist}
            </span>
          )}
        </button>
      )}
      <button
        data-testid="profile-audio-toggle"
        onClick={toggle}
        aria-label={playing ? "Pause" : "Play"}
        className={`grid shrink-0 place-items-center rounded-full text-black ${isFloating ? "h-9 w-9" : "h-8 w-8"}`}
        style={{ background: accent }}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </button>
      {audio.playerShowProgress && !compact && (
        <div
          data-testid="profile-audio-progress"
          className="absolute inset-x-3 bottom-0"
        >
          <AudioSeek
            audio={audio}
            value={currentTime}
            max={duration}
            onChange={(value) => {
              if (ref.current) ref.current.currentTime = value;
            }}
            className="w-full"
          />
        </div>
      )}
    </div>
  );
  // The new layouts' player: square cover, title and artist, a waveform you
  // can click to seek (it fills as the track plays and moves while playing).
  const stagePlayer = () => {
    const bars = waveform(audio.title || audio.src);
    const progress = duration > 0 ? currentTime / duration : 0;
    const seekTo = (ratio) => {
      if (ref.current && duration > 0) ref.current.currentTime = Math.max(0, Math.min(1, ratio)) * duration;
    };
    return (
      <div className="st-player" data-playing={playing || undefined} style={{ "--st-player-accent": accent }}>
        <button type="button" onClick={openExpanded} disabled={!expandedAvailable} className="st-player-cover" aria-label={expandedAvailable ? "Open music player" : undefined} data-testid="profile-player-open" data-analytics-feature="Music player">
          {audio.playerShowCover !== false && audio.cover ? <img src={audio.cover} alt="" /> : <Music2 aria-hidden="true" />}
        </button>
        <div className="st-player-main">
          <p className="st-player-title">
            <span>{audio.title || "Untitled"}</span>
            {audio.playerShowArtist !== false && audio.artist && <span className="st-player-artist"> · {audio.artist}</span>}
            {audio.lyrics?.enabled && <Captions className="st-player-cc" aria-label="Has lyrics" />}
          </p>
          <div className="st-player-track">
            <span className="st-player-time">{formatTime(currentTime)}</span>
            <div
              className="st-wave"
              role="slider"
              tabIndex={0}
              aria-label="Seek"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(currentTime)}
              data-testid="profile-audio-progress"
              onClick={(event) => {
                const r = event.currentTarget.getBoundingClientRect();
                seekTo((event.clientX - r.left) / r.width);
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight") seekTo(progress + 0.05);
                if (event.key === "ArrowLeft") seekTo(progress - 0.05);
              }}
            >
              {bars.map((height, index) => (
                <i key={index} data-on={index / bars.length < progress || undefined} style={{ "--h": height, "--d": `${(index % 9) * 70}ms` }} />
              ))}
            </div>
            <span className="st-player-time">{formatTime(duration)}</span>
          </div>
        </div>
        <button type="button" data-testid="profile-audio-toggle" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="st-player-play">
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </button>
      </div>
    );
  };
  return (
    <>
      <span ref={host} className="hidden" />
      <audio
        ref={ref}
        src={audio.src}
        preload="metadata"
        loop={audio.loop}
        autoPlay={showcase || audio.autoplay}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => { setPlaying(false); setPlaybackError(true); }}
        onLoadedMetadata={() => setDuration(ref.current?.duration || 0)}
        onDurationChange={() => setDuration(ref.current?.duration || 0)}
        onTimeUpdate={() => setCurrentTime(ref.current?.currentTime || 0)}
      />
      {showcase ? <>
        <LyricsSheet inline audio={audio} currentTime={currentTime} duration={duration} playing={playing} accent={accent} audioRef={ref} onToggle={toggle} />
        <p className="upet-music-play-hint" role="status">{playbackError ? 'The track could not load. Press play to retry.' : playing ? 'Playing meow’s saved track · lyrics follow the song' : 'Press play to hear meow’s song'}</p>
      </> : floating ? (
        <ProfileFloatingLayer
          root={overlayRoot}
          side={placement === "left" ? "left" : "right"}
          compact={compactButton}
          data-testid="profile-audio"
        >
          <div
            className={`flex w-full ${placement === "left" ? "justify-start" : "justify-end"}`}
          >
            {playerControls({ compact: compactButton, isFloating: true })}
          </div>
          {showInline && (
            <div className={`mt-2 rounded-xl bg-black/40 px-2 ${compactButton ? "w-64 max-w-full" : "w-full"}`}>
              <InlineLyrics audio={audio} currentTime={currentTime} accent={accent} narrowOnly={lyricDisplay !== "card"} />
            </div>
          )}
        </ProfileFloatingLayer>
      ) : (
        <div
          data-testid="profile-audio"
          className={showInline ? "flex w-full min-w-0 flex-col items-center gap-1" : "flex w-full min-w-0 justify-center"}
        >
          {skin === "stage" ? stagePlayer() : playerControls()}
          {showInline && <InlineLyrics audio={audio} currentTime={currentTime} accent={accent} narrowOnly={lyricDisplay !== "card"} />}
        </div>
      )}
      {!showcase && popupVisible && (
        <ProfileFloatingLayer
          root={overlayRoot}
          side={audio.popupSide}
          top
          data-testid="profile-audio-popup"
        >
          <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-[#111319]/95 p-3 shadow-2xl backdrop-blur-xl">
            <button
              type="button"
              onClick={() => {
                openExpanded();
                setPopupVisible(false);
              }}
              disabled={!expandedAvailable}
              className={`min-w-0 flex-1 text-left ${expandedAvailable ? "cursor-pointer" : "cursor-default"}`}
            >
              <span className="block truncate text-[0.75rem]/[1rem] font-semibold text-white">
                {audio.title || "Untitled"}
              </span>
              <span className="block truncate text-[11px] text-white/55">
                {audio.artist || "Now on this profile"}
              </span>
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause" : "Play"}
              className="grid h-9 w-9 place-items-center rounded-full text-black"
              style={{ background: accent }}
            >
              {playing ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              aria-label="Dismiss player popup"
              onClick={() => setPopupVisible(false)}
              className="text-white/55 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </ProfileFloatingLayer>
      )}
      {playerOpen &&
        expandedAvailable &&
        typeof document !== "undefined" &&
        createPortal(
          <LyricsSheet
            audio={audio}
            currentTime={currentTime}
            duration={duration}
            playing={playing}
            accent={accent}
            audioRef={ref}
            mobile={mobileViewport}
            onToggle={toggle}
            onClose={() => setPlayerOpen(false)}
          />,
          document.body,
        )}
      {!showcase && overlayRoot &&
        createPortal(
          <>
            <SideLyrics
              audio={audio}
              currentTime={currentTime}
              accent={accent}
              side="left"
              cardWidth={cardWidth}
            />
            <SideLyrics
              audio={audio}
              currentTime={currentTime}
              accent={accent}
              side="right"
              cardWidth={cardWidth}
            />
            {captionPlace && <CaptionLyrics audio={audio} currentTime={currentTime} playing={playing} accent={accent} place={captionPlace} />}
            {phonePlace === "bottom" && <CaptionLyrics audio={audio} currentTime={currentTime} playing={playing} accent={accent} place="bottom" narrowOnly />}
          </>,
          overlayRoot,
        )}
    </>
  );
};

export const LinkIcon = ({ l, ls, accent }) => {
  if (l.icon) return <img src={l.icon} alt="" className="shrink-0 rounded-[22%] object-cover" style={{ width: ls.size, height: ls.size }} />;
  const brand = `#${(BRAND[l.platform] || BRAND.website)[0]}`;
  const color =
    ls.iconColor === "brand"
      ? brand
      : ls.iconColor === "accent"
        ? accent
        : "#ffffff";
  const glow = ls.glowColor || brand;
  const style = {
    width: ls.size,
    height: ls.size,
    filter: ls.glow
      ? `drop-shadow(0 0 ${ls.glow * 10}px ${glow}) drop-shadow(0 0 ${ls.glow * 4}px ${glow})`
      : undefined,
  };
  return (
    <PlatformIcon
      platform={l.platform}
      color={color}
      size={ls.size}
      style={style}
    />
  );
};

// A link: opens its page, or for copy links puts the text on the clipboard.
// `children(copied)` draws the inside, so each look can show "Copied".
export const LinkAction = ({ l, className, style, label, children }) => {
  const [copied, setCopied] = useState(false);
  const shared = { "data-testid": `profile-link-${l.id}`, "data-analytics-feature": "Profile links", "data-highlight": l.highlight ? "true" : undefined, className, style };
  if (isCopy(l)) {
    const copy = async () => {
      if (await copyText(l.copy)) {
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }
    };
    return (
      <button type="button" {...shared} onClick={copy} aria-label={label ? `${label}: copy ${l.copy}` : `Copy ${l.copy}`}>
        {children(copied)}
        <span className="sr-only" aria-live="polite">{copied ? "Copied" : ""}</span>
      </button>
    );
  }
  return <a href={l.url} target="_blank" rel="noreferrer" aria-label={label} {...shared}>{children(false)}</a>;
};

// Round icon buttons, for the icons-only mode and for links set to show as an icon.
const LinkIconRow = ({ p, links }) => {
  const ls = p.linkStyle;
  return (
    <div className="flex flex-wrap justify-center gap-2" data-testid="profile-link-icons">
      {links.filter((l) => !isSection(l)).map((l) => (
        <Tip key={l.id} cfg={p.tooltips} label={l.label}>
          <LinkAction
            l={l}
            label={l.label || platformName(l.platform)}
            className="grid place-items-center bg-white/10 transition-transform hover:-translate-y-0.5 hover:bg-white/20"
            style={{
              width: ls.size + 20,
              height: ls.size + 20,
              borderRadius: ls.radius,
              ...(l.highlight ? { boxShadow: `inset 0 0 0 1.5px ${p.card.accent}` } : {}),
            }}
          >
            {(copied) => (copied ? <Check style={{ width: ls.size, height: ls.size, color: p.card.accent }} aria-hidden="true" /> : <LinkIcon l={l} ls={ls} accent={p.card.accent} />)}
          </LinkAction>
        </Tip>
      ))}
    </div>
  );
};

// A highlighted link stands out in the page's own accent colour.
const highlightStyle = (look, p) => {
  const accent = p.card.accent;
  if (look === "soft") return { "--soft-base": `color-mix(in srgb, ${accent} 26%, ${p.card.cardColor})` };
  return { background: hexA(accent, look === "tile" ? 0.14 : 0.2), boxShadow: `inset 0 0 0 1.5px ${hexA(accent, 0.75)}` };
};

const Links = ({ p, compact }) => {
  const ls = p.linkStyle;
  if (!p.links.some((l) => !isSection(l))) return null;
  if (compact || ls.mode === "icons") return <LinkIconRow p={p} links={p.links} />;
  // Links set to "icon" gather in a row above the buttons.
  const icons = p.links.filter((l) => !isSection(l) && l.display === "icon");
  const rows = icons.length ? p.links.filter((l) => isSection(l) || l.display !== "icon") : p.links;
  // Drop a heading with nothing under it (its links may all be icons or hidden).
  const items = rows.filter((l, i) => !isSection(l) || (rows[i + 1] && !isSection(rows[i + 1])));
  // Half-width links opt a list into two columns; everything else is full width.
  const columns = items.some((l) => !isSection(l) && l.span === "half");
  const tile = ls.look === "tile";
  const soft = ls.look === "soft";
  const list = items.some((l) => !isSection(l)) && (
    <div className={columns ? "grid grid-cols-2 gap-2" : "space-y-2"}>
      {items.map((l, index) => isSection(l) ? (
        <p key={l.id} className={`text-left text-[0.8125rem]/[1.25rem] font-semibold opacity-70 ${index ? "pt-2" : ""} ${columns ? "col-span-2" : ""}`} style={{ color: p.card.textColor }} data-testid={`profile-section-${l.id}`}>
          {l.label}
        </p>
      ) : (
        <LinkAction
          key={l.id}
          l={l}
          className={`${
            soft
              ? "upet-link-soft flex items-center gap-3 px-3.5 py-3 text-[0.875rem]/[1.25rem] font-semibold tracking-[0.02em]"
              : tile
              ? "upet-link-tile flex items-center gap-3 border px-3.5 py-3 text-[0.875rem]/[1.25rem] font-medium"
              : "flex items-center gap-3 border border-white/10 bg-white/5 px-3 py-2.5 text-[0.875rem]/[1.25rem] text-white transition-colors hover:bg-white/10"
          } w-full ${columns && l.span !== "half" ? "col-span-2" : ""}`}
          style={{
            ...(soft
              ? { borderRadius: ls.radius, color: p.card.textColor, "--soft-base": p.card.cardColor, "--link-accent": p.card.accent }
              : tile
              ? { borderRadius: ls.radius, color: p.card.textColor, "--link-line": hexA(p.card.textColor, 0.12), background: hexA(p.card.textColor, 0.045), "--link-accent": p.card.accent }
              : { borderRadius: ls.radius }),
            ...(l.highlight ? highlightStyle(ls.look, p) : {}),
          }}
        >
          {(copied) => (
            <>
              <LinkIcon l={l} ls={ls} accent={p.card.accent} />
              {l.note || copied ? (
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate">{l.label || l.url || l.copy}</span>
                  <span className="block truncate text-[0.75rem]/[1rem] font-normal opacity-60">{copied ? "Copied" : l.note}</span>
                </span>
              ) : (
                <span className="min-w-0 flex-1 truncate text-left">{l.label || l.url || l.copy}</span>
              )}
              {isCopy(l)
                ? <Copy className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />
                : tile && <ArrowUpRight className="upet-link-arrow size-3.5 shrink-0" style={{ color: p.card.accent }} aria-hidden="true" />}
              {l.pinned && <span className="size-1.5 shrink-0 rounded-full" style={{ background: p.card.accent }} aria-label="Pinned" />}
            </>
          )}
        </LinkAction>
      ))}
    </div>
  );
  if (!icons.length) return list;
  return (
    <div className="space-y-3">
      <LinkIconRow p={p} links={icons} />
      {list}
    </div>
  );
};

// One link drawn by the real renderer, on the page's own card colour, for the
// editor's add and edit dialog. What you see is what visitors get.
export function LinkPreview({ p, link }) {
  const font = profileFontFamily(p.card.font, p.card.customFontUrl);
  return (
    <div
      className="rounded-xl p-4"
      data-testid="link-preview"
      style={{ background: hexA(p.card.cardColor, Math.max(0.9, p.card.alpha)), color: p.card.textColor, ...(font ? { fontFamily: font } : {}) }}
    >
      <Links p={{ ...p, links: [link] }} />
    </div>
  );
}

const Widgets = ({ widgets }) => (
  <>
    {widgets.discord.enabled && <DiscordWidget cfg={widgets.discord} />}
    {widgets.tiktok.enabled && <TikTokWidget cfg={widgets.tiktok} />}
  </>
);

const NAME_SIZES = {
  sm: "text-[1.25rem]/[1.75rem]",
  md: "text-[1.5rem]/[2rem]",
  lg: "text-[1.875rem]/[2.25rem]",
  xl: "text-[2.25rem]/[2.5rem]",
};
// The wall header sets the name as a headline, one step up from each size.
const HEADLINE_SIZES = {
  sm: "text-[2rem]/[2.25rem]",
  md: "text-[2.75rem]/[3rem]",
  lg: "text-[3.5rem]/[3.75rem]",
  xl: "text-[4.5rem]/[4.5rem]",
};
const joinedText = (time) => (Number(time) > 0 ? `Joined ${new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(Number(time))}` : "");

const Identity = ({ p, align = "center", avatarSize = 104, hideAvatar = false, headline = false }) => {
  const shown = (p.shownBadges || []).filter((b) => p.badges.includes(b));
  const nameSize = (headline ? HEADLINE_SIZES : NAME_SIZES)[p.card.nameSize || "md"];
  const bioStyle = p.card.bioStyle || "normal";
  const joined = p.card.showJoined ? joinedText(p.joinedAt) : "";
  const meta = [
    p.languages && [Languages, p.languages],
    joined && [CalendarDays, joined],
    p.card.showViews && [Eye, `${Number(p.views || 0).toLocaleString("en-GB")} views`],
  ].filter(Boolean);
  return (
    <div
      className={`flex flex-col gap-1 ${align === "center" ? "items-center text-center" : "items-start text-left"}`}
    >
      {!hideAvatar && <Avatar
        media={p.media.avatar}
        name={p.username}
        size={Math.round(avatarSize * ((p.card.avatarSize || 104) / 104))}
        shape={p.card.avatarShape}
        ring={p.card.avatarRing}
        ringColor={p.card.accent}
        decoration={p.effects.decoration}
        hue={p.effects.decoHue}
        decoSize={p.effects.decoSize}
        className="mb-2"
      />}
      <h2
        className={`profile-display ${nameSize} font-extrabold`}
        style={{ color: p.effects.textColor || p.card.textColor, ...nameStyle(p.card) }}
      >
        <FxText
          fx={p.effects.text}
          speed={p.effects.speed}
          reducedMotion={p.effects.reducedMotion}
          text={p.displayName || p.username}
          style={{
            color: p.effects.textColor || p.card.textColor,
            "--fx-color": p.effects.textColor || p.card.textColor,
            textShadow: p.effects.glow
              ? `0 0 ${p.effects.glow}px ${p.effects.textColor || p.card.accent}`
              : undefined,
          }}
        />
      </h2>
      <div className="text-[0.875rem]/[1.25rem] opacity-60" style={{ color: p.card.textColor }}>
        <FxText
          fx={p.effects.handleText}
          speed={p.effects.speed}
          reducedMotion={p.effects.reducedMotion}
          text={`@${p.username}`}
        />
      </div>
      {shown.length > 0 && (
        <div
          className={`mt-1 flex max-w-full flex-wrap gap-1 ${align === "center" ? "justify-center" : "justify-start"}`}
          data-testid="profile-badges"
        >
          {shown.map((b) => (
            <Tip
              key={b}
              cfg={p.tooltips}
              label={(BADGES.find((x) => x.id === b) || {}).label}
            >
              <BadgeIcon id={b} cfg={p.badgeStyle} />
            </Tip>
          ))}
        </div>
      )}
      {p.bio && (
        <p
          className={`mt-2 ${headline ? "max-w-md" : "max-w-xs"} text-[0.875rem]/[1.25rem] ${bioStyle === "normal" ? "" : "italic"}`}
          style={{ color: hexA(p.card.textColor, 0.8) }}
        >
          <FxText
            fx={p.effects.bioText}
            speed={p.effects.speed}
            reducedMotion={p.effects.reducedMotion}
            text={bioStyle === "quote" ? `\u201c${p.bio}\u201d` : p.bio}
          />
        </p>
      )}
      {p.location && (
        <div
          className="mt-1 flex items-center gap-1 text-[0.75rem]/[1rem] opacity-60"
          style={{ color: p.card.textColor }}
        >
          <MapPin className="h-3 w-3" />
          {p.location}
        </div>
      )}
      {meta.map(([Icon, label]) => (
        <div
          key={label}
          className="flex items-center gap-1 text-[0.75rem]/[1rem] opacity-60"
          style={{ color: p.card.textColor }}
        >
          <Icon className="h-3 w-3" aria-hidden="true" />
          {label}
        </div>
      ))}
    </div>
  );
};

// A moving edge around the card, in the profile's own two colours.
export const CardFrame = ({ kind, p }) => {
  if (!kind || kind === "none") return null;
  return (
    <div
      aria-hidden="true"
      className={`upet-frame upet-frame-${kind}`}
      style={{ borderRadius: p.card.radius, "--frame-a": p.card.accent, "--frame-b": p.effects.color2 || p.card.textColor }}
    >
      {(kind === "corners" || kind === "blueprint") && <><i /><i /><i /><i /></>}
      {kind === "blueprint" && <b />}
    </div>
  );
};

const shellStyle = (c, scale = 1) => ({
  maxWidth: c.width * scale,
  borderRadius: c.radius,
  background: hexA(c.cardColor, c.alpha),
  backdropFilter: `blur(${c.blur}px)`,
  WebkitBackdropFilter: `blur(${c.blur}px)`,
  border: `1px solid ${hexA(c.accent, c.borderAlpha)}`,
  boxShadow: `0 30px 80px -30px ${hexA(c.accent, 0.5)}`,
});

const Shell = ({ p, children, testid = "profile-card" }) => {
  const ref = useRef(null);
  const rotateX = useSpring(0, { stiffness: 150, damping: 24 });
  const rotateY = useSpring(0, { stiffness: 150, damping: 24 });
  const reduce = useMotionPreference() || p.effects.reducedMotion;
  const material = p.card.material || "glass";
  const cardMotion = p.card.motion || (p.card.tilt ? "tilt" : "none");
  const activeMotion =
    reduce || (cardMotion === "tilt" && !p.card.tilt) ? "none" : cardMotion;
  const move = (e) => {
    if (
      (activeMotion !== "tilt" && material !== "foil") ||
      reduce ||
      e.pointerType === "touch"
    )
      return;
    const node = ref.current;
    if (!node) return;
    const r = node.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    if (activeMotion === "tilt") {
      rotateX.set((y - 0.5) * -8);
      rotateY.set((x - 0.5) * 10);
    }
    node.style.setProperty("--card-px", `${x * 100}%`);
    node.style.setProperty("--card-py", `${y * 100}%`);
  };
  const reset = () => {
    rotateX.set(0);
    rotateY.set(0);
  };
  useEffect(() => {
    if (activeMotion !== "tilt") {
      rotateX.jump(0);
      rotateY.jump(0);
    }
  }, [activeMotion, rotateX, rotateY]);
  const style = {
    "--motion-speed": p.effects.speed || 1,
    ...shellStyle(p.card),
    ...(material === "clear"
      ? {
          background: "transparent",
          borderColor: "transparent",
          boxShadow: "none",
          backdropFilter: "none",
        }
      : material === "solid"
        ? { background: p.card.cardColor, backdropFilter: "none" }
        : material === "neon"
          ? {
              boxShadow: `0 0 24px ${hexA(p.card.accent, 0.25)},inset 0 0 20px ${hexA(p.card.accent, 0.08)}`,
              borderColor: p.card.accent,
            }
          : material === "gradient"
            ? {
                background: `linear-gradient(135deg,${hexA(p.card.cardColor, p.card.alpha)},${hexA(p.card.accent, p.card.alpha * 0.45)})`,
              }
            : {}),
  };
  const entrance = reduce ? "none" : p.card.entrance || "none";
  const from = {
    fade: { opacity: 0 },
    rise: { opacity: 0, y: 24 },
    zoom: { opacity: 0, scale: 0.92 },
    blur: { opacity: 0, filter: "blur(12px)" },
    flip: { opacity: 0, rotateY: -78, y: 18 },
    sweep: { opacity: 0, x: -56, skewX: 5 },
    snap: { opacity: 0, scale: 1.08 },
    ripple: { opacity: 0, scale: 0.9 },
  }[entrance];
  // Extra transform channels only exist for the entrances that use them, so
  // the older entrances animate exactly as they always have.
  const settle = {
    flip: { rotateY: 0 },
    sweep: { x: 0, skewX: 0 },
  }[entrance];
  const frame = reduce ? "none" : p.card.frame || "none";
  return (
    <motion.div
      key={entrance}
      className={`mx-auto w-full ${p.card.layout === "crest" ? "pt-14" : ""}`}
      style={{ maxWidth: p.card.width, ...(entrance === "flip" ? { transformPerspective: 1200 } : {}) }}
      initial={from || false}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)", ...settle }}
      transition={{ duration: reduce ? 0 : entrance === "snap" ? 0.38 : 0.85, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.div
        ref={ref}
        data-testid={testid}
        data-material={material}
        data-motion={activeMotion}
        className="upet-card-motion relative w-full p-5"
        style={{ ...style, rotateX, rotateY, transformPerspective: 1200 }}
        animate={
          activeMotion === "float"
            ? { y: [0, -8, 0] }
            : activeMotion === "breathe"
              ? { scale: [1, 1.015, 1] }
              : { y: 0, scale: 1 }
        }
        transition={{
          duration: reduce
            ? 0
            : activeMotion === "float"
              ? 7 / (p.effects.speed || 1)
              : 5 / (p.effects.speed || 1),
          repeat: ["float", "breathe"].includes(activeMotion) ? Infinity : 0,
          ease: "easeInOut",
        }}
        onPointerMove={move}
        onPointerLeave={reset}
      >
        {/* Crest pictures sit over the card edge, so there the content goes above the frame. */}
        <div className={`relative ${p.card.layout === "crest" ? "z-[16]" : "z-10"}`}>{children}</div>
        {(activeMotion === "tilt" || material === "foil") && (
          <div className="upet-card-glare" />
        )}
        <CardFrame kind={frame} p={p} />
        {entrance === "sweep" && <span aria-hidden="true" className="upet-enter-sweep" style={{ borderRadius: p.card.radius, "--frame-a": p.card.accent }} />}
        {entrance === "ripple" && <span aria-hidden="true" className="upet-enter-ripple" style={{ borderRadius: p.card.radius, "--frame-a": p.card.accent }} />}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ borderRadius: p.card.radius }}
        >
          <OverlayFx
            kind={p.effects.overlay}
            amount={p.effects.overlayAmount}
            reducedMotion={reduce}
          />
        </div>
      </motion.div>
    </motion.div>
  );
};

const Body = ({ p }) => {
  const { layout, accent } = p.card;
  if (layout === "split")
    return (
      <div data-profile-layout="split" className="profile-layout-split">
        <div className="profile-layout-identity">
          <Identity p={p} align="left" avatarSize={88} />
        </div>
        <div className="space-y-4">
          <p
            className="text-[9px] uppercase tracking-[.25em] opacity-35"
            style={{ color: p.card.textColor }}
          >
            Find me around
          </p>
          <Links p={p} />
          <AudioBar
            audio={{ ...p.audio, reducedMotion: p.effects.reducedMotion }}
            accent={accent}
            cardWidth={p.card.width}
          />
          <Widgets widgets={p.widgets} />
        </div>
      </div>
    );
  if (layout === "poster")
    return (
      <div data-profile-layout="poster" className="space-y-5">
        <div
          className="relative -mx-5 -mt-5 h-48 overflow-hidden"
          style={{ borderRadius: `${p.card.radius}px ${p.card.radius}px 0 0` }}
        >
          {p.media.banner.src ? (
            <MediaLayer media={p.media.banner} className="absolute inset-0" />
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(ellipse at 30% 0%,${hexA(accent, 0.5)},transparent 70%),${p.card.bgColor}`,
              }}
            />
          )}
          <div className="absolute inset-0 bg-linear-to-t/srgb from-black/50 to-transparent" />
          <div className="absolute bottom-4 left-5 text-[9px] uppercase tracking-[.3em] text-white/50">
            A world of my own
          </div>
        </div>
        <Identity p={p} align="left" avatarSize={88} />
        <div className="h-px bg-white/10" />
        <Links p={p} />
        <AudioBar
          audio={{ ...p.audio, reducedMotion: p.effects.reducedMotion }}
          accent={accent}
          cardWidth={p.card.width}
        />
        <Widgets widgets={p.widgets} />
      </div>
    );
  if (layout === "bento")
    return (
      <div data-profile-layout="bento" className="space-y-3">
        <div className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
          <Identity p={p} avatarSize={80} />
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[.025] p-4">
          <Links p={p} />
        </div>
        {(p.audio.src || p.audio.embedUrl) && (
          <div className="rounded-2xl border border-white/10 bg-white/[.025] p-4">
            <AudioBar
              audio={{ ...p.audio, reducedMotion: p.effects.reducedMotion }}
              accent={accent}
              cardWidth={p.card.width}
            />
          </div>
        )}
        <Widgets widgets={p.widgets} />
      </div>
    );
  if (layout === "crest")
    return (
      <div data-profile-layout="crest" className="space-y-4">
        <div className="-mt-[76px] flex justify-center">
          <div className="rounded-full p-1.5" style={{ background: p.card.material === "clear" ? "transparent" : p.card.cardColor, boxShadow: `0 0 0 1px ${hexA(accent, p.card.borderAlpha)}` }}>
            <Avatar
              media={p.media.avatar}
              name={p.username}
              size={Math.round(100 * ((p.card.avatarSize || 104) / 104))}
              shape={p.card.avatarShape}
              ring={p.card.avatarRing}
              ringColor={accent}
              decoration={p.effects.decoration}
              hue={p.effects.decoHue}
              decoSize={p.effects.decoSize}
            />
          </div>
        </div>
        <Identity p={p} hideAvatar />
        <Links p={p} compact={p.linkStyle.mode !== "list"} />
        <AudioBar
          audio={{ ...p.audio, reducedMotion: p.effects.reducedMotion }}
          accent={accent}
          cardWidth={p.card.width}
        />
        <Widgets widgets={p.widgets} />
      </div>
    );
  if (layout === "compact")
    return (
      <div className="space-y-4">
        <Identity p={{ ...p, bio: "" }} align="left" avatarSize={72} />
        {p.bio && (
          <p
            className="text-left text-[0.875rem]/[1.25rem]"
            style={{ color: hexA(p.card.textColor, 0.8) }}
          >
            <FxText
              fx={p.effects.bioText}
              speed={p.effects.speed}
              reducedMotion={p.effects.reducedMotion}
              text={p.bio}
            />
          </p>
        )}
        <Links p={p} compact />
        <AudioBar
          audio={{ ...p.audio, reducedMotion: p.effects.reducedMotion }}
          accent={accent}
          cardWidth={p.card.width}
        />
        <Widgets widgets={p.widgets} />
      </div>
    );
  return (
    <div className="space-y-4">
      {layout === "banner" && (
        <div
          className="-mx-5 -mt-5 mb-[-52px] h-36 isolate overflow-hidden"
          style={{
            borderTopLeftRadius: p.card.radius,
            borderTopRightRadius: p.card.radius,
            contain: "paint",
            clipPath: `inset(0 round ${p.card.radius}px ${p.card.radius}px 0 0)`,
          }}
        >
          {p.media.banner.src ? (
            <MediaLayer media={p.media.banner} className="h-full w-full" />
          ) : (
            <div className="h-full w-full bg-linear-to-br/srgb from-sky-400/60 to-indigo-500/40" />
          )}
        </div>
      )}
      <Identity p={p} />
      <Links
        p={p}
        compact={layout === "minimal" && p.linkStyle.mode !== "list"}
      />
      <AudioBar
        audio={{ ...p.audio, reducedMotion: p.effects.reducedMotion }}
        accent={accent}
        cardWidth={p.card.width}
      />
      <Widgets widgets={p.widgets} />
    </div>
  );
};

// Wall: a wide header strip over a mosaic of tiles the owner arranges.
export const BoardTile = ({ p, tile }) => {
  if (tile.type === "link") {
    const link = p.links.find((item) => item.id === tile.ref && !isSection(item));
    return link ? <LinkTile p={p} link={link} size={tile.size} /> : null;
  }
  if (tile.type === "clock") return <ClockTile p={p} tile={tile} />;
  if (tile.type === "note") return <NoteTile p={p} tile={tile} />;
  if (tile.type === "countdown") return <CountdownTile p={p} tile={tile} />;
  if (tile.type === "image") return <ImageTile p={p} tile={tile} />;
  if (tile.type === "music") {
    if (!p.audio.src && !p.audio.embedUrl) return null;
    const lyrics = p.audio.lyrics || {};
    return (
      <div className="upet-tile justify-center" data-testid="tile-music" style={tileStyle(p)}>
        <AudioBar
          audio={{ ...p.audio, reducedMotion: p.effects.reducedMotion, playerPlacement: "card", lyrics: { ...lyrics, display: ["left", "right"].includes(lyrics.display) ? "player" : lyrics.display } }}
          accent={p.card.accent}
          cardWidth={p.card.width}
        />
      </div>
    );
  }
  if (tile.type === "discord") return p.widgets.discord.enabled ? <div className="upet-tile-bare" data-testid="tile-discord"><DiscordWidget cfg={p.widgets.discord} /></div> : null;
  if (tile.type === "tiktok") return p.widgets.tiktok.enabled ? <div className="upet-tile-bare" data-testid="tile-tiktok"><TikTokWidget cfg={p.widgets.tiktok} /></div> : null;
  return null;
};
// Widgets size themselves, so they take a full row instead of a fixed cell.
export const tileSpan = (tile) => (["discord", "tiktok"].includes(tile.type) ? "row" : tile.type === "music" && tile.size === "small" ? "wide" : tile.size);

const useWide = (min) => {
  const ref = useRef(null);
  const [wide, setWide] = useState(false);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const measure = () => setWide(node.clientWidth >= min);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [min]);
  return [ref, wide];
};

const BentoBoard = ({ p }) => {
  const reduce = useMotionPreference() || p.effects.reducedMotion;
  const tiles = boardTiles(p);
  const animate = !reduce && (p.card.entrance || "none") !== "none";
  const side = p.card.board === "side";
  const [ref, wide] = useWide(side ? 900 : 640);
  const cardWidth = side ? Math.min(p.card.width, 440) : 1040;
  // The header is too wide to tilt; other motion and the frame still apply.
  const head = { ...p, card: { ...p.card, width: cardWidth, ...(side ? {} : { tilt: false, motion: p.card.motion === "tilt" ? "none" : p.card.motion }) } };
  const banner = p.media.banner.src;
  return (
    <div
      ref={ref}
      data-profile-layout="grid"
      data-arrange={side ? "side" : "wall"}
      data-tiles={tiles.length ? "" : undefined}
      className="upet-board"
      style={{ "--board-card": `${cardWidth}px`, maxWidth: side ? (tiles.length ? cardWidth + 620 : cardWidth) : 1040 }}
    >
      <Shell p={head}>
        {side ? (
          <div className="space-y-4">
            <Identity p={p} />
            <Links p={p} compact />
          </div>
        ) : (
          <div className={`upet-board-head ${wide ? "is-wide" : ""}`}>
            {banner && (
              <div className="upet-board-cover" style={{ borderRadius: p.card.radius, "--cover-fade": p.card.cardColor }}>
                <MediaLayer media={p.media.banner} className="h-full w-full" />
              </div>
            )}
            <Avatar
              media={p.media.avatar}
              name={p.username}
              size={Math.round((wide ? 132 : 104) * ((p.card.avatarSize || 104) / 104))}
              shape={p.card.avatarShape}
              ring={p.card.avatarRing}
              ringColor={p.card.accent}
              decoration={p.effects.decoration}
              hue={p.effects.decoHue}
              decoSize={p.effects.decoSize}
              className="relative"
            />
            <div className="relative min-w-0">
              <Identity p={p} hideAvatar align={wide ? "left" : "center"} headline={wide} />
            </div>
            {p.links.length > 0 && (
              <div className="upet-board-links relative">
                <Links p={p} compact />
              </div>
            )}
          </div>
        )}
      </Shell>
      {tiles.length > 0 && (
        <div className="upet-board-tiles" data-testid="profile-tiles">
          {tiles.map((tile, index) => (
            <motion.div
              key={`${tile.id}-${p.card.entrance}`}
              data-size={tileSpan(tile)}
              initial={animate ? { opacity: 0, y: 18 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: animate ? 0.6 : 0, delay: animate ? 0.12 + index * 0.05 : 0, ease: [0.16, 1, 0.3, 1] }}
            >
              <BoardTile p={p} tile={tile} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ProfileCard = ({ p: source }) => {
  const p = { ...source, links: liveLinks(source.links) };
  if (STAGE_LAYOUTS.includes(p.card.layout)) return <StageCard p={p} />;
  return p.card.layout === "grid" ? (
    <BentoBoard p={p} />
  ) : (
    <Shell p={p}>
      <Body p={p} />
    </Shell>
  );
};

const DesktopFit = ({
  children,
  enabled = false,
  allViewports = false,
  inset = 96,
}) => {
  const holder = useRef(null);
  const inner = useRef(null);
  const [fit, setFit] = useState(null);
  useLayoutEffect(() => {
    if (!enabled) {
      setFit(null);
      return undefined;
    }
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scene = holder.current?.closest("[data-profile-scene]");
        const content = inner.current;
        if (
          !scene ||
          !content ||
          (!allViewports && !window.matchMedia("(min-width: 768px)").matches)
        )
          return setFit(null);
        const naturalHeight = content.offsetHeight;
        const availableHeight = Math.max(240, scene.clientHeight - inset);
        // Never shrink a card below 72%: past that it's unreadable, so the
        // page scrolls instead (see [data-profile-fit="overflow"] in the CSS).
        const scale =
          naturalHeight > 0 ? Math.max(0.72, Math.min(1, availableHeight / naturalHeight)) : 1;
        setFit((current) =>
          current &&
          Math.abs(current.scale - scale) < 0.002 &&
          current.height === naturalHeight
            ? current
            : { scale, height: naturalHeight },
        );
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (inner.current) observer.observe(inner.current);
    const scene = holder.current?.closest("[data-profile-scene]");
    if (scene) observer.observe(scene);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [allViewports, enabled, inset]);
  const fitted = Boolean(fit && fit.scale < 0.999);
  const overflow = Boolean(fit && holder.current && fit.height * fit.scale > Math.max(240, (holder.current.closest("[data-profile-scene]")?.clientHeight || 0) - inset) + 1);
  return (
    <div
      ref={holder}
      data-profile-fit={overflow ? "overflow" : fitted ? "scaled" : "natural"}
      className="relative my-auto w-full shrink-0"
      style={fit ? { height: `${fit.height * fit.scale}px` } : undefined}
    >
      <div
        ref={inner}
        className={fit ? "absolute left-1/2 top-0 w-full" : "w-full"}
        style={
          fit
            ? {
                transform: `translateX(-50%) scale(${fit.scale})`,
                transformOrigin: "top center",
              }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
};

export const SlideshowPage = ({ p: source }) => {
  const p = { ...source, links: liveLinks(source.links) };
  const ref = useRef(null);
  const slides = [
    ["Profile", <Identity p={p} />],
    ["Links", <Links p={p} />],
    [
      "Now",
      <div className="space-y-3">
        <AudioBar
          audio={{ ...p.audio, reducedMotion: p.effects.reducedMotion }}
          accent={p.card.accent}
          cardWidth={p.card.width}
        />
        <Widgets widgets={p.widgets} />
      </div>,
    ],
  ].filter(
    ([k], i) =>
      i === 0 ||
      (k === "Links"
        ? p.links.length
        : p.audio.src ||
          p.audio.embedUrl ||
          p.widgets.discord.enabled ||
          p.widgets.tiktok.enabled),
  );
  const reduce = useReducedMotion();
  const go = (i) =>
    ref.current?.children[i]?.scrollIntoView({
      behavior: reduce ? "instant" : "smooth",
      block: "start",
    });
  return (
    <div
      ref={ref}
      data-testid="slideshow-page"
      className="snap-slides scroll-thin absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-y-contain"
      style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
    >
      {slides.map(([label, content], i) => (
        <section
          key={label}
          className="relative flex min-h-full snap-start items-center justify-center px-4 py-[max(4.5rem,env(safe-area-inset-top))] sm:px-6"
        >
          <DesktopFit enabled>
            <div className="w-full">
              <div className="mb-3 text-center profile-mono text-[10px] uppercase tracking-[0.35em] text-white/50">
                {String(i + 1).padStart(2, "0")} / {label}
              </div>
              <Shell p={p} testid={`slide-${i}`}>
                {content}
              </Shell>
            </div>
          </DesktopFit>
          {i < slides.length - 1 && (
            <button
              data-testid={`slideshow-next-${i}`}
              onClick={() => go(i + 1)}
              className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/70"
            >
              <ChevronDown className="h-6 w-6" />
            </button>
          )}
        </section>
      ))}
    </div>
  );
};

// Stacked pages: notices which section is on screen as the visitor scrolls,
// and scrolls to a section chosen from outside (the dots, the editor or the
// address). While it scrolls itself, the sections it passes are not reported.
function useStackedPages({ stacked, target, onChange, reducedMotion }) {
  const regionRef = useRef(null);
  const shownRef = useRef("");
  const steerUntil = useRef(0);
  const arrived = useRef(false);
  const changeRef = useRef(onChange);
  const [shown, setShown] = useState("");
  const reduce = useReducedMotion() || reducedMotion;
  useEffect(() => {
    changeRef.current = onChange;
  });
  const sectionFor = (slug) => regionRef.current?.querySelector(`[data-page-section="${slug}"]`);
  const scrollToSection = (slug, smooth) => {
    const region = regionRef.current;
    const section = sectionFor(slug);
    if (!region || !section) return false;
    steerUntil.current = Date.now() + 1200;
    shownRef.current = slug;
    setShown(slug);
    region.scrollTo({ top: section.offsetTop, behavior: smooth ? "smooth" : "auto" });
    return true;
  };
  // A dot was pressed: go there, then tell the page (which may update the address).
  const goTo = (slug) => {
    if (scrollToSection(slug, !reduce)) changeRef.current?.(slug);
  };
  useEffect(() => {
    if (!stacked) {
      arrived.current = false;
      shownRef.current = "";
      return undefined;
    }
    const region = regionRef.current;
    const wanted = target || "";
    if (!region || wanted === shownRef.current || !sectionFor(wanted)) {
      arrived.current = true;
      return undefined;
    }
    const first = !arrived.current;
    arrived.current = true;
    scrollToSection(wanted, !first && !reduce);
    if (!first) return undefined;
    // Opened at a page's address: pictures above can still change height as
    // they load, so keep that page in place until the visitor scrolls.
    let stopped = false;
    const stop = () => {
      stopped = true;
    };
    const timers = [150, 450, 1000, 2000].map((ms) =>
      setTimeout(() => {
        const section = sectionFor(wanted);
        if (!stopped && section) region.scrollTo({ top: section.offsetTop });
      }, ms),
    );
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    events.forEach((name) => region.addEventListener(name, stop, { passive: true }));
    return () => {
      timers.forEach(clearTimeout);
      events.forEach((name) => region.removeEventListener(name, stop));
    };
    // scrollToSection and sectionFor only read refs and a state setter.
  }, [stacked, target, reduce]);
  useEffect(() => {
    const region = regionRef.current;
    if (!stacked || !region) return undefined;
    let frame = 0;
    const check = () => {
      frame = 0;
      const line = region.scrollTop + region.clientHeight * 0.4;
      let current = "";
      region.querySelectorAll("[data-page-section]").forEach((section) => {
        if (section.offsetTop <= line) current = section.dataset.pageSection || "";
      });
      if (Date.now() < steerUntil.current) {
        if (current === shownRef.current) steerUntil.current = 0;
        return;
      }
      if (current === shownRef.current) return;
      shownRef.current = current;
      setShown(current);
      changeRef.current?.(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    region.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      region.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [stacked]);
  return { regionRef, shown, goTo };
}

// Page sections leave this much room on each side of a page for side lyrics.
const PAGE_HALF_WIDTH = 360;

export const ProfileScene = ({
  p,
  className = "",
  children,
  scrollable = false,
  fitDesktop = false,
  fitPreview = false,
  activePage,
  onPageChange,
  pageNav = true,
}) => {
  const slideshow = p.card.layout === "slideshow";
  // A board is shown at full size and scrolls; scaling it would soften the text.
  const board = p.card.layout === "grid";
  fitDesktop = fitDesktop && p.card.scrollMode !== "scroll" && !board;
  fitPreview = fitPreview && p.card.scrollMode !== "scroll" && !board;
  const [localPage, setLocalPage] = useState("");
  const pages = slideshow ? [] : p.pages || [];
  // Pages sit under the profile and are reached by scrolling (small home-page
  // previews keep one screen).
  const stacked = scrollable && !fitPreview && stacksPages(p);
  const pageSlug = activePage ?? localPage;
  const changePage = onPageChange || setLocalPage;
  const { regionRef, shown, goTo } = useStackedPages({ stacked, target: pageSlug, onChange: changePage, reducedMotion: p.effects.reducedMotion });
  const page = stacked ? null : pages.find((item) => item.slug === pageSlug);
  const viewing = stacked ? shown : page?.slug || "";
  const dotsSide = pageDotsSide(p);
  const content =
    children ||
    (slideshow ? (
      <SlideshowPage p={p} />
    ) : stacked ? (
      <ProfileCard p={p} />
    ) : (
      <>
        {/* The card stays mounted while a page shows, so its music keeps playing. */}
        <div hidden={Boolean(page)} className="w-full">
          <ProfileCard p={p} />
        </div>
        {page && <PageView p={p} page={page} />}
      </>
    ));
  const pad = "px-4 pb-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.5rem))] pt-[max(1.5rem,env(safe-area-inset-top),var(--preview-safe-top,0px))] sm:px-6 sm:pb-8 sm:pt-[max(2rem,var(--preview-safe-top,0px))]";
  const bg = p.media.background;
  const fontFamily = useProfileFont(p.card.font, p.card.customFontUrl);
  const headlineFamily = useProfileFont(p.card.nameFont, p.card.customFontUrl);
  const pointer = pointerCss(p.effects.cursorPreset, p.effects.cursorColor || p.card.accent, p.media.cursor?.src, { size: p.effects.cursorSize, hotspot: p.effects.cursorHotspot });
  return (
    <div
      data-profile-scene
      data-profile-font={fontFamily ? "" : undefined}
      data-profile-headline={headlineFamily ? "" : undefined}
      data-reduce-motion={p.effects.reducedMotion || undefined}
      data-stacked={stacked || undefined}
      data-viewing-page={viewing || undefined}
      className={`upet-profile-scene relative overflow-hidden ${pointer ? "upet-custom-cursor" : ""} ${className}`}
      style={{
        background: p.card.bgColor,
        ...(fontFamily ? { "--profile-font": fontFamily } : {}),
        ...(headlineFamily ? { "--profile-headline": headlineFamily } : {}),
        ...(pointer ? { "--upet-custom-cursor": pointer } : {}),
        ...(viewing ? { "--content-half": `${PAGE_HALF_WIDTH}px` } : {}),
      }}
    >
      {bg.src && (
        <MediaLayer
          media={bg}
          className="absolute inset-[-20px] h-[calc(100%+40px)] w-[calc(100%+40px)]"
          // Zoom and Size can enlarge the picture but never leave gaps: it always
          // covers the screen (older pages saved Size below 100% when it did nothing).
          style={isVideoMedia(bg) ? undefined : { backgroundSize: "cover", transform: `scale(${Math.max(1, ((bg.zoom || 1) * (bg.size || 100)) / 100)}) rotate(${bg.rotate || 0}deg)` }}
        />
      )}
      {!bg.src && (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(60% 50% at 50% 10%, ${hexA(p.card.accent, 0.35)}, transparent 70%)`,
          }}
        />
      )}
      <BackgroundFx
        settings={p.effects.backgroundSettings}
        kind={p.effects.background}
        amount={p.effects.backgroundAmount}
        color={p.effects.backgroundColor}
        color2={p.effects.color2}
        speed={p.effects.speed}
        reducedMotion={p.effects.reducedMotion}
      />
      {slideshow && !children ? (
        <div className="absolute inset-0 z-10">{content}</div>
      ) : scrollable ? (
        <div
          ref={regionRef}
          data-testid="profile-scroll-region"
          className={`scroll-thin relative z-10 h-full w-full overflow-x-hidden overscroll-y-contain ${fitPreview ? "overflow-y-hidden" : `overflow-y-auto ${fitDesktop && !stacked ? "md:overflow-y-hidden" : ""}`}`}
          style={{
            WebkitOverflowScrolling: "touch",
            touchAction: fitPreview ? "none" : "pan-y",
            ...(stacked ? { scrollSnapType: "y proximity" } : {}),
          }}
        >
          <div
            data-page-section=""
            className={`flex min-h-full w-full items-start justify-center ${fitPreview ? "p-3 pt-[max(0.75rem,var(--preview-safe-top,0px))]" : pad}`}
            style={stacked ? { scrollSnapAlign: "start" } : undefined}
          >
            <DesktopFit
              enabled={fitDesktop || fitPreview}
              allViewports={fitPreview}
              inset={fitPreview ? 24 : 96}
            >
              {content}
            </DesktopFit>
          </div>
          {stacked &&
            pages.map((item) => (
              <div
                key={item.id}
                data-page-section={item.slug}
                className={`flex min-h-full w-full items-start justify-center ${pad}`}
                style={{ scrollSnapAlign: "start" }}
              >
                <PageReveal reducedMotion={p.effects.reducedMotion} className="my-auto w-full">
                  <PageView p={p} page={item} />
                </PageReveal>
              </div>
            ))}
        </div>
      ) : (
        <div className="relative z-10 flex h-full w-full items-center justify-center p-6">
          {content}
        </div>
      )}
      <CursorFx
        kind={p.effects.cursor}
        color={p.effects.textColor || p.card.accent}
        reducedMotion={p.effects.reducedMotion}
      />
      <div
        data-profile-overlay-root
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      />
      {pageNav && pages.length > 0 && dotsSide && (
        <PageDots p={p} active={viewing} side={dotsSide} stacked={stacked} onChange={stacked ? goTo : changePage} />
      )}
    </div>
  );
};
