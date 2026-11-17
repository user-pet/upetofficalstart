import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, RotateCcw, LayoutGrid, FileStack, Type, CalendarClock, Palette, Sparkles, Music2, Share2 } from "lucide-react";
import { useStore } from "../lib/store";
import LiveProfilePreview from "../components/LiveProfilePreview";
import { HeroProfile, useHeroDraft, HERO_ACCENTS, HERO_LOOKS, HERO_BACKGROUNDS, HERO_FONTS, HERO_LAYOUTS, HERO_ENTRANCES, HERO_FRAMES } from "../components/HeroStudio";
import { BACKGROUNDS, OVERLAYS, CURSORS, LAYOUTS, ENTRANCES, TILE_TYPES } from "../lib/effectRegistry";
import { PROFILE_FONTS } from "../lib/profileFonts";
import { Iphone } from "../components/ui/iphone";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { Accordion, AccordionItem } from "../components/ui/accordion";
import { DISCORD_URL } from "../../shared/links.js";
import { Logo } from "../components/Logo";

// The particle engine is large, so the sparkles load after the page shows.
const SparklesCore = lazy(() => import("../components/ui/sparkles"));
// The woven threads behind the page load once someone scrolls past the logo.
const WebThreads = lazy(() => import("../components/ui/web-threads"));

// The site accent, read from the tokens so re-skinning the site re-skins the
// threads; the second colour is the accent mixed 45% towards white.
const accentColors = () => {
  const accent = (typeof window !== "undefined" && getComputedStyle(document.documentElement).getPropertyValue("--upet-accent").trim()) || "#ff3d8b";
  const match = /^#?([0-9a-f]{6})$/i.exec(accent);
  if (!match) return ["#ff3d8b", "#ff94bf"];
  const n = parseInt(match[1], 16);
  const light = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (255 - c) * 0.45));
  return [`#${match[1]}`, `#${light.map((c) => c.toString(16).padStart(2, "0")).join("")}`];
};

// Real counts from the registries; "none" options don't count.
const real = (list) => list.filter((item) => item.id && item.id !== "none").length;
const STATS = [
  [real(PROFILE_FONTS), "fonts, or upload your own"],
  [LAYOUTS.length, "layouts"],
  [TILE_TYPES.length, "kinds of tile"],
  [real(ENTRANCES), "ways to arrive"],
  [real(BACKGROUNDS) + real(OVERLAYS) + real(CURSORS), "backgrounds, overlays and cursor effects"],
];

const PEOPLE = [
  { username: "lamp", note: "Cold blue light, a soundtrack and a little after-dark mood." },
  { username: "meow", note: "Soft colours, synced lyrics, a world of their own." },
];

const WALKTHROUGH = [
  { id: "look", Icon: Palette, label: "Pick a look", title: "Start from a look, then make it yours.", body: "Six card looks, nine layouts and 36 fonts, all previewed with your own name and colours. Start from a ready-made look if you like; undo is one click away.", image: "/homepage/walkthrough-look.webp", alt: "The profile editor's Card tab, with ready-made looks and card styles beside a phone preview." },
  { id: "mood", Icon: Sparkles, label: "Set the mood", title: "Give the page an atmosphere.", body: "Live backgrounds, overlays, cursor effects and text effects, in your colours. The preview updates as you go.", image: "/homepage/walkthrough-mood.webp", alt: "The profile editor's Background tab, with live background tiles beside a phone preview." },
  { id: "sound", Icon: Music2, label: "Add your sound", title: "Bring the song you can't stop playing.", body: "Upload a track or paste a Spotify, YouTube or SoundCloud link. Then search for synced lyrics, or tap them in time yourself.", image: "/homepage/walkthrough-sound.webp", alt: "The profile editor's Music tab, searching for synced lyrics, beside a phone preview." },
  { id: "share", Icon: Share2, label: "Share it", title: "One link, and you can see who came.", body: "Copy your link or QR code, then watch views and link clicks on your overview. Nothing goes live until you press Save.", image: "/homepage/walkthrough-share.webp", alt: "The dashboard overview, with the page address, share buttons and view counts." },
];

