import { lazy, Suspense, useMemo, useState } from "react";
import { defaultProfile } from "../lib/profileModel";

const ProfileScene = lazy(() => import("./ProfileCard").then((m) => ({ default: m.ProfileScene })));

// Profile colours the visitor can try. These are profile data, not site chrome.
export const HERO_ACCENTS = [
  ["Hot pink", "#ff3d8b"],
  ["Violet", "#a78bfa"],
  ["Sky", "#62b5ff"],
  ["Mint", "#5eead4"],
  ["Lemon", "#facc15"],
  ["Coral", "#ff7a6b"],
];
export const HERO_LOOKS = [
  ["glass", "Frost"],
  ["solid", "Obsidian"],
  ["neon", "Neon"],
  ["gradient", "Duotone"],
];
export const HERO_BACKGROUNDS = [
  ["none", "Still"],
  ["stars", "Galaxy"],
  ["snow", "Pixel Snow"],
  ["spotlight", "Light Rays"],
  ["rain", "Lightfall"],
  ["topography", "Dither"],
  ["matrix", "Letter Glitch"],
];

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 20) || "you";

export function useHeroDraft() {
  const [name, setName] = useState("you");
  const [accent, setAccent] = useState(HERO_ACCENTS[0][1]);
  const [look, setLook] = useState("glass");
  const [background, setBackground] = useState("stars");
  return { name, setName, accent, setAccent, look, setLook, background, setBackground, handle: slug(name) };
}

// A real profile, rendered by the same code as user.pet/{username}.
export function HeroProfile({ draft, className = "" }) {
  const profile = useMemo(() => {
    const base = defaultProfile(draft.handle);
    return {
      ...base,
      displayName: draft.name.trim() || "you",
      alias: draft.name.trim() || "you",
      bio: "Making things, mostly at night. This page is a sample; change it on the left.",
      location: "Somewhere online",
      badges: [],
      shownBadges: [],
      media: { ...base.media, avatar: { ...base.media.avatar, src: "/homepage/you.svg", type: "image" } },
      card: {
        ...base.card,
        material: draft.look,
        accent: draft.accent,
        cardColor: "#1b1815",
        textColor: "#f3ebdd",
        bgColor: "#100e0c",
        alpha: 0.72,
        radius: 22,
        width: 380,
        layout: "minimal",
        motion: "tilt",
        tilt: true,
        avatarRing: 3,
      },
      effects: { ...base.effects, background: draft.background, backgroundColor: draft.accent, color2: "#f3ebdd", backgroundAmount: 55, textColor: draft.accent },
      badgeStyle: { ...base.badgeStyle, color: draft.accent },
      links: [
        { id: "site", platform: "website", label: "Portfolio", url: "https://example.com" },
        { id: "music", platform: "spotify", label: "On repeat", url: "https://open.spotify.com" },
        { id: "photos", platform: "instagram", label: "Photos", url: "https://instagram.com" },
      ],
      linkStyle: { ...base.linkStyle, glow: 0 },
    };
  }, [draft.name, draft.handle, draft.accent, draft.look, draft.background]);
  return (
    <div className={`editor-preview-frame relative isolate overflow-hidden ${className}`} onClickCapture={(e) => e.target.closest("a") && e.preventDefault()}>
      <Suspense fallback={<div className="h-full w-full bg-surface-sunken" />}>
        <ProfileScene p={profile} scrollable fitPreview className="h-full w-full" />
      </Suspense>
    </div>
  );
}
