import { backgroundSettings } from "../lib/backgroundSettings";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { bounded } from "../lib/effectRegistry";
import "./effects.css";
const LetterGlitch = lazy(() => import("./LetterGlitch"));
const Dither = lazy(() => import("./Dither"));
const PixelSnow = lazy(() => import("./PixelSnow"));
const Lightfall = lazy(() => import("./Lightfall"));
const Galaxy = lazy(() => import("./Galaxy"));
const LightRays = lazy(() => import("./LightRays"));

export function useMotionPreference() {
  const [reduce, setReduce] = useState(
    () =>
      typeof matchMedia !== "undefined" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduce(query.matches);
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  return reduce;
}

// Existing IDs remain compatible with saved profiles as replacements arrive.
export function BackgroundFx({ kind, amount = 50, color = "#ffffff", color2 = "#8875ff", speed = 1, reducedMotion = false, preview = false, settings = {} }) {
  const reduce = useMotionPreference();
  const config = backgroundSettings(kind, settings?.[kind]);
  if (!["spotlight", "stars", "rain", "snow", "topography", "matrix"].includes(kind) || Number(amount) === 0) return null;
  return (
    <div className="pointer-events-none absolute inset-0" data-effect-background={kind} aria-hidden="true">
      <Suspense fallback={null}>
        {kind === "matrix" ? (
          <LetterGlitch
            glitchColors={[color, color2]}
            baseColor={color}
            glitchAmount={0.5}
            speed={reduce || reducedMotion ? 0 : bounded(speed, 0.25, 2, 1)}
            flow={0.5}
            clickEffect={reduce || reducedMotion ? "none" : "tear"}
            interactive={!reduce && !reducedMotion}
            intro={!preview && !reduce && !reducedMotion}
            reducedMotion={reduce || reducedMotion}
            style={{ opacity: bounded(amount, 0, 100, 50) / 100 }}
            {...config}
            dpr={2}
          />
        ) : kind === "topography" ? (
          <Dither
            waveColor={color}
            backgroundColor="transparent"
            ditherMode="bayer"
            colorNum={4}
            pixelSize={2}
            waveSpeed={0.05 * bounded(speed, 0.25, 2, 1)}
            waveFrequency={3}
            waveAmplitude={0.3}
            mouseEffect="erase"
            mouseRadius={0.3}
            style={{ opacity: bounded(amount, 0, 100, 50) / 100 }}
            disableAnimation={reduce || reducedMotion}
            enableMouseInteraction={!reduce && !reducedMotion}
            clickRipple={!reduce && !reducedMotion}
            intro={!preview && !reduce && !reducedMotion}
            {...config}
            dpr={2}
          />
        ) : kind === "snow" ? (
          <PixelSnow
            color={color}
            variant="snowflake"
            density={0.5}
            speed={bounded(speed, 0.25, 2, 1)}
            wind={0.25}
            flakeSize={1}
            pixelSize={3}
            glow={0.8}
            opacity={bounded(amount, 0, 100, 50) / 100}
            paused={reduce || reducedMotion}
            mouseInteraction={!reduce && !reducedMotion}
            intro={!preview && !reduce && !reducedMotion}
            {...config}
            dpr={2}
          />
        ) : kind === "rain" ? (
          <Lightfall
            colors={[color]}
            backgroundColor={color2}
            speed={0.3 * bounded(speed, 0.25, 2, 1)}
            opacity={bounded(amount, 0, 100, 50) / 100}
            paused={reduce || reducedMotion}
            mouseInteraction={!reduce && !reducedMotion}
            holdToWarp={!reduce && !reducedMotion}
            intro={!preview && !reduce && !reducedMotion}
            {...config}
            dpr={2}
          />
        ) : kind === "stars" ? (
          <Galaxy
            density={1.6}
            glowIntensity={0.5}
            flareIntensity={1}
            starSpeed={0.5}
            speed={bounded(speed, 0.25, 2, 1)}
            starColors={[color, color2, "#fff6e0"]}
            twinkleIntensity={0.4}
            opacity={bounded(amount, 0, 100, 50) / 100}
            disableAnimation={reduce || reducedMotion}
            mouseInteraction={!reduce && !reducedMotion}
            intro={!preview && !reduce && !reducedMotion}
            {...config}
            dpr={2}
          />
        ) : (
        <LightRays
          raysOrigin="top-center"
          raysColor={color}
          raysSpeed={bounded(speed, 0.25, 2, 1)}
          opacity={bounded(amount, 0, 100, 50) / 100}
          reducedMotion={reduce || reducedMotion}
          {...config}
          followMouse={!reduce && !reducedMotion && config.followMouse}
          clickPulse={!reduce && !reducedMotion && config.clickPulse}
          maxDevicePixelRatio={2}
        />
        )}
      </Suspense>
    </div>
  );
}

export function OverlayFx({ kind, amount = 50, reducedMotion = false }) {
  const ref = useRef(null);
  const reduce = useMotionPreference();
  const still =
    reduce || reducedMotion || ["vignette", "dust", "scanlines"].includes(kind);
  useEffect(() => {
    const c = ref.current;
    if (!c) return undefined;
    const ctx = c.getContext("2d");
    if (!ctx) return undefined;
    let width = 1,
      height = 1,
      frame = 0,
      last = 0,
      time = 0,
      visible = true;
    const alpha = bounded(amount, 0, 100, 50) / 100;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = alpha;
      if (kind === "grain") {
        for (let i = 0; i < Math.min((width * height) / 160, 1600); i++) {
          ctx.fillStyle = i % 2 ? "#ffffff" : "#000000";
          ctx.globalAlpha = alpha * 0.13;
          ctx.fillRect(Math.random() * width, Math.random() * height, 1, 1);
        }
      }
      if (["vhs", "scanlines"].includes(kind)) {
        ctx.fillStyle = "#000";
        ctx.globalAlpha = alpha * 0.35;
        for (let y = 0; y < height; y += 4) ctx.fillRect(0, y, width, 1);
        if (kind === "vhs") {
          const y = ((time * 22) % (height + 100)) - 50;
          const g = ctx.createLinearGradient(0, y, 0, y + 60);
          g.addColorStop(0, "transparent");
          g.addColorStop(0.5, "#ffffff20");
          g.addColorStop(1, "transparent");
          ctx.fillStyle = g;
          ctx.fillRect(0, y, width, 60);
        }
      }
      if (kind === "shine") {
        const x = (Math.sin(time * 0.4) * 0.7 + 0.5) * width;
        const g = ctx.createLinearGradient(x - 100, 0, x + 100, height);
        g.addColorStop(0, "transparent");
        g.addColorStop(0.5, "#ffffff16");
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }
      if (kind === "rain") {
        ctx.strokeStyle = "#c8eaff";
        ctx.globalAlpha = alpha * 0.2;
        for (let i = 0; i < 35; i++) {
          const x = (i * 43.7) % width,
            y = (i * 71 + time * 70) % height;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - 3, y + 18);
          ctx.stroke();
        }
      }
      if (kind === "vignette") {
        const g = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.15,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.65,
        );
        g.addColorStop(0, "transparent");
        g.addColorStop(1, "#000b");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }
      if (kind === "dust") {
        ctx.fillStyle = "#fff";
        ctx.globalAlpha = alpha * 0.35;
        for (let i = 0; i < 70; i++)
          ctx.fillRect((i * 43.17) % width, (i * 79.31) % height, 1, 1);
      }
    };
    const tick = (now) => {
      frame = 0;
      if (!visible || document.hidden) return;
      if (now - last > 50) {
        time += 0.05;
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden) {
        if (still) draw();
        else frame = requestAnimationFrame(tick);
      }
    };
    const resize = () => {
      const r = c.getBoundingClientRect();
      width = r.width;
      height = r.height;
      c.width = Math.round(width);
      c.height = Math.round(height);
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    const view = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    view.observe(c);
    document.addEventListener("visibilitychange", start);
    resize();
    start();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange", start);
    };
  }, [kind, amount, still]);
  if (!kind || kind === "none") return null;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-effect-overlay={kind}
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

