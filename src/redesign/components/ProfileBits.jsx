import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useMotionPreference } from "./EffectRenderer";
export { BackgroundFx, OverlayFx } from "./EffectRenderer";
import { BADGES } from "../lib/catalog";
import {
  ShieldCheck,
  Crown,
  Star,
  Sparkles,
  Zap,
  Bug,
  Heart,
  ShoppingBag,
  Award,
} from "lucide-react";

export const safeCssUrl = (raw) => {
  const s = String(raw || "").trim();
  if (
    !s ||
    !/^(https?:\/\/|\/|data:image\/(png|jpeg|jpg|webp|gif|avif);base64,)/i.test(
      s,
    )
  )
    return undefined;
  return `url("${s.replace(/["'()\\\r\n]/g, "")}")`;
};

export const mediaStyle = (m) => ({
  backgroundImage: m && m.src ? safeCssUrl(m.src) : undefined,
  backgroundSize: `${(m?.zoom || 1) * 100}%`,
  backgroundPosition: `${m?.x ?? 50}% ${m?.y ?? 50}%`,
  backgroundRepeat: "no-repeat",
  filter: m?.blur ? `blur(${m.blur}px)` : undefined,
  transform: m?.rotate ? `rotate(${m.rotate}deg)` : undefined,
});

export const isVideoMedia = (m) =>
  m?.type === "video" ||
  String(m?.type || "").startsWith("video/") ||
  /\.(mp4|webm|mov)(?:$|[?#])/i.test(String(m?.src || ""));

export const MediaLayer = ({ media, className = "", style = {} }) => {
  if (!media?.src) return null;
  if (isVideoMedia(media))
    return (
      <video
        src={media.src}
        className={className}
        style={{
          objectFit: "cover",
          objectPosition: `${media.x ?? 50}% ${media.y ?? 50}%`,
          filter: media.blur ? `blur(${media.blur}px)` : undefined,
          transform: `scale(${((media.zoom || 1) * (media.size || 100)) / 100}) rotate(${media.rotate || 0}deg)`,
          ...style,
        }}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
      />
    );
  return (
    <div className={className} style={{ ...mediaStyle(media), ...style }} />
  );
};

export const Avatar = ({
  media,
  name = "",
  size = 96,
  decoration,
  hue = 0,
  decoSize = 120,
  shape = "round",
  ring = 0,
  ringColor = "#9edbff",
  className = "",
}) => {
  const s = Math.round(size * ((media?.size ?? 100) / 100));
  const radius = shape === "square" ? "6%" : shape === "soft" ? "24%" : "50%";
  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{
        width: s,
        height: s,
        borderRadius: radius,
        boxShadow: ring ? `0 0 0 ${ring}px ${ringColor}` : undefined,
      }}
    >
      <div
        className="h-full w-full overflow-hidden bg-linear-to-br/srgb from-sky-300 to-sky-600"
        style={{ borderRadius: radius }}
      >
        {media?.src ? (
          <MediaLayer
            media={media}
            className="h-full w-full"
            style={
              isVideoMedia(media)
                ? {
                    transform: `scale(${media.zoom || 1}) rotate(${media.rotate || 0}deg)`,
                  }
                : { backgroundSize: `${(media.zoom || 1) * 100}%` }
            }
          />
        ) : (
          <div
            className="grid h-full w-full place-items-center profile-display font-bold text-white"
            style={{ fontSize: s * 0.38 }}
          >
            {(name[0] || "?").toUpperCase()}
          </div>
        )}
      </div>
      {decoration && (
        <img
          src={decoration.url}
          alt=""
          className="pointer-events-none absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2"
          style={{
            width: `${decoSize}%`,
            filter: hue ? `hue-rotate(${hue}deg)` : undefined,
          }}
        />
      )}
    </div>
  );
};

const BADGE_ICON = {
  founder: Crown,
  staff: ShieldCheck,
  verified: Sparkles,
  premium: Award,
  og: Star,
  booster: Zap,
  bughunter: Bug,
  donor: Heart,
  seller: ShoppingBag,
};

const alphaHex = (a) =>
  Math.round(Math.max(0, Math.min(1, a)) * 255)
    .toString(16)
    .padStart(2, "0");

