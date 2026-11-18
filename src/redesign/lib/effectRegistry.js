// One catalogue for the editor and renderer. IDs remain compatible with saved profiles.
const entries = (rows) =>
  rows.map(([id, name, description, colors]) => ({
    id,
    name,
    description,
    colors: colors || ["#74c9ff", "#9675ff"],
  }));
export const BACKGROUNDS = entries([
  ["none", "Still", "Let your background speak."],
  ["spotlight", "Light Rays", "Soft shafts of light that follow your cursor."],
  ["stars", "Galaxy", "A twinkling galaxy with cursor repulsion and click-to-warp."],
  ["rain", "Lightfall", "Falling light trails with a cursor lens and hold-to-warp."],
  ["snow", "Pixel Snow", "Glowing pixel snowflakes stirred by your cursor."],
  ["topography", "Dither", "Pixel-dithered waves with cursor trails and click ripples.", ["#77d9bb", "#39818f"]],
  ["matrix", "Letter Glitch", "Scrambling letters with cursor trails and click-to-tear glitches.", ["#81e6b4", "#3b8e72"]],
]);
export const OVERLAYS = entries([
  ["none", "None", "A clean finish."],
  ["grain", "Film grain", "Fine analogue texture."],
  ["vhs", "VHS", "Subtle scanlines and chromatic edges."],
  ["rain", "Rain glass", "Light streaks on the surface."],
  ["shine", "Light sweep", "A soft reflection across your card."],
  ["scanlines", "Scanlines", "A restrained retro display."],
  ["vignette", "Vignette", "Softly shaded edges."],
  ["dust", "Stardust", "A delicate dotted finish."],
]);
export const CURSORS = entries([
  ["none", "System", "Keep your visitor’s normal pointer."],
  ["dot", "Halo", "A soft ring follows the pointer."],
  ["trail", "Comet", "A fading ribbon of light."],
  ["sparkle", "Stardust", "A small constellation follows you."],
  ["ripple", "Ripple", "Ripples bloom wherever you click."],
]);
export const MATERIALS = entries([
  ["glass", "Frost", "Your colour in softly frosted glass."],
  ["solid", "Obsidian", "A quiet, solid surface."],
  ["clear", "Invisible", "Content floats over your background."],
  ["neon", "Neon", "A luminous frame around your card."],
  ["gradient", "Duotone", "Two colours, one smooth surface."],
  ["foil", "Iridescent", "A soft foil reflection follows you."],
]);
export const MOTIONS = entries([
  ["none", "Still", "Keep the card grounded."],
  ["tilt", "Perspective", "A subtle tilt follows your pointer."],
  ["float", "Float", "A gentle, continuous drift."],
  ["breathe", "Breathe", "A slow, almost imperceptible pulse."],
]);
export const ENTRANCES = entries([
  ["none", "None", "Appear immediately."],
  ["fade", "Dissolve", "A clean fade into view."],
  ["rise", "Rise", "Float gently into place."],
  ["zoom", "Focus", "Settle into your final size."],
  ["blur", "Unveil", "Resolve from a soft blur."],
  ["flip", "Deal", "Flips in like a card dealt onto the table."],
  ["sweep", "Sweep", "Slides in from the side with a light sweep."],
  ["snap", "Snap", "A quick, crisp pop into place."],
  ["ripple", "Ripple", "Arrives with a pulse ring."],
]);
// A moving edge around the card. Drawn in the profile's own two colours.
export const FRAMES = entries([
  ["none", "None", "Just your card."],
  ["trace", "Glow wire", "One light circles the edge."],
  ["circuit", "Circuit", "Two lights chase each other round."],
  ["corners", "Corners", "Brackets hold each corner."],
  ["blueprint", "Blueprint", "Drafting lines and a slow scan."],
  ["signal", "Signal", "A doubled, offset outline."],
]);
// The layouts, all drawn by components/ProfileStage.jsx. Each one is a
// different shape, so no two look alike.
export const LAYOUTS = entries([
  ["duo", "Duo", "Your card beside a grid of music, Discord, tiles and links."],
  ["pane", "Pane", "One wide card with everything centred."],
  ["portrait", "Portrait", "A tall photo card: your picture fills the top."],
  ["float", "Float", "No card: you float over your background."],
  ["inline", "Inline", "No card: your picture beside your name."],
]);
export const STAGE_LAYOUTS = LAYOUTS.map((layout) => layout.id);
// Layouts that were retired, and where their pages moved. Saved pages keep
// their colours, pictures, fonts, links and music; only the shape changes.
export const LAYOUT_MIGRATION = {
  minimal: "pane", banner: "pane", crest: "pane", focus: "pane",
  poster: "portrait", portrait: "portrait",
  grid: "duo", split: "duo", stereo: "duo", bento: "duo", compact: "duo", stack: "duo",
  slideshow: "float", canvas: "float", whisper: "float",
};
export const stageLayout = (id) => (STAGE_LAYOUTS.includes(id) ? id : LAYOUT_MIGRATION[id] || "duo");
// Tiles fill the grid beside your card in the Duo layout.
export const TILE_TYPES = entries([
  ["link", "Link", "One of your links as a card."],
  ["music", "Music", "Your track with play controls."],
  ["discord", "Discord", "Your Discord account."],
  ["tiktok", "TikTok", "Your TikTok, and a video if you like."],
  ["video", "Video", "A YouTube or Vimeo video."],
  ["clock", "Clock", "The time where you are."],
  ["weather", "Weather", "The weather where you are, live."],
  ["status", "Status", "What you're up to, with a coloured dot."],
  ["note", "Note", "A quote or a few lines of text."],
  ["stat", "Big number", "One number worth showing off."],
  ["progress", "Progress", "How far along something is."],
  ["countdown", "Countdown", "Days until something."],
  ["image", "Picture", "A picture with a caption."],
]);
// The sizes each kind of tile can take in Duo's two-column grid:
// small 1×1, wide 2×1, tall 1×2, large 2×2. The first is the default.
export const TILE_SIZES = {
  link: ["small", "wide", "tall", "large"],
  music: ["wide"],
  discord: ["wide"],
  tiktok: ["wide", "large"],
  video: ["wide", "large"],
  clock: ["small", "wide", "tall"],
  weather: ["small", "wide", "tall"],
  status: ["wide", "small"],
  note: ["small", "wide", "tall", "large"],
  stat: ["small", "wide"],
  progress: ["wide", "small"],
  countdown: ["small", "wide"],
  image: ["small", "wide", "tall", "large"],
};
// A size that kind of tile can take: the one asked for, or the closest.
export const tileSize = (type, size) => {
  const allowed = TILE_SIZES[type] || ["small"];
  if (allowed.includes(size)) return size;
  if ((size === "large" || size === "tall") && allowed.includes("wide")) return "wide";
  return allowed[0];
};
export const PAGE_TYPES = entries([
  ["specs", "List", "Labelled rows: a setup, favourites, details."],
  ["gallery", "Gallery", "Pictures to flick through."],
  ["text", "Text", "A longer piece of writing."],
  ["games", "Games & setup", "The games you play, with their covers, and your gear."],
  ["dates", "Dates", "Shows, streams and releases: what's coming up."],
  ["projects", "Projects", "Things you've made, with links."],
]);

