// Exercises the isolated preview; never sign in to or write real account data.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { BACKGROUNDS } from "../src/redesign/lib/effectRegistry.js";
const origin =
  process.env.UPET_DASHBOARD_PREVIEW_URL || "http://127.0.0.1:5175";
assert.ok(
  ["127.0.0.1", "localhost"].includes(new URL(origin).hostname),
  "Run this interaction suite against the local isolated preview only.",
);
const browser = await chromium.launch({
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
    : {}),
});
const context = await browser.newContext({
  viewport: { width: 1512, height: 1050 },
});
const page = await context.newPage();
const errors = [];
const backend = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("request", (r) => {
  if (/firestore.googleapis|identitytoolkit|securetoken|\/api\//.test(r.url()))
    backend.push(r.url());
});
try {
  await page.goto(`${origin}/dashboard/overview`);
  await page.getByTestId("overview-page").waitFor();
  assert.match(await page.locator("body").innerText(), /Design preview/);
  await page.goto(`${origin}/dashboard/editor?tab=effects`);
  await page.getByTestId("effects-sections").waitFor();
  for (const { id } of BACKGROUNDS) {
    await page.getByTestId(`effect-background-${id}`).click();
    assert.equal(
      await page
        .getByTestId(`effect-background-${id}`)
        .getAttribute("aria-pressed"),
      "true",
    );
    if (id !== "none")
      await page.locator(`[data-effect-background="${id}"]`).first().waitFor();
    assert.ok(
      (await page.locator("canvas").count()) <= 2,
      "Keep shaders bounded to the selected thumbnail and one scene.",
    );
  }
  await page.getByTestId("effect-background-spotlight").click();
  await page.locator('[data-effect-background="spotlight"] canvas').first().waitFor();
  await page.getByTestId("effects-section-text").click();
  await page.getByRole("button", { name: "Handle", exact: true }).click();
  await page.getByTestId("effect-text-wave").click();
  assert.equal(
    await page
      .locator('[data-testid="editor-preview-frame"] .fx-wave')
      .getAttribute("aria-label"),
    "@yourname",
  );
  await page.getByTestId("effects-section-cursor").click();
  await page.getByTestId("effect-cursor-ripple").click();
  await page.locator('[data-effect-cursor="ripple"]').waitFor();
  await page.getByTestId("effects-section-card").click();
  await page.getByTestId("effect-material-foil").click();
  await page.getByTestId("effect-motion-tilt").click();
  await page.getByTestId("effect-entrance-rise").click();
  const card = page.locator(
    '[data-testid="editor-preview-frame"] [data-testid="profile-card"]',
  );
  await card.scrollIntoViewIfNeeded();
  const r = await card.boundingBox();
  await page.mouse.move(r.x + r.width * 0.75, r.y + r.height * 0.3);
  await page.waitForTimeout(150);
  assert.match(await card.getAttribute("style"), /rotate[XY]/);
  assert.equal(await card.getAttribute("data-material"), "foil");
  await page.getByTestId("reduce-motion").click();
  assert.equal(
    await page
      .locator("[data-profile-scene]")
      .getAttribute("data-reduce-motion"),
    "true",
  );
  assert.equal(await card.getAttribute("data-motion"), "none");
  assert.equal(await page.locator("[data-effect-cursor]").count(), 0);
  await page.reload();
  await page.getByTestId("effects-sections").waitFor();
  assert.equal(
    await page
      .locator("[data-profile-scene]")
      .getAttribute("data-reduce-motion"),
    "true",
  );
  await page.keyboard.press("Control+k");
  await page
    .getByRole("textbox", { name: "Search workspace" })
    .fill("backgrounds");
  await page.keyboard.press("Enter");
  await page.getByTestId("effect-background-spotlight").waitFor();
  for (const tab of [
    "media",
    "entry",
    "card",
    "links",
    "audio",
    "lyrics",
    "effects",
  ]) {
    await page.getByTestId(`editor-tab-${tab}`).click();
    await page.waitForTimeout(200);
    assert.equal(
      await page
        .locator("body")
        .evaluate((e) => e.scrollWidth <= innerWidth + 1),
      true,
      `${tab} overflows desktop`,
    );
  }
  await page.getByTestId("editor-tab-card").click();
  for (const layout of [
    "minimal",
    "banner",
    "compact",
    "slideshow",
    "split",
    "poster",
    "bento",
  ]) {
    await page.getByTestId(`layout-${layout}`).click();
    await page.waitForTimeout(100);
    if (["split", "poster", "bento"].includes(layout))
      await page.locator(`[data-profile-layout="${layout}"]`).waitFor();
  }
  await page.getByTestId("avatar-shape-soft").click();
  await page.getByTestId("layout-split").click();
  await page.reload();
  await page.getByTestId("card-layouts").waitFor();
  await page.locator('[data-profile-layout="split"]').waitFor();
  await page.goto(`${origin}/yourname`);
  await page.locator('[data-profile-layout="split"]').waitFor();
  assert.equal(
    await page.locator("body").evaluate((e) => e.scrollWidth <= innerWidth + 1),
    true,
  );
  await page.goto(`${origin}/dashboard/editor?tab=effects`);
  await page.getByTestId("effects-sections").waitFor();
  await page.screenshot({
    path: "/tmp/upet-workspace-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const tab of [
    "media",
    "entry",
    "card",
    "links",
    "audio",
    "lyrics",
    "effects",
  ]) {
    await page.getByTestId(`editor-tab-${tab}`).click();
    await page.waitForTimeout(200);
    assert.equal(
      await page
        .locator("body")
        .evaluate((e) => e.scrollWidth <= innerWidth + 1),
      true,
      `${tab} overflows mobile`,
    );
  }
  await page
    .getByRole("button", { name: "Open live preview", exact: true })
    .click();
  await page.getByTestId("expanded-editor-preview").waitFor();
  await page.getByRole("button", { name: "Mobile", exact: true }).click();
  await page.screenshot({ path: "/tmp/upet-workspace-mobile-preview.png" });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Open dashboard menu" }).click();
  await page.getByTestId("sidebar-overview").click();
  await page.getByTestId("overview-page").waitFor();
  assert.equal(
    await page.locator("body").evaluate((e) => e.scrollWidth <= innerWidth + 1),
    true,
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(
    backend,
    [],
    "The design preview must not call live backend APIs.",
  );
  console.log(
    "PASS: all backgrounds; text targets; cursor; material, tilt and entrance; reduced motion; persistence; search; seven editor tabs on desktop/mobile; expanded preview; mobile navigation; zero backend requests.",
  );
} finally {
  await browser.close();
}
