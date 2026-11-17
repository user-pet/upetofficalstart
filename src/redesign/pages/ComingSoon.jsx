import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { DISCORD_URL } from "../../shared/links.js";

const RELEASES = [
  {
    version: "v0.2.0",
    date: "November 2026",
    title: "A new user.pet: fonts, the Wall, pages and a calmer dashboard",
    items: [
      "A new look for the site and dashboard, with a live preview beside everything you change, undo and redo, and six ready-made looks to start from.",
      "36 profile fonts with pairings, your own font file, and control over the weight, spacing and case of your name.",
      "The Wall layout: tiles for links, music, clocks, notes, countdowns and pictures, plus extra pages at user.pet/yourname/page.",
      "Card frames, new ways for your page to arrive, pointer shapes and a soft link style.",
      "Pin or schedule links, see link clicks, share with a QR code, and get a proper preview when your link is posted.",
      "Find synced lyrics with one search, import your links from Linktree, and use yourname.user.pet as well.",
      "Report a page from its share bar, and a clearer way to reset your password.",
    ],
  },
  {
    version: "v0.1.02",
    date: "2026",
    title: "Theme Presets, Mobile Responsive Polish & Security Hardening",
    items: [
      "Added one-click curated theme palettes in the Card editor (Midnight Glass, Cyber Neon, Obsidian Minimal, Sakura Frost, Sunset Ember, Emerald Matrix).",
      "Added drag-and-drop reordering for profile links and lyric lines alongside mobile touch controls.",
      "Upgraded Explore directory with filter pills (Most viewed, Verified & Staff, With music, A–Z) and richer profile cards.",
      "Hardened public profile entry gates, OAuth callback state verification, and responsive layouts down to 320px phones.",
    ],
  },
  {
    version: "v0.1.01",
    date: "2026",
    title: "Synced Lyrics Studio, Profile Presets & Help Centre",
    items: [
      "Introduced waveform lyric synchronization with LRC import/export and Spacebar tap-to-sync.",
      "Added up to 5 switchable profile presets so you can save complete looks and switch live anytime.",
      "Launched the dedicated Help Centre and ticket portal at help.user.pet.",
    ],
  },
];

const TITLES = { status: "Status", changelog: "Changelog", legal: "Terms", terms: "Terms", support: "Support" };
const action = "inline-flex h-10 items-center gap-2 rounded-md px-4 text-sm";

export default function ComingSoon({ name = "Page" }) {
  const key = name.toLowerCase();
  return (
    <section data-testid={`coming-soon-${key}`} className="page max-w-3xl">
      <p className="label">user.pet</p>
      <h1 className="mt-4 font-display text-5xl">{TITLES[key] || name}</h1>

      {key === "status" && (
        <div className="panel mt-8 p-6">
          <p className="text-lg text-foreground">There's no live status page yet.</p>
          <p className="mt-2 text-base text-muted-foreground">If your page or the dashboard isn't working, tell us in Discord and we'll look straight away.</p>
          <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={`${action} mt-5 bg-primary font-medium text-primary-foreground hover:bg-primary/90`}>Report a problem on Discord <ArrowUpRight className="size-4" aria-hidden="true" /></a>
        </div>
      )}

      {key === "changelog" && (
        <ol className="mt-8 space-y-4">
          {RELEASES.map((release) => (
            <li key={release.version} className="panel p-6">
              <p className="flex items-center gap-3 text-sm text-faint"><span className="font-figure text-lg text-primary">{release.version}</span>{release.date}</p>
              <h2 className="mt-2 font-display text-2xl">{release.title}</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-base text-muted-foreground marker:text-faint">
                {release.items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      )}

      {(key === "legal" || key === "terms") && (
        <div className="panel mt-8 space-y-4 p-6 text-base text-muted-foreground">
          <p className="text-lg text-foreground">Acceptable use</p>
          <p>By creating or viewing a profile on user.pet, you agree to keep uploaded media, links and profile content lawful, respectful, and free of malicious code or impersonation.</p>
          <p>You keep ownership of the media and links you publish on your profile.</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link to="/privacy" className={`${action} border border-line-strong text-foreground hover:bg-surface-raised`}>Privacy policy</Link>
            <a href="https://help.user.pet/legal/terms" className={`${action} text-muted-foreground hover:text-foreground`}>Full terms in the Help Centre <ArrowUpRight className="size-4" aria-hidden="true" /></a>
          </div>
        </div>
      )}

      {key === "support" && (
        <div className="panel mt-8 space-y-4 p-6 text-base text-muted-foreground">
          <p className="text-lg text-foreground">Need help with your account, badges or the editor?</p>
          <p>The Help Centre has guides and FAQs, and you can open a ticket with the team there.</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <a href="/help-preview" className={`${action} bg-primary font-medium text-primary-foreground hover:bg-primary/90`}>Open the Help Centre <ArrowUpRight className="size-4" aria-hidden="true" /></a>
            <a href="/help-preview/contact" className={`${action} border border-line-strong text-foreground hover:bg-surface-raised`}>Contact and tickets</a>
          </div>
        </div>
      )}

      {!TITLES[key] && <p className="mt-6 max-w-md text-base text-muted-foreground">We're still finishing this page. Check back soon.</p>}

      <Link to="/" data-testid="coming-soon-home" className="mt-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden="true" />Back home</Link>
    </section>
  );
}
