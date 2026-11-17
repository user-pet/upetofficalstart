"use client";

import * as React from "react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/*
 * Slow drifting dust, for the home page background.
 * Adapted from the "Fluid Particles Background" component on 21st.dev.
 *
 * Changes from the original:
 * - the animation loop is cancelled on unmount (the original kept running),
 *   and it no longer restarts on every re-render;
 * - it pauses when the tab is hidden or the canvas is off screen;
 * - the particle count scales with the screen, so phones draw far fewer;
 * - trails fade to transparent, so it works on any page background;
 * - particles use the site's text colour, and draw in batches;
 * - reduced motion shows a still scatter instead of moving dust.
 */

type FluidParticlesBackgroundProps = {
  children?: React.ReactNode;
  className?: string;
  /** Upper limit; the real count is about one particle per 900 square pixels. */
  particleCount?: number;
  noiseIntensity?: number;
  particleSize?: { min: number; max: number };
  /** "r, g, b". Defaults to the site's text colour. */
  color?: string;
  /** Brightest a particle gets, 0 to 1. */
  maxOpacity?: number;
};

type Particle = { x: number; y: number; size: number; life: number; maxLife: number };

// Classic Perlin noise (the original called it simplex3).
function createNoise() {
  const permutation = [
    151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225, 140, 36, 103, 30, 69, 142, 8, 99, 37, 240,
    21, 10, 23, 190, 6, 148, 247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32, 57, 177, 33, 88,
    237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175, 74, 165, 71, 134, 139, 48, 27, 166, 77, 146, 158, 231, 83,
    111, 229, 122, 60, 211, 133, 230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54, 65, 25, 63, 161, 1, 216,
    80, 73, 209, 76, 132, 187, 208, 89, 18, 169, 200, 196, 135, 130, 116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3,
    64, 52, 217, 226, 250, 124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212, 207, 206, 59, 227, 47, 16, 58, 17,
    182, 189, 28, 42, 223, 183, 170, 213, 119, 248, 152, 2, 44, 154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9, 129,
    22, 39, 253, 19, 98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104, 218, 246, 97, 228, 251, 34, 242, 193, 238,
    210, 144, 12, 191, 179, 162, 241, 81, 51, 145, 235, 249, 14, 239, 107, 49, 192, 214, 31, 181, 199, 106, 157, 184,
    84, 204, 176, 115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93, 222, 114, 67, 29, 24, 72, 243, 141, 128, 195,
    78, 66, 215, 61, 156, 180,
  ];
  const p = new Array<number>(512);
  for (let i = 0; i < 256; i++) p[256 + i] = p[i] = permutation[i];
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (t: number, a: number, b: number) => a + t * (b - a);
  const grad = (hash: number, x: number, y: number, z: number) => {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  };
  return (x: number, y: number, z: number) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    z -= Math.floor(z);
    const u = fade(x);
    const v = fade(y);
    const w = fade(z);
    const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z;
    const B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
    return lerp(
      w,
      lerp(v, lerp(u, grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z)), lerp(u, grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z))),
      lerp(
        v,
        lerp(u, grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1)),
        lerp(u, grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1)),
      ),
    );
  };
}

const BUCKETS = 8; // particles are drawn in a few opacity groups, one fill each

function hexToRgb(value: string) {
  const hex = value.replace("#", "").trim();
  if (!/^[0-9a-f]{6}$/i.test(hex)) return "";
  return `${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)}`;
}

export function FluidParticlesBackground({
  children,
  className,
  particleCount = 1600,
  noiseIntensity = 0.003,
  particleSize,
  color,
  maxOpacity = 0.15,
}: FluidParticlesBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const minSize = particleSize?.min ?? 0.5;
  const maxSize = particleSize?.max ?? 1.8;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !ctx) return;

    const noise = createNoise();
    const rgb = color || hexToRgb(getComputedStyle(document.documentElement).getPropertyValue("--upet-text")) || "243, 235, 221";
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let frame = 0;
    let onScreen = true;

    const spawn = (): Particle => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * (maxSize - minSize) + minSize,
      life: Math.random() * 100,
      maxLife: 100 + Math.random() * 50,
    });

    const draw = (alphaFor: (p: Particle) => number) => {
      const groups: Particle[][] = Array.from({ length: BUCKETS }, () => []);
      for (const p of particles) {
        const a = alphaFor(p);
        if (a > 0.004) groups[Math.min(BUCKETS - 1, Math.floor((a / maxOpacity) * BUCKETS))].push(p);
      }
      groups.forEach((group, i) => {
        if (!group.length) return;
        ctx.fillStyle = `rgba(${rgb}, ${(((i + 1) / BUCKETS) * maxOpacity).toFixed(3)})`;
        ctx.beginPath();
        for (const p of group) {
          ctx.moveTo(p.x + p.size, p.y);
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        }
        ctx.fill();
      });
    };

    const step = () => {
      frame = 0;
      // Fade what's there towards transparent, which leaves soft trails.
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";
      const t = performance.now() * 0.0001;
      for (const p of particles) {
        p.life += 1;
        if (p.life > p.maxLife) {
          p.life = 0;
          p.x = Math.random() * width;
          p.y = Math.random() * height;
        }
        const angle = noise(p.x * noiseIntensity, p.y * noiseIntensity, t) * Math.PI * 4;
        p.x += Math.cos(angle) * 2;
        p.y += Math.sin(angle) * 2;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;
      }
      draw((p) => Math.sin((p.life / p.maxLife) * Math.PI) * maxOpacity);
      schedule();
    };

    const running = () => onScreen && document.visibilityState === "visible" && !still;
    const schedule = () => {
      if (!frame && running()) frame = requestAnimationFrame(step);
    };
    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = width;
      canvas.height = height;
      const count = Math.min(particleCount, Math.round((width * height) / 900));
      particles = Array.from({ length: count }, spawn);
      if (still) draw((p) => (p.size / maxSize) * maxOpacity * 0.6);
    };

    resize();
    const sizeWatch = new ResizeObserver(() => resize());
    sizeWatch.observe(canvas);
    const viewWatch = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) schedule();
      else stop();
    });
    viewWatch.observe(canvas);
    const onVisibility = () => (document.visibilityState === "visible" ? schedule() : stop());
    document.addEventListener("visibilitychange", onVisibility);
    schedule();

    return () => {
      stop();
      sizeWatch.disconnect();
      viewWatch.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [particleCount, noiseIntensity, minSize, maxSize, color, maxOpacity]);

  return (
    <div className={cn("relative h-full w-full overflow-hidden", className)}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      {children ? <div className="relative z-10 flex h-full w-full items-center justify-center">{children}</div> : null}
    </div>
  );
}

export default FluidParticlesBackground;
