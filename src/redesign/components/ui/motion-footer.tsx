"use client";

import * as React from "react";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { DISCORD_URL } from "../../../shared/links.js";

/*
 * The home page footer: a curtain that reveals as you reach the end, with a
 * giant wordmark rising behind the last call to action and magnetic pills.
 * Adapted from the "Cinematic Footer" component on 21st.dev (GSAP + ScrollTrigger),
 * with user.pet's own words and links, solid cards from the site tokens, and
 * no motion for people who prefer reduced motion.
 * GSAP is used at the owner's request (2026-11-17); see the note in CLAUDE.md.
 */

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const MARQUEE = ["36 fonts", "Live backgrounds", "Your own address", "Tiles and pages", "Synced lyrics", "Bring your Linktree", "QR codes", "Free"];
const LINKS: [string, string][] = [
  ["Explore pages", "/explore"],
  ["Changelog", "/changelog"],
  ["Support", "/support"],
  ["Discord", DISCORD_URL],
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
];

// Any element or component (a, button, router Link) plus whatever props it takes.
type MagneticButtonProps = { as?: React.ElementType; className?: string; children?: React.ReactNode } & Record<string, unknown>;

// Leans towards the mouse and springs back. Mouse only; still for reduced motion.
export const MagneticButton = React.forwardRef<HTMLElement, MagneticButtonProps>(({ className, children, as, ...props }, forwardedRef) => {
  const Component = (as || "button") as React.ElementType;
  const localRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const element = localRef.current;
    if (!element || reducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      const move = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const rect = element.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;
        gsap.to(element, { x: x * 0.4, y: y * 0.4, rotationX: -y * 0.15, rotationY: x * 0.15, scale: 1.05, ease: "power2.out", duration: 0.4 });
      };
      const leave = () => gsap.to(element, { x: 0, y: 0, rotationX: 0, rotationY: 0, scale: 1, ease: "elastic.out(1, 0.3)", duration: 1.2 });
      element.addEventListener("pointermove", move);
      element.addEventListener("pointerleave", leave);
      return () => {
        element.removeEventListener("pointermove", move);
        element.removeEventListener("pointerleave", leave);
      };
    }, element);
    return () => ctx.revert();
  }, []);
  return (
    <Component
      ref={(node: HTMLElement | null) => {
        localRef.current = node;
        if (typeof forwardedRef === "function") forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      }}
      className={cn("cursor-pointer", className)}
      {...props}
    >
      {children}
    </Component>
  );
});
MagneticButton.displayName = "MagneticButton";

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

// Fingertip-sized on phones (44px), smaller on larger screens.
const pill = "inline-flex h-11 sm:h-9 justify-center items-center rounded-full border border-line bg-surface px-4 text-sm text-muted-foreground hover:border-line-strong hover:text-foreground";

function FooterLink({ to, label }: { to: string; label: string }) {
  const testid = `footer-link-${label.toLowerCase().replace(/\s+/g, "-")}`;
  if (/^https?:/.test(to)) return <MagneticButton as="a" href={to} target="_blank" rel="noreferrer" className={pill} data-testid={testid}>{label}</MagneticButton>;
  return <MagneticButton as={Link} to={to} className={pill} data-testid={testid}>{label}</MagneticButton>;
}

export function CinematicFooter() {
  // The store is plain JS, so TypeScript can't see its shape; only the user is needed here.
  const { user } = useStore() as unknown as { user: { username: string } | null };
  const wrapperRef = useRef<HTMLDivElement>(null);
  const giantTextRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || reducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      // The wordmark rises and grows as the footer is revealed.
      gsap.fromTo(giantTextRef.current, { y: "10vh", scale: 0.8, opacity: 0 }, {
        y: "0vh", scale: 1, opacity: 1, ease: "power1.out",
        scrollTrigger: { trigger: wrapper, start: "top 80%", end: "bottom bottom", scrub: 1 },
      });
      // Then the heading and links slide up, one after the other.
      gsap.fromTo([headingRef.current, linksRef.current], { y: 50, opacity: 0 }, {
        y: 0, opacity: 1, stagger: 0.15, ease: "power3.out",
        scrollTrigger: { trigger: wrapper, start: "top 40%", end: "bottom bottom", scrub: 1 },
      });
    }, wrapper);
    // Pictures above load lazily and change the page's height: keep the triggers in step.
    let timer = 0;
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    };
    const watch = new ResizeObserver(refresh);
    watch.observe(document.body);
    document.fonts?.ready.then(refresh).catch(() => {});
    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
      ctx.revert();
    };
  }, []);

  const toTop = () => window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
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
        <div ref={giantTextRef} aria-hidden="true" className="footer-giant pointer-events-none absolute -bottom-[3vh] hidden sm:block left-1/2 -translate-x-1/2 select-none whitespace-nowrap font-display">
          user.pet
        </div>

        <div className="absolute inset-x-0 top-[calc(var(--upet-header-h)+2.5rem)] z-10 -rotate-2 scale-110 overflow-hidden border-y border-line bg-surface py-3.5 [@media(max-height:620px)]:hidden" aria-hidden="true">
          <div className="footer-marquee flex w-max text-sm text-muted-foreground">
            <MarqueeRow />
            <MarqueeRow />
          </div>
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 pt-32 [@media(max-height:620px)]:py-16">
          <h2 ref={headingRef} className="max-w-3xl text-center font-display text-5xl sm:text-7xl">
            Your corner of the internet is <span className="text-primary">waiting.</span>
          </h2>
          <div ref={linksRef} className="mt-10 flex w-full flex-col items-center gap-6">
            <div className="flex flex-wrap justify-center gap-3">
              <MagneticButton as={Link} to={user ? "/dashboard/editor" : "/login?mode=signup"} data-testid="end-cta" className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 text-base font-medium text-primary-foreground hover:bg-primary/90">
                {user ? "Open your editor" : "Make yours"} <ArrowRight className="size-4" aria-hidden="true" />
              </MagneticButton>
              <MagneticButton as={Link} to="/explore" className="inline-flex h-12 items-center rounded-full border border-line-strong bg-surface px-7 text-base text-foreground hover:bg-surface-raised">
                See real pages
              </MagneticButton>
            </div>
            <nav aria-label="Footer" className="grid w-full max-w-sm grid-cols-3 gap-2.5 sm:flex sm:max-w-xl sm:flex-wrap sm:justify-center sm:gap-2">
              {LINKS.map(([label, to]) => <FooterLink key={label} to={to} label={label} />)}
            </nav>
          </div>
        </div>

        <div className="relative z-20 flex w-full flex-col items-center justify-between gap-4 px-6 pb-8 sm:flex-row md:px-12">
          <p className="order-2 text-xs text-faint sm:order-1">© {new Date().getFullYear()} user.pet</p>
          <p className="order-1 rounded-full border border-line bg-surface px-4 py-2 text-xs text-muted-foreground sm:order-2">Made for people, not templates.</p>
          <MagneticButton as="button" type="button" onClick={toTop} aria-label="Back to top" className="order-3 grid size-11 place-items-center rounded-full border border-line bg-surface text-muted-foreground hover:border-line-strong hover:text-foreground">
            <ArrowUp className="size-4" aria-hidden="true" />
          </MagneticButton>
        </div>
      </footer>
    </div>
  );
}

export default CinematicFooter;
