import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, RotateCcw, LayoutGrid, FileStack, Type, Globe } from "lucide-react";
import { useStore } from "../lib/store";
import LiveProfilePreview from "../components/LiveProfilePreview";
import { HeroProfile, useHeroDraft, HERO_ACCENTS, HERO_LOOKS, HERO_BACKGROUNDS, HERO_FONTS, HERO_LAYOUTS, HERO_ENTRANCES, HERO_FRAMES } from "../components/HeroStudio";
import { BACKGROUNDS, MATERIALS, OVERLAYS, CURSORS, LAYOUTS, FRAMES, ENTRANCES, TILE_TYPES } from "../lib/effectRegistry";
import { PROFILE_FONTS } from "../lib/profileFonts";
import { Iphone } from "../components/ui/iphone";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { Accordion, AccordionItem } from "../components/ui/accordion";

// Real product facts, not vanity numbers.
const STATS = [
  [PROFILE_FONTS.length - 1, "fonts, or upload your own"],
  [LAYOUTS.length, "layouts"],
  [MATERIALS.length * (FRAMES.length), "card looks and frames"],
  [ENTRANCES.length - 1, "ways to arrive"],
  [BACKGROUNDS.length - 1 + OVERLAYS.length - 1 + CURSORS.length - 1, "backgrounds, overlays and trails"],
];

const PEOPLE = [
  { username: "lamp", note: "Cold blue light, a soundtrack and a little after-dark mood." },
  { username: "meow", note: "Soft colours, synced lyrics, a world of their own." },
];

const WALKTHROUGH = [
  { id: "look", label: "Pick a look", title: "Start with a card that feels right.", body: "Six looks, nine layouts and 36 fonts, previewed with your own name and colours before you choose. Change your mind as often as you like.", image: "/homepage/walkthrough-look.webp" },
  { id: "mood", label: "Set the mood", title: "Give the page an atmosphere.", body: "Live backgrounds, overlays, cursor trails and text effects. Everything shows in a phone preview as you go.", image: "/homepage/walkthrough-mood.webp" },
  { id: "sound", label: "Add your sound", title: "Bring the song you can't stop playing.", body: "Upload a track or embed one, then tap your lyrics into time so they play along with it.", image: "/homepage/walkthrough-sound.webp" },
  { id: "share", label: "Share it", title: "One link, and you can see who came.", body: "Copy your link, share it anywhere and watch your views on the overview. Nothing goes live until you press Save.", image: "/homepage/walkthrough-share.webp" },
];

const EFFECTS = [
  ["spotlight", "Light Rays"],
  ["stars", "Galaxy"],
  ["rain", "Lightfall"],
  ["snow", "Pixel Snow"],
  ["topography", "Dither"],
  ["matrix", "Letter Glitch"],
];

const FREE = ["Every look, layout, font and colour", "Tiles, extra pages and your own address", "All live backgrounds, overlays and cursors", "Music player and synced lyrics", "Page views on your overview"];
const LATER = ["Everything in Free", "A supporter badge on your page", "Early access to new effects", "Helps keep user.pet independent"];

