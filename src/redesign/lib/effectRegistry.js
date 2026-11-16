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
]);
export const effectLabel = (list, id) =>
  list.find((item) => item.id === id)?.name || id || "None";
export const bounded = (value, min, max, fallback) =>
  Number.isFinite(Number(value))
    ? Math.min(max, Math.max(min, Number(value)))
    : fallback;
export const effectChoice = (list, id, fallback = "none") =>
  list.some((item) => item.id === id) ? id : fallback;