const FREE = ["Your own address at yourname.user.pet", "Every look, layout, font and colour", "Tiles and extra pages", "All backgrounds, overlays and cursor effects", "Music player and synced lyrics", "Views and link clicks on your overview", "Bring your links from Linktree"];
const LATER = ["Everything in Free", "A supporter badge on your page", "Early access to new effects", "Helps keep user.pet independent"];

const outLink = "text-foreground underline underline-offset-2 hover:text-primary";
const FAQ = [
  ["Who is user.pet for?", "Anyone who wants one link that feels like them: artists, gamers, streamers, people with a lot of tabs open. Put your work, your places and your music on one page."],
  ["Can I make a page right now?", <>New pages are invite-only while we finish things. You can look around real pages now, and ask for an invite in <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={outLink}>our Discord</a>.</>],
  ["How much can I change?", "Layout, card look, frame, fonts, colours, backgrounds, overlays, cursor, text effects, tiles, extra pages, links, music, lyrics and the entry screen. Save different looks and switch between them."],
  ["Can I bring my links from Linktree?", "Yes. In the editor, open Links and paste your Linktree address under Bring your links. Your public links come straight in, and go live when you press Save."],
  ["Can I use my own font?", "Yes. Pick from 36 fonts in eight styles, pair a headline font with a text font, or upload your own .woff2, .woff, .ttf or .otf file."],
  ["What's my address?", "yourname.user.pet: your own address, not a link with a slash. user.pet/yourname works too, and extra pages live at yourname.user.pet/setup and similar."],
  ["Does it work on phones?", "Yes. Pages fit small screens and respect reduced-motion settings. In the editor, the preview sits beside your settings on a computer and is one tap away on a phone."],
  ["What does it cost?", "It's free. We'll add an optional paid tier later, and everything on the Free list stays free."],
];

function Swatch({ name, value, active, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} aria-label={name} title={name}
      className={`grid size-9 place-items-center rounded-full border-2 ${active ? "border-foreground" : "border-transparent hover:border-line-strong"}`}>
      <span className="size-6 rounded-full" style={{ background: value }} />
    </button>
  );
}

function Choice({ active, onClick, children, testid }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} data-testid={testid}
      className={`h-9 rounded-md border px-3 text-sm ${active ? "border-primary bg-primary/10 text-foreground" : "border-line text-muted-foreground hover:border-line-strong hover:text-foreground"}`}>
      {children}
    </button>
  );
}

const Row = ({ label, children }) => (
  <div>
    <p className="label">{label}</p>
    <div className="mt-2 flex flex-wrap gap-2">{children}</div>
  </div>
);

function MakeYours({ user, testid, className = "" }) {
  return (
    <Link to={user ? "/dashboard/editor" : "/login?mode=signup"} data-testid={testid} className={`inline-flex h-12 shrink-0 items-center gap-2 rounded-md bg-primary px-6 text-base font-medium text-primary-foreground hover:bg-primary/90 ${className}`}>
      {user ? "Open your editor" : "Make yours"} <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );
}

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (value) => Math.min(1, Math.max(0, value));

function useReducedMotion() {
  const [reduce, setReduce] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduce;
}