export function CursorFx({
  kind = "none",
  color = "#9edbff",
  reducedMotion = false,
}) {
  const ref = useRef(null);
  const reduce = useMotionPreference();
  useEffect(() => {
    const c = ref.current;
    if (
      !c ||
      kind === "none" ||
      reduce ||
      reducedMotion ||
      !matchMedia("(pointer:fine)").matches
    )
      return undefined;
    const ctx = c.getContext("2d");
    if (!ctx) return undefined;
    const host = c.parentElement;
    let raf = 0,
      points = [];
    let width = 1,
      height = 1;
    const draw = () => {
      raf = 0;
      ctx.clearRect(0, 0, width, height);
      points = points.filter((p) => p.life > 0);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      points.forEach((p) => {
        p.life -= 0.035;
        ctx.globalAlpha = Math.max(0, p.life) * 0.65;
        ctx.beginPath();
        if (kind === "ripple" || kind === "dot") {
          ctx.arc(
            p.x,
            p.y,
            kind === "ripple" ? (1 - p.life) * 45 + 5 : 12,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        } else {
          ctx.arc(
            p.x,
            p.y,
            kind === "sparkle" ? 1.5 : 3 * p.life,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      });
      if (points.length) raf = requestAnimationFrame(draw);
    };
    const move = (e) => {
      const r = host.getBoundingClientRect();
      width = r.width;
      height = r.height;
      if (c.width !== Math.round(width) || c.height !== Math.round(height)) {
        c.width = Math.round(width);
        c.height = Math.round(height);
      }
      if (kind === "ripple" && e.type !== "pointerdown") return;
      if (kind === "dot") points = [];
      points.push({ x: e.clientX - r.left, y: e.clientY - r.top, life: 1 });
      points = points.slice(-40);
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const clear = () => {
      points = [];
      cancelAnimationFrame(raf);
      raf = 0;
      ctx.clearRect(0, 0, width, height);
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerdown", move);
    host.addEventListener("pointerleave", clear);
    document.addEventListener("visibilitychange", clear);
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerdown", move);
      host.removeEventListener("pointerleave", clear);
      document.removeEventListener("visibilitychange", clear);
    };
  }, [kind, color, reduce, reducedMotion]);
  if (kind === "none" || reduce || reducedMotion) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-effect-cursor={kind}
      className="pointer-events-none absolute inset-0 z-40 h-full w-full"
    />
  );
}