export const BadgeIcon = ({ id, size = 18, cfg }) => {
  const b = BADGES.find((x) => x.id === id);
  const Icon = BADGE_ICON[id] || Star;
  if (!b) return null;
  const st = cfg || {
    style: "soft",
    bgAlpha: 0.15,
    glow: 0,
    monochrome: false,
  };
  const color = st.monochrome ? st.color : b.color;
  const s = cfg ? cfg.size : size;
  const isSoft = st.style === "soft";
  const isSolid = st.style === "solid";
  const isOutline = st.style === "outline";
  const background = isSolid
    ? color
    : isSoft
      ? `${color}${alphaHex(st.bgAlpha)}`
      : "transparent";
  const glow = Math.max(0, Number(st.glow) || 0);
  return (
    <span
      data-testid={`badge-${id}`}
      className="inline-grid place-items-center rounded-full transition-[width,height,background-color,border-color,filter,box-shadow] duration-150"
      style={{
        width: s + 10,
        height: s + 10,
        background,
        border: isOutline ? `1.5px solid ${color}` : "1.5px solid transparent",
        color: isSolid ? "#08111f" : color,
        filter: glow
          ? `drop-shadow(0 0 ${Math.max(1, glow * 0.55)}px ${color})`
          : undefined,
        boxShadow: glow
          ? `0 0 ${glow}px ${color}, inset 0 0 ${glow * 0.35}px ${color}`
          : undefined,
      }}
    >
      <Icon style={{ width: s, height: s }} />
    </span>
  );
};

const AnimatedLetters = ({ text, scramble = false, speed = 1 }) => {
  const [out, setOut] = useState(scramble ? text : "");
  useEffect(() => {
    let frame = 0;
    const letters = Array.from(text);
    const tick = () => {
      if (document.hidden) return;
      frame = (frame + 1) % (letters.length * (scramble ? 3 : 1) + 28);
      const count = scramble ? Math.floor(frame / 3) : frame;
      setOut(
        scramble
          ? letters
              .map((c, i) =>
                i < count || c === " "
                  ? c
                  : "ABCDEF0123456789"[Math.floor(Math.random() * 16)],
              )
              .join("")
          : letters.slice(0, count).join(""),
      );
    };
    const timer = setInterval(tick, (scramble ? 45 : 95) / speed);
    return () => clearInterval(timer);
  }, [text, scramble, speed]);
  return <span aria-hidden="true">{out || "\u200b"}</span>;
};