// How extra pages look until someone changes it: as pages first looked.
// nav: "scroll" stacks pages under the profile; "single" shows one at a time.
// dots: where the page dots sit ("auto" keeps them clear of side lyrics).
export const PAGE_STYLE_DEFAULTS = Object.freeze({ style: "classic", panel: "auto", hideHeadings: false, headingColor: "", headingShadow: false, counter: true, bigNumbers: true, headingSize: 100, headingEffect: "none", headingGlow: 0, glowColor: "", nav: "scroll", dots: "auto" });

// How the items on a page are laid out. Classic is how pages first looked.
export const PAGE_STYLES = entries([
  ["classic", "Classic", "Each page in its own box, the way pages first looked."],
  ["magazine", "Magazine", "A big title over a list numbered in large type."],
  ["spine", "Spine", "Items hang off a line down the page, in your accent colour."],
  ["wall", "Wall", "Pictures edge to edge, with the name on each."],
  ["collage", "Collage", "Cards pinned loosely at slight angles, the first one bigger."],
  ["deck", "Deck", "One item in the spotlight, the rest in a strip to switch between."],
  ["numbers", "Numbers", "A giant number beside the item in focus."],
]);

// Calmer text effects for page titles (ids from the name effects).
export const HEADING_EFFECTS = entries([
  ["none", "None"],
  ["blurin", "Unblur"],
  ["typewriter", "Typewriter"],
  ["scramble", "Decode"],
  ["gradient", "Gradient"],
  ["wave", "Wave"],
  ["glitch", "Glitch"],
  ["pulse", "Pulse"],
]);

// Where someone plays, shown as small labels on a Games & setup page.
export const GAME_PLATFORMS = entries([
  ["pc", "PC"],
  ["playstation", "PlayStation"],
  ["xbox", "Xbox"],
  ["switch", "Switch"],
  ["steamdeck", "Steam Deck"],
  ["mobile", "Mobile"],
  ["vr", "VR"],
  ["mac", "Mac"],
]);
export const effectLabel = (list, id) =>
  list.find((item) => item.id === id)?.name || id || "None";
export const bounded = (value, min, max, fallback) =>
  Number.isFinite(Number(value))
    ? Math.min(max, Math.max(min, Number(value)))
    : fallback;
export const effectChoice = (list, id, fallback = "none") =>
  list.some((item) => item.id === id) ? id : fallback;
