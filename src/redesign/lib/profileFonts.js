import { useEffect } from "react";

/*
 * Fonts a profile can use. "" keeps the original profile type, so pages that
 * never chose a font look exactly as before. Each font loads only on the
 * pages that use it; nothing here is loaded site-wide.
 */
const sans = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const serif = "Georgia, 'Times New Roman', serif";
const mono = "ui-monospace, 'SF Mono', Menlo, monospace";
const font = (id, name, group, google, fallback = sans) => ({ id, name, group, google, family: `'${name === "Plus Jakarta" ? "Plus Jakarta Sans" : name === "Playfair" ? "Playfair Display" : name === "Blackletter" ? "UnifrakturMaguntia" : name === "Pixelify" ? "Pixelify Sans" : name === "Bricolage" ? "Bricolage Grotesque" : name === "Cormorant" ? "Cormorant Garamond" : name}', ${fallback}` });

export const FONT_GROUPS = ["Clean", "Display", "Serif", "Mono", "Handwritten", "Pixel", "Gothic", "Sci-fi"];
export const PROFILE_FONTS = [
  { id: "", name: "Original", group: "Clean", family: "" },
  font("geist", "Geist", "Clean", "Geist:wght@100..900"),
  font("inter", "Inter", "Clean", "Inter:wght@100..900"),
  font("dmsans", "DM Sans", "Clean", "DM+Sans:wght@100..1000"),
  font("manrope", "Manrope", "Clean", "Manrope:wght@200..800"),
  font("jakarta", "Plus Jakarta", "Clean", "Plus+Jakarta+Sans:wght@200..800"),
  font("urbanist", "Urbanist", "Clean", "Urbanist:wght@100..900"),
  font("outfit", "Outfit", "Clean", "Outfit:wght@100..900"),
  font("sora", "Sora", "Clean", "Sora:wght@100..800"),
  font("space", "Space Grotesk", "Clean", "Space+Grotesk:wght@300..700"),
  font("syne", "Syne", "Display", "Syne:wght@400..800"),
  font("unbounded", "Unbounded", "Display", "Unbounded:wght@200..900"),
  font("bricolage", "Bricolage", "Display", "Bricolage+Grotesque:wght@200..800"),
  font("archivoblack", "Archivo Black", "Display", "Archivo+Black"),
  font("anton", "Anton", "Display", "Anton"),
  font("bebas", "Bebas Neue", "Display", "Bebas+Neue"),
  font("dela", "Dela Gothic One", "Display", "Dela+Gothic+One"),
  font("editorial", "Playfair", "Serif", "Playfair+Display:ital,wght@0,400..900;1,400..900", serif),
  font("instrument", "Instrument Serif", "Serif", "Instrument+Serif:ital@0;1", serif),
  font("fraunces", "Fraunces", "Serif", "Fraunces:ital,wght@0,100..900;1,100..900", serif),
  font("cormorant", "Cormorant", "Serif", "Cormorant+Garamond:ital,wght@0,300..700;1,300..700", serif),
  font("dmserif", "DM Serif Display", "Serif", "DM+Serif+Display:ital@0;1", serif),
  font("mono", "Geist Mono", "Mono", "Geist+Mono:wght@100..900", mono),
  font("jetbrains", "JetBrains Mono", "Mono", "JetBrains+Mono:wght@100..800", mono),
  font("spacemono", "Space Mono", "Mono", "Space+Mono:ital,wght@0,400;0,700;1,400;1,700", mono),
  font("plexmono", "IBM Plex Mono", "Mono", "IBM+Plex+Mono:wght@400;500;600;700", mono),
  font("caveat", "Caveat", "Handwritten", "Caveat:wght@400..700"),
  font("marker", "Permanent Marker", "Handwritten", "Permanent+Marker"),
  font("gochi", "Gochi Hand", "Handwritten", "Gochi+Hand"),
  font("pixel", "Pixelify", "Pixel", "Pixelify+Sans:wght@400..700", mono),
  font("pressstart", "Press Start 2P", "Pixel", "Press+Start+2P", mono),
  font("vt323", "VT323", "Pixel", "VT323", mono),
  font("silkscreen", "Silkscreen", "Pixel", "Silkscreen:wght@400;700", mono),
  font("gothic", "Blackletter", "Gothic", "UnifrakturMaguntia", serif),
  font("pirata", "Pirata One", "Gothic", "Pirata+One", serif),
  font("orbitron", "Orbitron", "Sci-fi", "Orbitron:wght@400..900"),
  font("audiowide", "Audiowide", "Sci-fi", "Audiowide"),
];
// Headline and text fonts that sit well together, as one-click starting points.
export const FONT_PAIRS = [
  { id: "poster", name: "Poster", headline: "unbounded", text: "dmsans" },
  { id: "magazine", name: "Magazine", headline: "editorial", text: "inter" },
  { id: "studio", name: "Studio", headline: "bricolage", text: "geist" },
  { id: "terminal", name: "Terminal", headline: "spacemono", text: "plexmono" },
  { id: "arcade", name: "Arcade", headline: "pressstart", text: "pixel" },
  { id: "letter", name: "Letter", headline: "fraunces", text: "cormorant" },
  { id: "billboard", name: "Billboard", headline: "anton", text: "manrope" },
  { id: "notebook", name: "Notebook", headline: "caveat", text: "outfit" },
  { id: "chapel", name: "Chapel", headline: "gothic", text: "cormorant" },
  { id: "orbit", name: "Orbit", headline: "orbitron", text: "space" },
];
export const PROFILE_FONT_IDS = [...PROFILE_FONTS.map((font) => font.id), "custom"];
export const CUSTOM_FONT_MAX_BYTES = 250 * 1024;