const textAnimations = {
  flicker: { opacity: [1, 0.65, 1, 1, 0.8, 1] },
  morph: {
    filter: ["blur(0px)", "blur(3px)", "blur(0px)"],
    letterSpacing: ["0em", ".09em", "0em"],
  },
  shake: { x: [0, -1, 1, -1, 0], rotate: [0, -0.5, 0.5, 0] },
  pulse: { scale: [1, 1.045, 1] },
  float: { y: [0, -5, 0] },
  swing: { rotate: [-3, 3, -3] },
  glitch: {
    x: [0, 0, -2, 2, 0, 0],
    textShadow: [
      "-1px 0 #ff72bf,1px 0 #70d9ff",
      "2px 0 #ff72bf,-2px 0 #70d9ff",
      "-1px 0 #ff72bf,1px 0 #70d9ff",
    ],
  },
  rgb: {
    textShadow: [
      "-2px 0 #ff72bf,2px 0 #70d9ff",
      "2px 0 #ff72bf,-2px 0 #70d9ff",
      "-2px 0 #ff72bf,2px 0 #70d9ff",
    ],
  },
  chroma: { color: ["#a8dfff", "#d5abff", "#ffaacb", "#a8dfff"] },
  neon: {
    textShadow: [
      "0 0 4px currentColor,0 0 12px currentColor",
      "0 0 2px currentColor,0 0 6px currentColor",
      "0 0 4px currentColor,0 0 12px currentColor",
    ],
  },
  fire: {
    textShadow: [
      "0 -2px 5px #ffb67c,0 -6px 14px #ed794c",
      "0 -3px 8px #ffc58b,0 -9px 20px #c84c38",
      "0 -2px 5px #ffb67c,0 -6px 14px #ed794c",
    ],
  },
  ice: {
    textShadow: ["0 0 4px #c7edff", "0 0 12px #8acfff", "0 0 4px #c7edff"],
  },
  "3d": { rotateY: [-6, 6, -6] },
  gradient: { backgroundPosition: ["0% 50%", "200% 50%"] },
  sparkle: { backgroundPosition: ["200% 50%", "0% 50%"] },
};
export const FxText = ({
  fx,
  text = "",
  className = "",
  style,
  speed = 1,
  reducedMotion = false,
}) => {
  const reduce = useMotionPreference();
  const still = reduce || reducedMotion;
  const content = String(text);
  const actual = fx === "decrypt" ? "scramble" : fx === "split" ? "blurin" : fx;
  const animated = !still && ["typewriter", "scramble"].includes(actual);
  const split = ["wave", "bounce", "blurin", "rainbow"].includes(actual);
  const gradient = ["gradient", "sparkle"].includes(actual);
  const appearance = gradient
    ? {
        backgroundImage: `linear-gradient(110deg,currentColor,#fff,var(--fx-color,#9edbff),currentColor)`,
        backgroundSize: "200% 100%",
        backgroundClip: "text",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
      }
    : actual === "outline"
      ? {
          WebkitTextStroke: "1px currentColor",
          WebkitTextFillColor: "transparent",
        }
      : actual === "3d"
        ? { textShadow: "1px 1px #6088a7,2px 2px #405775,3px 3px #263449" }
        : {};
  const transition = {
    duration: (actual === "shake" ? 0.5 : 3) / speed,
    repeat: Infinity,
    ease: "easeInOut",
  };
  return (
    <motion.span
      key={`${actual}-${still}`}
      className={`upet-fx-text fx-${actual || "none"} ${className}`}
      style={{ display: "inline-block", ...appearance, ...style }}
      animate={still ? {} : textAnimations[actual] || {}}
      transition={transition}
      aria-label={animated || split ? content : undefined}
    >
      {(animated || split) && <span className="sr-only">{content}</span>}
      {animated ? (
        <AnimatedLetters
          text={content}
          scramble={actual === "scramble"}
          speed={speed}
        />
      ) : split ? (
        <span aria-hidden="true">
          {Array.from(content).map((c, i) => (
            <motion.span
              key={i}
              style={{ display: "inline-block", whiteSpace: "pre" }}
              animate={
                still
                  ? {}
                  : actual === "rainbow"
                    ? { color: ["#9edbff", "#b2a0ff", "#ffb0cc", "#9edbff"] }
                    : actual === "blurin"
                      ? {
                          opacity: [0, 1, 1, 0],
                          y: [5, 0, 0, 0],
                          filter: [
                            "blur(4px)",
                            "blur(0px)",
                            "blur(0px)",
                            "blur(4px)",
                          ],
                        }
                      : { y: [0, actual === "bounce" ? -7 : -4, 0] }
              }
              transition={{
                duration: (actual === "blurin" ? 4 : 2) / speed,
                delay: (i * 0.065) / speed,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              {c === " " ? "\u00a0" : c}
            </motion.span>
          ))}
        </span>
      ) : (
        content
      )}
    </motion.span>
  );
};

export const Tip = ({ cfg, label, children }) => {
  if (!cfg || !cfg.enabled || !label) return children;
  const bg =
    cfg.style === "minimal"
      ? "transparent"
      : cfg.style === "solid"
        ? cfg.color
        : `${cfg.color}cc`;
  const pos =
    cfg.position === "bottom"
      ? { top: "calc(100% + 6px)" }
      : { bottom: "calc(100% + 6px)" };
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        className="tip rounded-[16px] font-medium"
        style={{
          ...pos,
          background: bg,
          color: cfg.textColor,
          backdropFilter: cfg.style === "glass" ? "blur(8px)" : undefined,
          border:
            cfg.style === "minimal"
              ? "none"
              : "1px solid rgba(255,255,255,.12)",
        }}
      >
        {label}
      </span>
    </span>
  );
};
