// One-click starting points that set a whole page at once. Each is a set of
// profile paths, so applying one is a single undo step.
export const STARTER_LOOKS = [
  {
    id: "gallery", name: "Gallery", note: "Quiet serif, solid card",
    swatch: ["#0c0c0c", "#f2efe9", "#e8e2d6"],
    set: { "card.layout": "minimal", "card.material": "solid", "card.frame": "none", "card.entrance": "fade", "card.nameFont": "editorial", "card.font": "inter", "card.accent": "#e8e2d6", "card.cardColor": "#121212", "card.textColor": "#f2efe9", "card.bgColor": "#0a0a0a", "card.radius": 14, "card.borderAlpha": 0.14, "card.alpha": 0.95, "effects.background": "none", "effects.overlay": "grain", "effects.cursor": "none", "linkStyle.look": "tile", "linkStyle.iconColor": "white" },
  },
  {
    id: "nightdrive", name: "Night drive", note: "Light rays, glass, glow wire",
    swatch: ["#070b16", "#e6f0ff", "#62b5ff"],
    set: { "card.layout": "grid", "card.material": "glass", "card.frame": "trace", "card.entrance": "flip", "card.nameFont": "unbounded", "card.font": "dmsans", "card.accent": "#62b5ff", "card.cardColor": "#0d1626", "card.textColor": "#e6f0ff", "card.bgColor": "#060a14", "card.radius": 22, "card.borderAlpha": 0.22, "card.alpha": 0.7, "effects.background": "spotlight", "effects.backgroundColor": "#62b5ff", "effects.color2": "#a78bfa", "effects.overlay": "none", "linkStyle.look": "tile", "linkStyle.iconColor": "brand" },
  },
  {
    id: "arcade", name: "Arcade", note: "Pixel type, neon, glitch",
    swatch: ["#08040f", "#f5edff", "#a855f7"],
    set: { "card.layout": "minimal", "card.material": "neon", "card.frame": "corners", "card.entrance": "snap", "card.nameFont": "pressstart", "card.font": "pixel", "card.nameSize": "sm", "card.accent": "#a855f7", "card.cardColor": "#160d29", "card.textColor": "#f5edff", "card.bgColor": "#08040f", "card.radius": 6, "card.borderAlpha": 0.5, "card.alpha": 0.85, "effects.background": "matrix", "effects.backgroundColor": "#a855f7", "effects.overlay": "scanlines", "effects.cursorPreset": "pixel-sword", "linkStyle.look": "classic", "linkStyle.iconColor": "accent" },
  },
  {
    id: "notebook", name: "Notebook", note: "Handwritten, soft and warm",
    swatch: ["#1a1410", "#fff4e6", "#fb923c"],
    set: { "card.layout": "crest", "card.material": "solid", "card.frame": "none", "card.entrance": "rise", "card.nameFont": "caveat", "card.font": "outfit", "card.nameSize": "xl", "card.accent": "#fb923c", "card.cardColor": "#241a14", "card.textColor": "#fff4e6", "card.bgColor": "#140f0b", "card.radius": 28, "card.borderAlpha": 0.18, "card.alpha": 0.92, "effects.background": "snow", "effects.backgroundColor": "#fed7aa", "effects.overlay": "dust", "effects.cursorPreset": "heart", "linkStyle.look": "tile", "linkStyle.iconColor": "brand" },
  },
  {
    id: "terminal", name: "Terminal", note: "Mono, green on black",
    swatch: ["#030806", "#d9ffe9", "#34d399"],
    set: { "card.layout": "compact", "card.material": "clear", "card.frame": "blueprint", "card.entrance": "blur", "card.nameFont": "spacemono", "card.font": "plexmono", "card.accent": "#34d399", "card.cardColor": "#07130e", "card.textColor": "#d9ffe9", "card.bgColor": "#030806", "card.radius": 4, "card.borderAlpha": 0.3, "card.alpha": 0.8, "effects.background": "topography", "effects.backgroundColor": "#34d399", "effects.overlay": "vhs", "effects.cursorPreset": "crosshair", "linkStyle.look": "classic", "linkStyle.iconColor": "accent" },
  },
  {
    id: "poster", name: "Poster", note: "Huge name, bold colour",
    swatch: ["#120707", "#fff1ec", "#ff7a6b"],
    set: { "card.layout": "banner", "card.material": "gradient", "card.frame": "signal", "card.entrance": "sweep", "card.nameFont": "anton", "card.font": "manrope", "card.nameSize": "xl", "card.nameCase": "upper", "card.accent": "#ff7a6b", "card.cardColor": "#1f0d0b", "card.textColor": "#fff1ec", "card.bgColor": "#0f0605", "card.radius": 18, "card.borderAlpha": 0.25, "card.alpha": 0.8, "effects.background": "rain", "effects.backgroundColor": "#ff7a6b", "effects.overlay": "shine", "linkStyle.look": "tile", "linkStyle.iconColor": "white" },
  },
];
