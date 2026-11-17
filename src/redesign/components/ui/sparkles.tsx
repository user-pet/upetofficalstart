"use client";

import * as React from "react";
import { useEffect, useId, useMemo, useState } from "react";
import Particles, { initParticlesEngine } from "@tsparticles/react";
import type { Container, ISourceOptions } from "@tsparticles/engine";
import { loadSlim } from "@tsparticles/slim";
import { motion, useAnimation, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/*
 * Twinkling sparkles. Adapted from Aceternity UI's "Sparkles" (tsParticles v3).
 * Changes: holds still for reduced motion, caps at 60fps, pauses off screen,
 * and loads the particle engine once for every instance on the page.
 */

type SparklesProps = {
  id?: string;
  className?: string;
  background?: string;
  minSize?: number;
  maxSize?: number;
  speed?: number;
  particleColor?: string;
  particleDensity?: number;
};

let engineReady: Promise<void> | null = null;
const startEngine = () => {
  engineReady ??= initParticlesEngine(async (engine) => {
    await loadSlim(engine);
  });
  return engineReady;
};

export const SparklesCore = ({
  id,
  className,
  background = "transparent",
  minSize = 1,
  maxSize = 3,
  speed = 4,
  particleColor = "#ffffff",
  particleDensity = 120,
}: SparklesProps) => {
  const [ready, setReady] = useState(false);
  const reduce = useReducedMotion();
  const controls = useAnimation();
  const generatedId = useId();
  // React's ids can hold characters that aren't valid in a CSS selector.
  const containerId = `sparkles-${(id || generatedId).replace(/[^a-zA-Z0-9_-]/g, "")}`;

  useEffect(() => {
    let active = true;
    startEngine().then(() => active && setReady(true));
    return () => {
      active = false;
    };
  }, []);

  const particlesLoaded = async (container?: Container) => {
    if (container) controls.start({ opacity: 1, transition: { duration: 1 } });
  };

  const options = useMemo<ISourceOptions>(
    () => ({
      background: { color: { value: background } },
      fullScreen: { enable: false, zIndex: 1 },
      fpsLimit: 60,
      pauseOnBlur: true,
      pauseOnOutsideViewport: true,
      detectRetina: true,
      interactivity: {
        events: {
          onClick: { enable: !reduce, mode: "push" },
          onHover: { enable: false, mode: "repulse" },
          resize: { enable: true, delay: 0.5 },
        },
        modes: { push: { quantity: 4 }, repulse: { distance: 200, duration: 0.4 } },
      },
      particles: {
        color: { value: particleColor },
        move: {
          enable: !reduce,
          direction: "none",
          outModes: { default: "out" },
          random: false,
          speed: { min: 0.1, max: 1 },
          straight: false,
        },
        number: { density: { enable: true, width: 400, height: 400 }, value: particleDensity },
        opacity: {
          value: { min: 0.1, max: 1 },
          animation: { enable: !reduce, speed, sync: false, startValue: "random", destroy: "none" },
        },
        shape: { type: "circle" },
        size: { value: { min: minSize, max: maxSize } },
      },
    }),
    [background, particleColor, particleDensity, minSize, maxSize, speed, reduce],
  );

  return (
    <motion.div animate={controls} className={cn("opacity-0", className)}>
      {ready && <Particles id={containerId} className="h-full w-full" particlesLoaded={particlesLoaded} options={options} />}
    </motion.div>
  );
};

export default SparklesCore;
