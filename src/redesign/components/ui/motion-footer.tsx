"use client";

import * as React from "react";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowRight, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { DISCORD_URL } from "../../../shared/links.js";

/*
 * The home page footer: a curtain that reveals as you reach the end, with a
 * giant wordmark rising behind the last call to action.
 * Adapted from the "Cinematic Footer" component on 21st.dev, rebuilt on
 * framer-motion (MIT) instead of GSAP, whose free licence rules out tools that
 * let people build visual animations without code, which is what user.pet does.
 * Solid cards from the site tokens instead of glass and glows; real links only.
 */

const MARQUEE = ["36 fonts", "Live backgrounds", "Your own address", "Tiles and pages", "Synced lyrics", "Bring your Linktree", "QR codes", "Free"];
const LINKS: [string, string][] = [
  ["Explore pages", "/explore"],
  ["Changelog", "/changelog"],
  ["Support", "/support"],
  ["Discord", DISCORD_URL],
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
];

// A pill that leans towards the pointer and springs back. Mouse only, and
// still for anyone who prefers reduced motion.
export function Magnetic({ children, className, strength = 0.35 }: { children: React.ReactNode; className?: string; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 200, damping: 14, mass: 0.5 });
  const springY = useSpring(y, { stiffness: 200, damping: 14, mass: 0.5 });
  const move = (event: React.PointerEvent) => {
    if (reduce || event.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((event.clientX - rect.left - rect.width / 2) * strength);
    y.set((event.clientY - rect.top - rect.height / 2) * strength);
  };
  const leave = () => {
    x.set(0);
    y.set(0);
  };
  return (
    <motion.span ref={ref} onPointerMove={move} onPointerLeave={leave} style={{ x: springX, y: springY }} className={cn("inline-flex", className)}>
      {children}
    </motion.span>
  );
}

function FooterLink({ to, className, children, testid }: { to: string; className: string; children: React.ReactNode; testid?: string }) {
  if (/^https?:/.test(to)) return <a href={to} target="_blank" rel="noreferrer" className={className} data-testid={testid}>{children}</a>;
  if (to.startsWith("/#")) return <a href={to} className={className} data-testid={testid}>{children}</a>;
  return <Link to={to} className={className} data-testid={testid}>{children}</Link>;
}

const MarqueeRow = () => (
  <div className="flex shrink-0 items-center gap-8 px-4">
    {MARQUEE.map((item) => (
      <React.Fragment key={item}>
        <span>{item}</span>
        <span className="text-primary" aria-hidden="true">✦</span>
      </React.Fragment>
    ))}
  </div>
);

export function CinematicFooter() {
  const { user } = useStore();
  const reduce = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: wrapperRef, offset: ["start end", "end end"] });
  const giantY = useTransform(scrollYProgress, [0.2, 1], ["10vh", "0vh"]);
  const giantScale = useTransform(scrollYProgress, [0.2, 1], [0.8, 1]);
  const giantOpacity = useTransform(scrollYProgress, [0.2, 1], [0, 1]);
  const contentY = useTransform(scrollYProgress, [0.6, 1], [50, 0]);
  const contentOpacity = useTransform(scrollYProgress, [0.6, 1], [0, 1]);
  const toTop = () => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  // Keyboard users can tab into the footer before it's revealed; bring it into view.
  const reveal = () => {
    const box = wrapperRef.current?.getBoundingClientRect();
    if (box && box.bottom > window.innerHeight + 1) wrapperRef.current?.scrollIntoView({ block: "end" });
  };

  return (
    <div
      ref={wrapperRef}
      className="relative h-[100svh] w-full border-t border-line [@media(max-height:620px)]:h-auto"
      style={{ clipPath: "polygon(0% 0, 100% 0%, 100% 100%, 0 100%)" }}
      data-testid="site-footer"
    >
      <footer
        onFocusCapture={reveal}
        className="fixed inset-x-0 bottom-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden text-foreground [@media(max-height:620px)]:static [@media(max-height:620px)]:h-auto"
      >
        <motion.div
          aria-hidden="true"
          className="footer-giant pointer-events-none absolute -bottom-[3vh] left-1/2 -translate-x-1/2 select-none whitespace-nowrap font-display"
          style={reduce ? undefined : { y: giantY, scale: giantScale, opacity: giantOpacity }}
        >
          user.pet
        </motion.div>

        <div className="absolute inset-x-0 top-[calc(var(--upet-header-h)+2.5rem)] z-10 -rotate-2 scale-110 overflow-hidden border-y border-line bg-surface py-3.5 [@media(max-height:620px)]:hidden" aria-hidden="true">
          <div className="footer-marquee flex w-max text-sm text-muted-foreground">
            <MarqueeRow />
            <MarqueeRow />
          </div>
        </div>

        <motion.div
          className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 pt-32 [@media(max-height:620px)]:py-16"
          style={reduce ? undefined : { y: contentY, opacity: contentOpacity }}
        >
          <h2 className="max-w-3xl text-center font-display text-5xl sm:text-7xl">
            Your corner of the internet is <span className="text-primary">waiting.</span>
          </h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Magnetic>
              <Link to={user ? "/dashboard/editor" : "/login?mode=signup"} data-testid="end-cta" className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 text-base font-medium text-primary-foreground hover:bg-primary/90">
                {user ? "Open your editor" : "Make yours"} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Magnetic>
            <Magnetic>
              <Link to="/explore" className="inline-flex h-12 items-center rounded-full border border-line-strong bg-surface px-7 text-base text-foreground hover:bg-surface-raised">
                See real pages
              </Link>
            </Magnetic>
          </div>
          <nav aria-label="Footer" className="mt-6 flex max-w-xl flex-wrap justify-center gap-2">
            {LINKS.map(([label, to]) => (
              <Magnetic key={label} strength={0.25}>
                <FooterLink to={to} testid={`footer-link-${label.toLowerCase().replace(/\s+/g, "-")}`} className="inline-flex h-9 items-center rounded-full border border-line bg-surface px-4 text-sm text-muted-foreground hover:border-line-strong hover:text-foreground">
                  {label}
                </FooterLink>
              </Magnetic>
            ))}
          </nav>
        </motion.div>

        <div className="relative z-20 flex w-full flex-col items-center justify-between gap-4 px-6 pb-8 sm:flex-row md:px-12">
          <p className="order-2 text-xs text-faint sm:order-1">© {new Date().getFullYear()} user.pet</p>
          <p className="order-1 rounded-full border border-line bg-surface px-4 py-2 text-xs text-muted-foreground sm:order-2">Made for people, not templates.</p>
          <Magnetic className="order-3">
            <button type="button" onClick={toTop} aria-label="Back to top" className="grid size-11 place-items-center rounded-full border border-line bg-surface text-muted-foreground hover:border-line-strong hover:text-foreground">
              <ArrowUp className="size-4" aria-hidden="true" />
            </button>
          </Magnetic>
        </div>
      </footer>
    </div>
  );
}

export default CinematicFooter;