// The first screen: the logo on its own, big, with sparkles falling from a line
// under it and no background. Scrolling shrinks the logo into its place in the
// header while the site scrolls up underneath. The travelling logo is the same
// component as the header's, so the two swap without a jump.
function LogoIntro({ onStart, dustRef }) {
  const reduce = useReducedMotion();
  const introRef = useRef(null);
  const placeRef = useRef(null);
  const logoRef = useRef(null);
  const fadeRefs = useRef([]);
  const geo = useRef({ dx: 0, dy: 0, scale: 1 });
  const started = useRef(false);
  const [box, setBox] = useState(null);
  // The travelling logo waits for the brand font, so it never jumps when it loads.
  const [fontsReady, setFontsReady] = useState(() => typeof document === "undefined" || document.fonts?.status === "loaded");

  // Where the header logo sits, and how big the intro logo should be.
  useLayoutEffect(() => {
    const measure = () => {
      const target = document.querySelector('[data-testid="header-logo"]');
      const place = placeRef.current;
      if (!target || !place) return;
      const t = target.getBoundingClientRect();
      if (!t.width) return;
      // Phones get a bigger logo (most of the width); larger screens 70%.
      const share = window.innerWidth < 640 ? 0.84 : 0.7;
      const scale = Math.max(1.5, Math.min(6, (window.innerWidth * share) / t.width));
      place.style.height = `${t.height * scale}px`;
      const p = place.getBoundingClientRect();
      geo.current = {
        scale,
        dx: p.left + p.width / 2 - (t.left + t.width / 2),
        dy: p.top + window.scrollY + p.height / 2 - (t.top + t.height / 2),
      };
      setBox({ left: t.left, top: t.top, width: t.width, height: t.height, scale });
    };
    measure();
    document.fonts?.ready.then(() => { measure(); setFontsReady(true); }).catch(() => setFontsReady(true));
    // Phones change the visible height as the address bar hides and shows.
    const viewport = window.visualViewport;
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    viewport?.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
      viewport?.removeEventListener("resize", measure);
    };
  }, []);

  // Follow the scroll, at most once a frame.
  useEffect(() => {
    if (!box) return undefined;
    const root = document.documentElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = introRef.current?.offsetHeight || window.innerHeight;
      // Docks by just over half a screen of scrolling, so it never feels stuck.
      const p = clamp01(window.scrollY / (height * 0.55));
      const docked = p >= 0.999;
      fadeRefs.current.forEach((el) => { if (el) el.style.opacity = String(clamp01(1 - p / 0.35)); });
      // On phones the threads sit behind the text at 40%, so the words stay readable.
      const strength = window.innerWidth < 640 ? 0.4 : 1;
      if (dustRef.current) dustRef.current.style.opacity = String(clamp01((p - 0.3) / 0.7) * strength);
      if (p > 0.01 && !started.current) { started.current = true; onStart(); }
      if (reduce) return;
      const e = easeInOut(p);
      const { dx, dy, scale } = geo.current;
      if (logoRef.current) {
        logoRef.current.style.transform = `translate3d(${dx * (1 - e)}px, ${dy * (1 - e)}px, 0) scale(${1 + (scale - 1) * (1 - e)})`;
        logoRef.current.style.opacity = docked ? "0" : "1";
      }
      root.toggleAttribute("data-home-intro", !docked);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
      root.removeAttribute("data-home-intro");
    };
  }, [box, fontsReady, reduce, onStart, dustRef]);

  return (
    <section ref={introRef} className="relative flex h-[66svh] min-h-[22rem] flex-col sm:h-[calc(100svh-var(--upet-header-h))] sm:min-h-[26rem] items-center justify-center" aria-label="user.pet" data-testid="home-intro">
      <div ref={placeRef} className="grid w-full place-items-center" style={{ height: 120 }}>
        {reduce && box && <div style={{ transform: `scale(${box.scale})` }}><Logo mark /></div>}
      </div>
      <div ref={(el) => { fadeRefs.current[0] = el; }} className="pointer-events-none relative mt-6 h-28 w-[min(38rem,88vw)] [mask-image:radial-gradient(60%_100%_at_50%_0%,black_45%,transparent)]" aria-hidden="true" data-testid="hero-sparkles">
        <div className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent" />
        <div className="absolute inset-x-40 top-0 h-[2px] bg-gradient-to-r from-transparent via-primary/70 to-transparent" />
        <Suspense fallback={null}>
          <SparklesCore background="transparent" minSize={0.4} maxSize={1} particleDensity={1200} speed={2} particleColor="#f3ebdd" className="h-full w-full" />
        </Suspense>
      </div>
      <p ref={(el) => { fadeRefs.current[1] = el; }} className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-1 text-sm text-faint" aria-hidden="true">
        Scroll
        <ChevronDown className="size-4" />
      </p>
      {!reduce && box && fontsReady && createPortal(
        <div ref={logoRef} aria-hidden="true" className="pointer-events-none fixed z-[45] flex items-center" style={{ left: box.left, top: box.top, width: box.width, height: box.height, transformOrigin: "50% 50%" }} data-testid="intro-logo">
          <Logo mark />
        </div>,
        document.body,
      )}
    </section>
  );
}