const FAQ = [
  ["Who is user.pet for?", "Anyone who wants one link that feels like them: artists, gamers, streamers, people with a lot of tabs open. Put your work, your places and your music in one page."],
  ["Can I make a page right now?", "New pages are invite-only while we finish things. You can explore public pages now, and ask for an invite in our Discord."],
  ["How much can I change?", "Layout, card look, frame, fonts, colours, backgrounds, overlays, cursor, text effects, tiles, extra pages, links, music, lyrics and the entry screen. Save different looks and switch between them."],
  ["Can I use my own font?", "Yes. Pick from 36 fonts in eight styles, pair a headline font with a text font, or upload your own .woff2, .ttf or .otf file."],
  ["What's my address?", "user.pet/yourname, and yourname.user.pet works too. Extra pages live at user.pet/yourname/setup and similar."],
  ["Does it work on phones?", "Yes. Pages adapt to small screens and respect reduced-motion settings. The editor shows a phone preview the whole time."],
  ["What does it cost?", "It's free. We'll add an optional paid tier later; everything on the Free list stays free."],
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

function Hero({ draft, user }) {
  return (
    <section className="page grid gap-8 pb-20 pt-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-x-16 lg:gap-y-8 lg:pt-16" aria-labelledby="home-title">
      <div className="min-w-0 lg:self-end">
        <p className="label">Link in bio, made by you</p>
        <h1 id="home-title" data-testid="hero-title" className="mt-4 font-display text-5xl 2xl:text-6xl">
          Make a page that looks like <span className="text-primary">you.</span>
        </h1>
        <p className="mt-5 max-w-lg text-lg text-muted-foreground">
          Your links, your music, your fonts and your colours on one page. This phone shows a real page: change it before you even sign up.
        </p>
      </div>

      <figure className="mx-auto w-full max-w-[17rem] sm:max-w-[20rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-[22rem] lg:self-center" data-testid="hero-preview">
        <Iphone style={{ width: "100%" }}>
          <HeroProfile draft={draft} className="h-full w-full" />
        </Iphone>
        <figcaption className="mt-4 text-center text-sm text-faint">user.pet/<span className="text-foreground">{draft.handle}</span> · rendered like a real page</figcaption>
      </figure>

      <div className="min-w-0 lg:self-start">

        <div className="glass rounded-lg p-5" aria-label="Try the editor">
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

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link to={user ? "/dashboard/editor" : "/login?mode=signup"} data-testid="hero-cta" className="inline-flex h-12 items-center gap-2 rounded-md bg-primary px-6 text-base font-medium text-primary-foreground hover:bg-primary/90">
            {user ? "Open your editor" : "Make yours"} <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link to="/explore" data-testid="hero-explore" className="inline-flex h-12 items-center rounded-md border border-line-strong px-5 text-base text-foreground hover:bg-surface-raised">
            See real pages
          </Link>
        </div>
        {!user && <p className="mt-3 text-sm text-faint">New pages are invite-only for now.</p>}
      </div>
    </section>
  );
}

const WALL_POINTS = [
  [LayoutGrid, "Tiles", `${TILE_TYPES.length} kinds of tile in four sizes: links, music, a clock, notes, countdowns, pictures. Drag them into any order.`],
  [FileStack, "Pages", "Add a setup list, a gallery or a longer story behind your profile, each at its own address."],
  [Type, "Type", "Pair a headline font with a text font, set the weight and spacing of your name, or bring your own font file."],
  [Globe, "Your address", "user.pet/you, and you.user.pet too. Share it with a link or a QR code."],
];

function Wall() {
  return (
    <section id="wall" className="scroll-mt-24 border-t border-line" aria-labelledby="wall-title">
      <div className="page grid gap-12 py-24 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <div>
          <p className="label">New: the wall</p>
          <h2 id="wall-title" className="mt-4 font-display text-4xl sm:text-5xl">More than a list of links.</h2>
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
        <figure className="glass min-w-0 overflow-hidden rounded-xl" data-testid="home-wall-demo">
          <div className="flex h-10 items-center border-b border-line px-4 text-sm text-faint">user.pet/<span className="text-foreground">mika</span></div>
          <img src="/homepage/wall.webp" alt="A user.pet wall: a header with the name mika, a clock, a countdown, link tiles and a note." width="1440" height="900" loading="lazy" className="block aspect-[16/10] w-full object-cover object-top" />
        </figure>
      </div>
    </section>
  );
}

function Walkthrough() {
  const [active, setActive] = useState(WALKTHROUGH[0].id);
  const step = WALKTHROUGH.find((s) => s.id === active);
  return (
    <section id="walkthrough" className="page scroll-mt-24 py-24" aria-labelledby="walkthrough-title">
      <p className="label">How it works</p>
      <h2 id="walkthrough-title" className="mt-4 max-w-2xl font-display text-4xl sm:text-5xl">An editor that shows you the page while you make it.</h2>
      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <div role="tablist" aria-label="Steps" className="flex flex-col gap-2">
          {WALKTHROUGH.map((s, i) => (
            <button key={s.id} role="tab" id={`step-${s.id}`} aria-selected={active === s.id} aria-controls="walkthrough-panel" onClick={() => setActive(s.id)}
              className={`rounded-lg border p-5 text-left ${active === s.id ? "border-line-strong bg-surface" : "border-transparent hover:bg-surface"}`}>
              <span className={`font-figure text-2xl ${active === s.id ? "text-primary" : "text-faint"}`}>0{i + 1}</span>
              <span className="mt-1 block text-lg font-medium text-foreground">{s.label}</span>
              {active === s.id && <span className="mt-2 block text-base text-muted-foreground">{s.body}</span>}
            </button>
          ))}
        </div>
        <div id="walkthrough-panel" role="tabpanel" aria-labelledby={`step-${step.id}`} className="overflow-hidden rounded-xl border border-line bg-surface">
          <p className="border-b border-line px-5 py-3 text-base text-foreground">{step.title}</p>
          <img src={step.image} alt={`The user.pet dashboard: ${step.label.toLowerCase()}`} width="1440" height="900" loading="lazy" className="block aspect-[16/10] w-full object-cover object-left-top" />
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { user } = useStore();
  const draft = useHeroDraft();
  const tryEffect = (id) => {
    draft.setBackground(id);
    document.getElementById("home-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <div data-testid="home-page">
      <Hero draft={draft} user={user} />

      <section className="border-y border-line" aria-label="What you can change">
        <dl className="page grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
          {STATS.map(([value, label], i) => (
            <div key={label} className={`py-8 ${i ? "lg:border-l lg:border-line lg:pl-8" : ""}`}>
              <dt className="sr-only">{label}</dt>
              <dd className="font-figure text-5xl text-foreground">{value}</dd>
              <dd className="mt-1 text-sm text-muted-foreground">{label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="real-pages" className="page scroll-mt-24 py-24" aria-labelledby="community-title">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="label">Made on user.pet</p>
            <h2 id="community-title" className="mt-4 font-display text-4xl sm:text-5xl">Pages with their own point of view.</h2>
          </div>
          <Link to="/explore" className="inline-flex items-center gap-2 text-base text-muted-foreground hover:text-foreground">Explore every page <ArrowUpRight className="size-4" aria-hidden="true" /></Link>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {PEOPLE.map((person) => (
            <article key={person.username} className="group overflow-hidden rounded-xl border border-line bg-surface" data-testid={`featured-profile-${person.username}`}>
              <div className="aspect-[4/5] w-full bg-surface-sunken">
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
      </section>

      <Wall />

      <div className="border-t border-line"><Walkthrough /></div>

      <section id="effects" className="scroll-mt-24 border-t border-line" aria-labelledby="effects-title">
        <div className="page py-24">
          <p className="label">Backgrounds</p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <h2 id="effects-title" className="max-w-2xl font-display text-4xl sm:text-5xl">Six live backgrounds. Your colours.</h2>
            <p className="max-w-sm text-base text-muted-foreground">Pick one to try it on the page at the top.</p>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3">
            {EFFECTS.map(([id, name]) => (
              <button key={id} type="button" onClick={() => tryEffect(id)} className="group overflow-hidden rounded-lg border border-line bg-surface text-left hover:border-line-strong" data-testid={`home-effect-${id}`}>
                <img src={`/effect-previews/${id}.webp`} alt="" width="280" height="160" loading="lazy" className="aspect-video w-full object-cover" />
                <span className="flex items-center justify-between px-4 py-3 text-base text-foreground">
                  {name}
                  <span className="text-sm text-faint group-hover:text-primary">Try it</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="scroll-mt-24 border-t border-line" aria-labelledby="pricing-title">
        <div className="page py-24">
          <p className="label">Pricing</p>
          <h2 id="pricing-title" className="mt-4 font-display text-4xl sm:text-5xl">Free. Really.</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-primary bg-surface p-6 sm:p-8">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-3xl">Free</h3>
                <p><span className="font-figure text-5xl">£0</span><span className="text-sm text-muted-foreground"> forever</span></p>
              </div>
              <ul className="mt-6 space-y-3">{FREE.map((item) => <li key={item} className="flex gap-3 text-base"><Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />{item}</li>)}</ul>
              <Link to={user ? "/dashboard/editor" : "/login?mode=signup"} className="mt-8 inline-flex h-11 w-full items-center justify-center rounded-md bg-primary text-base font-medium text-primary-foreground hover:bg-primary/90">{user ? "Open your editor" : "Make yours"}</Link>
            </div>
            <div className="rounded-lg border border-line bg-surface p-6 sm:p-8">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-3xl">Supporter</h3>
                <p className="text-sm text-muted-foreground">Coming later</p>
              </div>
              <ul className="mt-6 space-y-3">{LATER.map((item) => <li key={item} className="flex gap-3 text-base text-muted-foreground"><Check className="mt-1 size-4 shrink-0 text-faint" aria-hidden="true" />{item}</li>)}</ul>
              <a href="https://discord.gg/upet" target="_blank" rel="noreferrer" className="mt-8 inline-flex h-11 w-full items-center justify-center rounded-md border border-line-strong text-base text-foreground hover:bg-surface-raised">Hear first on Discord</a>
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 border-t border-line" aria-labelledby="faq-title">
        <div className="page grid gap-10 py-24 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div>
            <p className="label">FAQ</p>
            <h2 id="faq-title" className="mt-4 font-display text-4xl sm:text-5xl">Before you move in.</h2>
          </div>
          <Accordion type="single" collapsible>
            {FAQ.map(([question, answer]) => (
              <AccordionItem key={question} value={question} title={<span className="text-lg font-normal">{question}</span>}>
                <p className="max-w-2xl text-base text-muted-foreground">{answer}</p>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="border-t border-line" data-testid="the-end-section">
        <div className="page flex flex-col items-start gap-8 py-24 md:flex-row md:items-end md:justify-between">
          <h2 className="max-w-3xl font-display text-5xl sm:text-6xl">Your corner of the internet is <span className="text-primary">waiting.</span></h2>
          <Link to={user ? "/dashboard/editor" : "/login?mode=signup"} data-testid="end-cta" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-md bg-primary px-6 text-base font-medium text-primary-foreground hover:bg-primary/90">
            {user ? "Open your editor" : "Make yours"} <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