const byId = new Map(PROFILE_FONTS.map((font) => [font.id, font]));
const loaded = new Set();

const hash = (value) => {
  let h = 5381;
  for (let i = 0; i < value.length; i += 1) h = ((h << 5) + h + value.charCodeAt(i)) >>> 0;
  return h.toString(36);
};
const cleanUrl = (url) => String(url || "").replace(/["'()\\\r\n<>]/g, "");
const customFamily = (url) => `upet-custom-${hash(url)}`;

// CSS font-family for a profile's choice, or "" for the original type.
export function profileFontFamily(fontId, customFontUrl = "") {
  if (fontId === "custom") return customFontUrl ? `'${customFamily(customFontUrl)}', ${sans}` : "";
  return byId.get(fontId)?.family || "";
}

const addSheet = (href, tag) => {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.profileFonts = tag;
  document.head.appendChild(link);
};

// Adds the stylesheet or @font-face for these fonts once per page load.
// Each family is its own request, so one failing never blocks the others.
export function loadProfileFonts(fontIds = [], customFontUrl = "") {
  if (typeof document === "undefined") return;
  fontIds.map((id) => byId.get(id)).filter((entry) => entry?.google && !loaded.has(entry.id)).forEach((entry) => {
    loaded.add(entry.id);
    addSheet(`https://fonts.googleapis.com/css2?family=${entry.google}&display=swap`, entry.id);
  });
  const url = cleanUrl(customFontUrl);
  if (fontIds.includes("custom") && url && !loaded.has(`custom:${url}`)) {
    loaded.add(`custom:${url}`);
    const style = document.createElement("style");
    style.dataset.profileFonts = "custom";
    style.textContent = `@font-face { font-family: '${customFamily(customFontUrl)}'; src: url("${url}"); font-display: swap; }`;
    document.head.appendChild(style);
  }
}

// For the font picker: every family, cut down to just the letters shown, so
// previewing the whole catalogue costs a few kilobytes instead of megabytes.
const specimens = new Set();
export function loadFontSpecimens(sample) {
  if (typeof document === "undefined") return;
  const text = encodeURIComponent([...new Set(`${sample}${String(sample).toUpperCase()}Aa`.replace(/\s/g, ""))].join("").slice(0, 80));
  PROFILE_FONTS.filter((entry) => entry.google && !loaded.has(entry.id) && !specimens.has(`${entry.id}:${text}`)).forEach((entry) => {
    specimens.add(`${entry.id}:${text}`);
    addSheet(`https://fonts.googleapis.com/css2?family=${entry.google.split(":")[0]}&text=${text}&display=swap`, `specimen ${entry.id}`);
  });
}

// Loads what a profile needs and returns its font-family ("" = original).
export function useProfileFont(fontId, customFontUrl = "") {
  useEffect(() => {
    if (fontId) loadProfileFonts([fontId], customFontUrl);
  }, [fontId, customFontUrl]);
  return profileFontFamily(fontId, customFontUrl);
}

export const NAME_WEIGHTS = { regular: 400, bold: 700, black: 900 };
export const NAME_SPACING = { tight: "-0.04em", wide: "0.08em", wider: "0.2em" };
// Inline style for a profile's name: weight, spacing and case, where chosen.
export function nameStyle(card = {}) {
  return {
    ...(NAME_WEIGHTS[card.nameWeight] ? { fontWeight: NAME_WEIGHTS[card.nameWeight] } : {}),
    ...(NAME_SPACING[card.nameSpacing] ? { letterSpacing: NAME_SPACING[card.nameSpacing] } : {}),
    ...(card.nameCase === "upper" ? { textTransform: "uppercase" } : card.nameCase === "lower" ? { textTransform: "lowercase" } : {}),
  };
}

// Reads an uploaded font into a data URL the profile can store.
export function readFontFile(file) {
  if (!file) return Promise.reject(new Error("Choose a font file first."));
  if (!/\.(woff2?|ttf|otf)$/i.test(file.name)) return Promise.reject(new Error("Use a .woff2, .woff, .ttf or .otf file."));
  if (file.size > CUSTOM_FONT_MAX_BYTES) return Promise.reject(new Error("That font is over 250 KB. A .woff2 version is usually much smaller."));
  const type = { woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", otf: "font/otf" }[file.name.split(".").pop().toLowerCase()];
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || "").replace(/^data:[^;]*;/, `data:${type};`));
    reader.onerror = () => reject(new Error("That file could not be read."));
    reader.readAsDataURL(file);
  });
}