function Hero({ draft, user }) {
  return (
    <section className="page grid gap-8 pb-20 pt-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-x-16 lg:gap-y-10 lg:pt-16" aria-labelledby="home-title">
      <div className="min-w-0 lg:self-end">
        <p className="label">Link in bio, made by you</p>
        <h1 id="home-title" data-testid="hero-title" className="mt-4 font-display text-5xl 2xl:text-6xl">
          Make a page that looks like <span className="text-primary">you.</span>
        </h1>
        <p className="mt-5 max-w-lg text-lg text-muted-foreground">
          Your links, your music, your fonts and your colours on one page. The phone shows a real page: change it before you even sign up.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <MakeYours user={user} testid="hero-cta" />
          <Link to="/explore" data-testid="hero-explore" className="inline-flex h-12 items-center rounded-md border border-line-strong px-5 text-base text-foreground hover:bg-surface-raised">
            See real pages
          </Link>
        </div>
        {!user && <p className="mt-3 text-sm text-faint">New pages are invite-only for now.</p>}
      </div>

      <figure className="mx-auto w-full max-w-[17rem] sm:max-w-[20rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-[22rem] lg:self-center" data-testid="hero-preview">
        <Iphone style={{ width: "100%" }}>
          <HeroProfile draft={draft} className="h-full w-full" />
        </Iphone>
        <figcaption className="mt-4 text-center text-sm text-faint"><span className="text-foreground">{draft.handle}</span>.user.pet · rendered like a real page</figcaption>
      </figure>

      <div className="glass min-w-0 rounded-lg p-5 lg:self-start" aria-label="Try the editor">
        <label className="block">
          <span className="label">Your name</span>
          <input value={draft.name} onChange={(e) => draft.setName(e.target.value.slice(0, 24))} maxLength={24} data-testid="hero-name"
            className="mt-2 h-11 w-full rounded-md border border-line bg-surface-raised px-3 text-base text-foreground outline-hidden hover:border-line-strong focus:border-primary" />
        </label>
        <Tabs defaultValue="style" className="mt-5">
          <TabsList aria-label="What to change">
            <TabsTrigger value="style">Style</TabsTrigger>
            <TabsTrigger value="type">Type</TabsTrigger>
            <TabsTrigger value="layout">Layout</TabsTrigger>
            <TabsTrigger value="motion">Motion</TabsTrigger>
          </TabsList>
          <TabsContent value="style" className="mt-4 space-y-4">
            <div>
              <p className="label">Colour</p>
              <div className="mt-2 flex flex-wrap gap-1">{HERO_ACCENTS.map(([name, value]) => <Swatch key={value} name={name} value={value} active={draft.accent === value} onClick={() => draft.setAccent(value)} />)}</div>
            </div>
            <Row label="Look">{HERO_LOOKS.map(([id, name]) => <Choice key={id} active={draft.look === id} onClick={() => draft.setLook(id)} testid={`hero-look-${id}`}>{name}</Choice>)}</Row>
            <Row label="Background">{HERO_BACKGROUNDS.slice(0, 5).map(([id, name]) => <Choice key={id} active={draft.background === id} onClick={() => draft.setBackground(id)} testid={`hero-bg-${id}`}>{name}</Choice>)}</Row>
          </TabsContent>
          <TabsContent value="type" className="mt-4">
            <Row label="Font pairing">{HERO_FONTS.map(([id, name]) => <Choice key={id} active={draft.font === id} onClick={() => draft.setFont(id)} testid={`hero-font-${id}`}>{name}</Choice>)}</Row>
            <p className="mt-3 text-sm text-faint">36 fonts in the editor, or upload your own.</p>
          </TabsContent>
          <TabsContent value="layout" className="mt-4 space-y-4">
            <Row label="Layout">{HERO_LAYOUTS.map(([id, name]) => <Choice key={id} active={draft.layout === id} onClick={() => draft.setLayout(id)} testid={`hero-layout-${id}`}>{name}</Choice>)}</Row>
            <Row label="Frame">{HERO_FRAMES.map(([id, name]) => <Choice key={id} active={draft.frame === id} onClick={() => draft.setFrame(id)} testid={`hero-frame-${id}`}>{name}</Choice>)}</Row>
          </TabsContent>
          <TabsContent value="motion" className="mt-4">
            <Row label="How it arrives">{HERO_ENTRANCES.map(([id, name]) => <Choice key={id} active={draft.entrance === id} onClick={() => draft.setEntrance(id)} testid={`hero-entrance-${id}`}>{name}</Choice>)}</Row>
            <button type="button" onClick={draft.replay} className="mt-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground" data-testid="hero-replay"><RotateCcw className="size-4" aria-hidden="true" />Play it again</button>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}

// Every page gets name.user.pet, shown with whatever name the visitor typed in the hero.
const ADDRESS_POINTS = ["Short enough to say out loud", "Looks right in any bio", "Extra pages at the same address", "user.pet/yourname works too"];

function Address({ handle }) {
  return (
    <section id="address" className="page scroll-mt-24 py-24" aria-labelledby="address-title">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center">
        <div>
          <h2 id="address-title" className="font-display text-4xl sm:text-5xl">Not a link with a slash. Your own address.</h2>
          <p className="mt-5 max-w-md text-lg text-muted-foreground">Every page gets its own web address with your name at the front. Put it in your bio, on a poster or on your stream.</p>
        </div>
        <div className="min-w-0 rounded-xl border border-line bg-surface p-6 sm:p-8" data-testid="home-address">
          <p className="break-all font-display text-4xl sm:text-5xl xl:text-6xl"><span className="text-primary">{handle}</span>.user.pet</p>
          <ul className="mt-6 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {ADDRESS_POINTS.map((point) => <li key={point} className="flex gap-3 text-base text-muted-foreground"><Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />{point}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

const WALL_POINTS = [
  [LayoutGrid, "Tiles", `${TILE_TYPES.length} kinds of tile in four sizes: links, music, a clock, notes, countdowns, pictures. Drag them into any order.`],
  [FileStack, "Pages", "Add a setup list, a gallery or a longer story behind your profile, each at its own address."],
  [Type, "Type", "Pair a headline font with a text font, set the weight and spacing of your name, or bring your own font file."],
  [CalendarClock, "Links on a timer", "Pin a link to the top, or set it to appear and disappear on the dates you choose."],
];

function Wall() {
  return (
    <section id="wall" className="scroll-mt-24 border-t border-line" aria-labelledby="wall-title">
      <div className="page grid gap-12 py-24 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:items-center">
        <div>
          <h2 id="wall-title" className="font-display text-4xl sm:text-5xl">More than a list of links.</h2>
          <p className="mt-5 max-w-md text-lg text-muted-foreground">Build a page out of tiles, add pages behind it, and set every word in the type you like.</p>
          <dl className="mt-10 space-y-6">
            {WALL_POINTS.map(([Icon, title, body]) => (
              <div key={title} className="flex gap-4">
                <Icon className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <dt className="text-base font-medium text-foreground">{title}</dt>
                  <dd className="mt-1 text-base text-muted-foreground">{body}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
        <figure className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface" data-testid="home-wall-demo">
          <div className="flex h-10 items-center border-b border-line px-4 text-sm text-faint"><span className="text-foreground">mika</span>.user.pet</div>
          <img src="/homepage/wall.webp" alt="A user.pet wall: a header with the name mika, a clock, a countdown, link tiles and a note." width="1120" height="808" loading="lazy" className="block h-auto w-full" />
        </figure>
      </div>
    </section>
  );
}

function Walkthrough() {
  const [active, setActive] = useState(WALKTHROUGH[0].id);
  return (
    <section id="walkthrough" className="page scroll-mt-24 py-24" aria-labelledby="walkthrough-title">
      <h2 id="walkthrough-title" className="max-w-2xl font-display text-4xl sm:text-5xl">An editor that shows you the page while you make it.</h2>
      <Tabs value={active} onValueChange={setActive} className="mt-10">
        <TabsList aria-label="How it works" className="h-auto max-w-full justify-start gap-1 overflow-x-auto rounded-lg border border-line bg-surface p-1 [corner-shape:round] [scrollbar-width:none] dark:bg-surface">
          {WALKTHROUGH.map(({ id, label, Icon }) => (
            <TabsTrigger key={id} value={id} data-testid={`walkthrough-${id}`} className="h-10 shrink-0 gap-2 rounded-md px-4 text-sm text-muted-foreground [corner-shape:round] hover:bg-surface-raised data-[state=active]:bg-foreground data-[state=active]:text-background dark:data-[state=active]:bg-foreground [&_svg]:size-4">
              <Icon aria-hidden="true" />{label}
            </TabsTrigger>
          ))}
        </TabsList>
        {WALKTHROUGH.map((step) => (
          <TabsContent key={step.id} value={step.id} className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-start">
            <div className="lg:pt-4">
              <h3 className="font-display text-2xl sm:text-3xl">{step.title}</h3>
              <p className="mt-3 max-w-md text-base text-muted-foreground">{step.body}</p>
            </div>
            <figure className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface">
              <img src={step.image} alt={step.alt} width="1440" height="900" loading="lazy" className="block h-auto w-full" />
            </figure>
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}

// The same page as the phone at the top, shown wide, so visitors can try every background.
function Backgrounds({ draft }) {
  const choices = HERO_BACKGROUNDS.filter(([id]) => id !== "none");
  return (
    <section id="effects" className="scroll-mt-24 border-t border-line" aria-labelledby="effects-title">
      <div className="page py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="effects-title" className="max-w-2xl font-display text-4xl sm:text-5xl">Backgrounds that move, in your colours.</h2>
          <p className="max-w-sm text-base text-muted-foreground">The same page as the phone at the top, just wider. Pick a background and a colour.</p>
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] lg:items-start">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
            <div>
              <p className="label">Background</p>
              <div className="mt-2 grid gap-1" data-testid="home-backgrounds">
                {choices.map(([id, name]) => {
                  const on = draft.background === id;
                  return (
                    <button key={id} type="button" aria-pressed={on} onClick={() => draft.setBackground(id)} data-testid={`home-effect-${id}`}
                      className={`flex h-11 items-center justify-between rounded-md border px-3 text-left text-base ${on ? "border-line-strong bg-surface-raised text-foreground" : "border-transparent text-muted-foreground hover:bg-surface hover:text-foreground"}`}>
                      {name}
                      {on && <Check className="size-4 text-primary" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="label">Colour</p>
              <div className="mt-2 flex flex-wrap gap-1">{HERO_ACCENTS.map(([name, value]) => <Swatch key={value} name={name} value={value} active={draft.accent === value} onClick={() => draft.setAccent(value)} />)}</div>
            </div>
          </div>
          <figure className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface" data-testid="home-effect-stage">
            <div className="flex h-10 items-center border-b border-line px-4 text-sm text-faint"><span className="text-foreground">{draft.handle}</span>.user.pet</div>
            <div className="aspect-[4/5] sm:aspect-video">
              <HeroProfile draft={draft} className="h-full w-full" />
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { user } = useStore();
  const draft = useHeroDraft();
  // The threads start once someone scrolls past the logo, and fade in with it.
  const dustRef = useRef(null);
  const [dust, setDust] = useState(false);
  const startDust = useRef(() => setDust(true)).current;
  const [threadColors] = useState(accentColors);
  return (
    <div data-testid="home-page" className="relative isolate">
      <div ref={dustRef} className="pointer-events-none fixed inset-0 -z-10" style={{ opacity: 0 }} aria-hidden="true">
        {dust && (
          <Suspense fallback={null}>
            <WebThreads colors={threadColors} coreColor="#FFFFFF" threadCount={6} spread={0.18} speed={0.15} frequency={5.7} position={0.51} angle={-15} glow={0.017} falloff={0.56} brightness={0.5} depth={0.01} dpr={typeof window !== "undefined" && window.innerWidth < 640 ? 1 : 1.5} />
          </Suspense>
        )}
      </div>
      <LogoIntro onStart={startDust} dustRef={dustRef} />
      <Hero draft={draft} user={user} />

      <section className="border-y border-line" aria-label="What you can change">
        <dl className="page grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
          {STATS.map(([value, label], i) => (
            <div key={label} className={`py-8 ${i === STATS.length - 1 ? "col-span-2 sm:col-span-1" : ""} ${i ? "lg:border-l lg:border-line lg:pl-8" : ""}`}>
              <dt className="sr-only">{label}</dt>
              <dd className="font-figure text-5xl text-foreground">{value}</dd>
              <dd className="mt-1 text-sm text-muted-foreground">{label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Address handle={draft.handle} />

      <section id="real-pages" className="scroll-mt-24 border-t border-line" aria-labelledby="community-title">
        <div className="page py-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 id="community-title" className="font-display text-4xl sm:text-5xl">Pages with their own point of view.</h2>
            <Link to="/explore" className="inline-flex items-center gap-2 text-base text-muted-foreground hover:text-foreground">Explore every page <ArrowUpRight className="size-4" aria-hidden="true" /></Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {PEOPLE.map((person) => (
              <article key={person.username} className="overflow-hidden rounded-xl border border-line bg-surface" data-testid={`featured-profile-${person.username}`}>
                <div className="aspect-[5/6] w-full bg-surface-sunken">
                  <LiveProfilePreview username={person.username} className="h-full w-full" />
                </div>
                <div className="flex items-start justify-between gap-4 border-t border-line p-5">
                  <div>
                    <h3 className="font-display text-2xl">@{person.username}</h3>
                    <p className="mt-1 text-base text-muted-foreground">{person.note}</p>
                  </div>
                  <Link to={`/${person.username}`} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md border border-line-strong px-4 text-sm text-foreground hover:bg-surface-raised" aria-label={`Open @${person.username}'s page`}>
                    Open <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <Wall />

      <div className="border-t border-line"><Walkthrough /></div>

      <Backgrounds draft={draft} />

      <section id="pricing" className="scroll-mt-24 border-t border-line" aria-labelledby="pricing-title">
        <div className="page py-24">
          <h2 id="pricing-title" className="font-display text-4xl sm:text-5xl">Free. Really.</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="flex flex-col rounded-lg border border-primary bg-surface p-6 sm:p-8">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-3xl">Free</h3>
                <p><span className="font-figure text-5xl">£0</span><span className="text-sm text-muted-foreground"> forever</span></p>
              </div>
              <ul className="mt-6 flex-1 space-y-3">{FREE.map((item) => <li key={item} className="flex gap-3 text-base"><Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />{item}</li>)}</ul>
              <Link to={user ? "/dashboard/editor" : "/login?mode=signup"} className="mt-8 inline-flex h-11 w-full items-center justify-center rounded-md bg-primary text-base font-medium text-primary-foreground hover:bg-primary/90">{user ? "Open your editor" : "Make yours"}</Link>
            </div>
            <div className="flex flex-col rounded-lg border border-line bg-surface p-6 sm:p-8">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-3xl">Supporter</h3>
                <p className="text-sm text-muted-foreground">Coming later</p>
              </div>
              <ul className="mt-6 space-y-3">{LATER.map((item) => <li key={item} className="flex gap-3 text-base text-muted-foreground"><Check className="mt-1 size-4 shrink-0 text-faint" aria-hidden="true" />{item}</li>)}</ul>
              <p className="mt-6 flex-1 text-sm text-faint">Nothing on the Free list will ever move here.</p>
              <a href={DISCORD_URL} target="_blank" rel="noreferrer" className="mt-8 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-line-strong text-base text-foreground hover:bg-surface-raised">Hear first on Discord <ArrowUpRight className="size-4" aria-hidden="true" /></a>
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 border-t border-line" aria-labelledby="faq-title">
        <div className="page grid gap-10 py-24 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <h2 id="faq-title" className="font-display text-4xl sm:text-5xl">Before you move in.</h2>
          <Accordion type="single" collapsible>
            {FAQ.map(([question, answer]) => (
              <AccordionItem key={question} value={question} title={<span className="text-lg font-normal">{question}</span>}>
                <p className="max-w-2xl text-base text-muted-foreground">{answer}</p>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

    </div>
  );
}
