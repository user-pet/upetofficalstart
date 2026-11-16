import { useEffect } from "react";

/*
 * Fonts a profile can use. "" keeps the original profile type, so pages that
 * never chose a font look exactly as before. Each font loads only on the
 * pages that use it; nothing here is loaded site-wide.
 */
const sans = "system-ui, -apple-system, 'Segoe UI', sans-serif";
export const PROFILE_FONTS = [
  { id: "", name: "Original", kind: "Sans", family: "" },
  { id: "geist", name: "Geist", kind: "Sans", family: `'Geist', ${sans}`, google: "Geist:wght@400..800" },
  { id: "manrope", name: "Manrope", kind: "Sans", family: `'Manrope', ${sans}`, google: "Manrope:wght@400..800" },
  { id: "urbanist", name: "Urbanist", kind: "Sans", family: `'Urbanist', ${sans}`, google: "Urbanist:wght@400..800" },
  { id: "space", name: "Space Grotesk", kind: "Sans", family: `'Space Grotesk', ${sans}`, google: "Space+Grotesk:wght@400..700" },
  { id: "syne", name: "Syne", kind: "Display", family: `'Syne', ${sans}`, google: "Syne:wght@400..800" },
  { id: "outfit", name: "Outfit", kind: "Rounded", family: `'Outfit', ${sans}`, google: "Outfit:wght@400..800" },
  { id: "jakarta", name: "Plus Jakarta", kind: "Sans", family: `'Plus Jakarta Sans', ${sans}`, google: "Plus+Jakarta+Sans:wght@400..800" },
  { id: "sora", name: "Sora", kind: "Sans", family: `'Sora', ${sans}`, google: "Sora:wght@400..800" },
  { id: "editorial", name: "Playfair", kind: "Serif", family: "'Playfair Display', Georgia, serif", google: "Playfair+Display:ital,wght@0,400..800;1,400..800" },
  { id: "instrument", name: "Instrument Serif", kind: "Serif", family: "'Instrument Serif', Georgia, serif", google: "Instrument+Serif:ital@0;1" },
  { id: "mono", name: "Geist Mono", kind: "Mono", family: "'Geist Mono', ui-monospace, monospace", google: "Geist+Mono:wght@400..700" },
  { id: "jetbrains", name: "JetBrains Mono", kind: "Mono", family: "'JetBrains Mono', ui-monospace, monospace", google: "JetBrains+Mono:wght@400..700" },
  { id: "orbitron", name: "Orbitron", kind: "Sci-fi", family: `'Orbitron', ${sans}`, google: "Orbitron:wght@400..800" },
  { id: "pixel", name: "Pixelify", kind: "Pixel", family: "'Pixelify Sans', ui-monospace, monospace", google: "Pixelify+Sans:wght@400..700" },
  { id: "gothic", name: "Blackletter", kind: "Gothic", family: "'UnifrakturMaguntia', Georgia, serif", google: "UnifrakturMaguntia" },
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

// Adds the stylesheet or @font-face for these fonts once per page load.
export function loadProfileFonts(fontIds = [], customFontUrl = "") {
  if (typeof document === "undefined") return;
  const wanted = fontIds.map((id) => byId.get(id)).filter((font) => font?.google && !loaded.has(font.id));
  if (wanted.length) {
    wanted.forEach((font) => loaded.add(font.id));
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${wanted.map((font) => `family=${font.google}`).join("&")}&display=swap`;
    link.dataset.profileFonts = wanted.map((font) => font.id).join(" ");
    document.head.appendChild(link);
  }
  const url = cleanUrl(customFontUrl);
  if (fontIds.includes("custom") && url && !loaded.has(`custom:${url}`)) {
    loaded.add(`custom:${url}`);
    const style = document.createElement("style");
    style.dataset.profileFonts = "custom";
    style.textContent = `@font-face { font-family: '${customFamily(customFontUrl)}'; src: url("${url}"); font-display: swap; }`;
    document.head.appendChild(style);
  }
}

// Loads what a profile needs and returns its font-family ("" = original).
export function useProfileFont(fontId, customFontUrl = "") {
  useEffect(() => {
    if (fontId) loadProfileFonts([fontId], customFontUrl);
  }, [fontId, customFontUrl]);
  return profileFontFamily(fontId, customFontUrl);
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
