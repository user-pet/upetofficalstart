import test from "node:test";
import assert from "node:assert/strict";
import {
  BACKGROUNDS,
  OVERLAYS,
  CURSORS,
  MATERIALS,
  MOTIONS,
  ENTRANCES,
  bounded,
} from "../src/redesign/lib/effectRegistry.js";
import {
  defaultProfile,
  sanitizeRedesignProfile,
  documentFromRedesign,
  redesignFromDocument,
} from "../src/redesign/lib/profileModel.js";

test("new effect configuration survives the real publication round trip", () => {
  const profile = defaultProfile("effectdemo");
  Object.assign(profile.effects, {
    background: "topography",
    color2: "#aabbcc",
    speed: 1.6,
    handleText: "wave",
    bioText: "typewriter",
    cursor: "ripple",
    glow: 14,
    overlayAmount: 27,
    reducedMotion: true,
  });
  Object.assign(profile.card, {
    material: "foil",
    motion: "float",
    entrance: "rise",
  });
  const restored = redesignFromDocument(
    documentFromRedesign(profile, "owner", "effectdemo"),
    "effectdemo",
  );
  for (const key of [
    "background",
    "color2",
    "speed",
    "handleText",
    "bioText",
    "cursor",
    "glow",
    "overlayAmount",
    "reducedMotion",
  ])
    assert.equal(restored.effects[key], profile.effects[key], key);
  for (const key of ["material", "motion", "entrance"])
    assert.equal(restored.card[key], profile.card[key], key);
});
test("unsafe effect settings are bounded and unknown render modes fall back", () => {
  const p = sanitizeRedesignProfile(
    {
      effects: {
        speed: 999,
        glow: -100,
        overlayAmount: 900,
        color2: "url(unsafe)",
        cursor: "bad",
      },
      card: { material: "bad", motion: "bad", entrance: "bad" },
    },
    "effectdemo",
  );
  assert.equal(p.effects.speed, 2);
  assert.equal(p.effects.glow, 0);
  assert.equal(p.effects.overlayAmount, 100);
  assert.equal(p.effects.color2, "#8875ff");
  assert.equal(p.effects.cursor, "none");
  assert.equal(p.card.material, "glass");
  assert.equal(p.card.motion, "none");
  assert.equal(p.card.entrance, "none");
  assert.equal(bounded(NaN, 0, 1, 0.5), 0.5);
});
test("existing profiles keep their effects and legacy tilt preference", () => {
  const p = sanitizeRedesignProfile(
    {
      effects: { background: "snow", text: "glitch", overlay: "vhs" },
      card: { tilt: true },
    },
    "effectdemo",
  );
  assert.equal(p.effects.background, "snow");
  assert.equal(p.effects.text, "glitch");
  assert.equal(p.effects.overlay, "vhs");
  assert.equal(p.card.motion, "tilt");
  assert.equal(p.effects.speed, 1);
});
test("each effect category has unique persistent IDs", () => {
  for (const list of [
    BACKGROUNDS,
    OVERLAYS,
    CURSORS,
    MATERIALS,
    MOTIONS,
    ENTRANCES,
  ])
    assert.equal(new Set(list.map((i) => i.id)).size, list.length);
});

test("every layout, avatar framing and natural scrolling survive publication", () => {
  for (const layout of ["duo", "pane", "portrait", "float", "inline"]) {
    const profile = defaultProfile("effectdemo");
    Object.assign(profile.card, {
      layout,
      avatarShape: "soft",
      avatarRing: 4,
      avatarSize: 128,
      scrollMode: "scroll",
    });
    const result = redesignFromDocument(
      documentFromRedesign(profile, "owner", "effectdemo"),
      "effectdemo",
    );
    for (const key of [
      "layout",
      "avatarShape",
      "avatarRing",
      "avatarSize",
      "scrollMode",
    ])
      assert.equal(result.card[key], profile.card[key], key);
  }
});

test("per-background controls are bounded and survive publication", async () => {
  const { sanitizeBackgroundSettings } = await import('../src/redesign/lib/backgroundSettings.js');
  const settings = sanitizeBackgroundSettings({ snow: { density: 99, variant: 'bad', accumulate: true }, rain: { streakCount: -4 }, matrix: { fontSize: 24 } });
  assert.equal(settings.snow.density, 1);
  assert.equal(settings.snow.variant, 'snowflake');
  assert.equal(settings.rain.streakCount, 1);
  const profile = defaultProfile('effectdemo');
  profile.effects.backgroundSettings = settings;
  const result = redesignFromDocument(documentFromRedesign(profile, 'owner', 'effectdemo'), 'effectdemo');
  assert.equal(result.effects.backgroundSettings.matrix.fontSize, 24);
  assert.equal(result.effects.backgroundSettings.snow.accumulate, true);
});
