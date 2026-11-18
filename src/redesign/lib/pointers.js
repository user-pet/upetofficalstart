/*
 * Pointer shapes a profile can swap the mouse cursor for, drawn in the
 * profile's own colour. IDs are stable: they are stored in saved profiles.
 */
export const POINTERS = [
  { id: "default", name: "System", description: "Your visitor's normal pointer." },
  { id: "neon-arrow", name: "Arrow", description: "A dark arrow with a coloured edge." },
  { id: "obsidian", name: "Ink", description: "A crisp arrow with a white edge." },
  { id: "dot", name: "Dot", description: "A small solid dot." },
  { id: "cyber-ring", name: "Ring", description: "A hollow ring with a centre point." },
  { id: "crosshair", name: "Crosshair", description: "A precise reticle." },
  { id: "plus", name: "Plus", description: "A simple plus sign." },
  { id: "star", name: "Star", description: "A four-point star." },
  { id: "heart", name: "Heart", description: "A solid heart." },
  { id: "pixel-sword", name: "Pixel blade", description: "An 8-bit sword." },
  { id: "cat", name: "Cat", description: "A small cat face." },
  { id: "ghost", name: "Ghost", description: "A friendly ghost." },
];
export const POINTER_IDS = POINTERS.map((pointer) => pointer.id);

const svg = (size, body, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"${extra}>${body}</svg>`;

function pointerArt(id, hex) {
  switch (id) {
    case "neon-arrow": return { hotspot: "4 4", svg: svg(28, `<path d="M4 3L23 13.5L14 15.8L10.5 24.5L4 3Z" fill="#090b10" stroke="${hex}" stroke-width="2" stroke-linejoin="round"/>`) };
    case "obsidian": return { hotspot: "4 4", svg: svg(28, `<path d="M5 3L21 15L13.5 16.2L17 23.5L14 24.8L10.5 17.5L5 22V3Z" fill="#050507" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>`) };
    case "crosshair": return { hotspot: "14 14", svg: svg(28, `<circle cx="14" cy="14" r="7" fill="none" stroke="${hex}" stroke-width="1.75"/><path d="M14 2V8M14 20V26M2 14H8M20 14H26" stroke="${hex}" stroke-width="1.75" stroke-linecap="round"/><circle cx="14" cy="14" r="2" fill="#ffffff"/>`) };
    case "dot": return { hotspot: "12 12", svg: svg(24, `<circle cx="12" cy="12" r="6" fill="${hex}" stroke="#ffffff" stroke-width="1.5"/>`) };
    case "pixel-sword": return { hotspot: "4 4", svg: svg(28, `<rect x="4" y="4" width="4" height="4" fill="#ffffff"/><rect x="8" y="8" width="4" height="4" fill="${hex}"/><rect x="12" y="12" width="4" height="4" fill="${hex}"/><rect x="16" y="16" width="4" height="4" fill="#94a3b8"/><rect x="12" y="20" width="4" height="4" fill="#64748b"/><rect x="20" y="12" width="4" height="4" fill="#64748b"/><rect x="20" y="20" width="4" height="4" fill="#fbbf24"/>`, ' shape-rendering="crispEdges"') };
    case "cyber-ring": return { hotspot: "14 14", svg: svg(28, `<circle cx="14" cy="14" r="9" fill="rgba(9,11,16,0.45)" stroke="${hex}" stroke-width="2"/><circle cx="14" cy="14" r="2.2" fill="#ffffff"/>`) };
    case "star": return { hotspot: "14 14", svg: svg(28, `<path d="M14 2L16.8 11.2L26 14L16.8 16.8L14 26L11.2 16.8L2 14L11.2 11.2L14 2Z" fill="${hex}" stroke="#ffffff" stroke-width="1.2" stroke-linejoin="round"/>`) };
    case "cat": return { hotspot: "14 14", svg: svg(28, `<path d="M6 12L4 4L11 8H17L24 4L22 12C23.5 14 24 16.5 23 19C21.5 22.5 18 24 14 24C10 24 6.5 22.5 5 19C4 16.5 4.5 14 6 12Z" fill="#0b0c10" stroke="${hex}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="10.5" cy="15" r="1.5" fill="#ffffff"/><circle cx="17.5" cy="15" r="1.5" fill="#ffffff"/><path d="M12.5 18.2Q14 19.6 15.5 18.2" fill="none" stroke="${hex}" stroke-width="1.5" stroke-linecap="round"/>`) };
    case "ghost": return { hotspot: "14 14", svg: svg(28, `<path d="M14 4C8.5 4 5 8 5 13.5V24L8 21.5L11 24L14 21.5L17 24L20 21.5L23 24V13.5C23 8 19.5 4 14 4Z" fill="#0b0c10" stroke="${hex}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="11" cy="13" r="1.6" fill="#ffffff"/><circle cx="17" cy="13" r="1.6" fill="#ffffff"/>`) };
    case "heart": return { hotspot: "14 14", svg: svg(28, `<path d="M14 24.5L12.1 22.8C6.2 17.5 3 14.5 3 10.2C3 6.8 5.7 4.2 9 4.2C11 4.2 12.9 5.1 14 6.6C15.1 5.1 17 4.2 19 4.2C22.3 4.2 25 6.8 25 10.2C25 14.5 21.8 17.5 15.9 22.8L14 24.5Z" fill="${hex}" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round"/>`) };
    case "plus": return { hotspot: "14 14", svg: svg(28, `<path d="M14 4V24M4 14H24" stroke="${hex}" stroke-width="2.4" stroke-linecap="round"/><circle cx="14" cy="14" r="2" fill="#050507" stroke="#ffffff" stroke-width="1.2"/>`) };
    default: return null;
  }
}

const safeHex = (color) => (/^#[0-9a-f]{6}$/i.test(String(color || "")) ? color : "#ffffff");

// A data URL of the pointer, for previews in the editor.
export function pointerPreview(id, color) {
  const art = pointerArt(id, safeHex(color));
  return art ? `data:image/svg+xml;utf8,${encodeURIComponent(art.svg)}` : "";
}

// Sizes an uploaded cursor can be shown at, and where its click lands.
export const CURSOR_SIZES = [24, 32, 48, 64];
export const CURSOR_HOTSPOTS = ["center", "tip"];

// Browsers silently ignore cursor pictures over 128px or with a click point
// outside the picture, so an uploaded cursor is served as an exact-size PNG
// (see api/media-preview.js). The original follows as a fallback.
export function customCursorCss(src, { size = 32, hotspot = "center" } = {}) {
  const clean = String(src || "").replace(/["'()\\\r\n]/g, "");
  if (!clean) return "";
  const s = CURSOR_SIZES.includes(Number(size)) ? Number(size) : 32;
  const point = hotspot === "tip" ? "1 1" : `${s / 2} ${s / 2}`;
  const sized = /^https:\/\//i.test(clean) ? `url("/api/media-preview?url=${encodeURIComponent(clean)}&cursor=${s}") ${point}, ` : "";
  return `${sized}url("${clean}") ${hotspot === "tip" ? "0 0" : point}, auto`;
}

// The CSS `cursor` value for a profile: an uploaded image wins, then a shape.
export function pointerCss(id, color, customSrc = "", options = {}) {
  if (customSrc) return customCursorCss(customSrc, options);
  const art = pointerArt(id, safeHex(color));
  return art ? `url("data:image/svg+xml;utf8,${encodeURIComponent(art.svg)}") ${art.hotspot}, auto` : "";
}
