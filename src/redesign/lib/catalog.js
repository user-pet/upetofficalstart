import { useEffect, useState } from "react";
import { normalizeDecorations } from "../../shared/decorations";
import { PLATFORM_LIST, platformFor } from "./platforms";

const REMOTE = "https://raw.githubusercontent.com/wickstudio/Discord-Avatar-Decoration-Bot/main/effects.json";
let cache = null;

export const loadDecorations = async () => {
  if (cache) return cache;
  for (const src of ["/decorations.json", REMOTE]) {
    try {
      const res = await fetch(src);
      if (res.ok) {
        cache = normalizeDecorations(await res.json());
        return cache;
      }
    } catch (e) {
      continue;
    }
  }
  return [];
};

export const useDecorations = () => {
  const [state, setState] = useState({ loading: true, items: cache || [] });
  useEffect(() => {
    let alive = true;
    loadDecorations().then((items) => alive && setState({ loading: false, items }));
    return () => { alive = false; };
  }, []);
  return state;
};

export const BADGES = [
  { id: "founder", label: "Founder", color: "#fbbf24", desc: "Founder of user.pet", lockedVisible: true },
  { id: "staff", label: "Staff", color: "#6cc4ff", desc: "user.pet team member" },
  { id: "verified", label: "Verified", color: "#3ba7ff", desc: "Verified identity" },
  { id: "premium", label: "Premium", color: "#ffd166", desc: "Supports user.pet" },
  { id: "og", label: "OG", color: "#c4b5fd", desc: "Joined in the first wave" },
  { id: "booster", label: "Booster", color: "#ff73fa", desc: "Boosted the Discord" },
  // Referral track (Discord invites). Each tier replaces the last.
  { id: "invite1", label: "Spark", color: "#d98a4e", desc: "Invited 15 people to the Discord", track: "referral" },
  { id: "invite2", label: "Glow", color: "#b4c0d2", desc: "Invited 35 people to the Discord", track: "referral" },
  { id: "invite3", label: "Flare", color: "#f4b93e", desc: "Invited 55 people to the Discord", track: "referral" },
  { id: "invite4", label: "Comet", color: "#ff3d8b", desc: "Invited 75 people to the Discord", track: "referral" },
  { id: "invite5", label: "Nova", color: "#9a6bff", desc: "Invited 95 people to the Discord", track: "referral" },
  { id: "invite6", label: "Supernova", color: "#7cf0ff", desc: "Invited 115 people to the Discord", track: "referral" },
  { id: "bughunter", label: "Bug Hunter", color: "#4ade80", desc: "Reported a real bug" },
  { id: "donor", label: "Donor", color: "#fb7185", desc: "Donated to the project" },
  { id: "seller", label: "Seller", color: "#f59e0b", desc: "Sold on the marketplace" },
];

// Link platforms now live in lib/platforms.js; these keep older imports working.
export const PLATFORMS = PLATFORM_LIST.map((platform) => platform.id);
export const detectPlatform = (url = "") => platformFor(url);

export const iconUrl = (platform, color = "ffffff") => {
  if (platform === "website") return null;
  if (platform === "namemc") return "/icons/namemc.png";
  return `https://cdn.simpleicons.org/${platform}/${color.replace("#", "")}`;
};

// [brand colour, profile address prefix] for each platform.
export const BRAND = Object.fromEntries(PLATFORM_LIST.map((platform) => [platform.id, [platform.color, platform.prefix || "https://"]]));
export const TEXT_FX = ["none", "glitch", "typewriter", "morph", "flicker", "rainbow", "neon", "wave", "bounce", "shake", "gradient", "blurin", "scramble", "rgb", "outline", "pulse", "fire", "ice", "sparkle", "float", "chroma", "3d", "swing"];
