// Local isolated-preview checks only: no production account or backend access.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const origin =
  process.env.UPET_DASHBOARD_PREVIEW_URL || "http://127.0.0.1:5175";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(origin).hostname));
const browser = await chromium.launch({
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
    : {}),
});
const context = await browser.newContext({
  viewport: { width: 1512, height: 1050 },
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();
const errors = [],
  backend = [],
  remoteFonts = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (
    message.type() === "error" &&
    /THREE|WebGLProgram|shader error/i.test(message.text())
  )
    errors.push(message.text());
});
page.on("request", (request) => {
  if (
    /firestore.googleapis|identitytoolkit|securetoken|\/api\//.test(
      request.url(),
    )
  )
    backend.push(request.url());
  if (/fonts.googleapis|fonts.gstatic/.test(request.url()))
    remoteFonts.push(request.url());
});
try {
  await page.goto(`${origin}/dashboard/overview`);
  await page.getByTestId("overview-page").waitFor();

  await page.evaluate(() => document.fonts.ready);
  assert.match(
    await page.locator("h1").evaluate((e) => getComputedStyle(e).fontFamily),
    /Archivo/,
  );
  assert.match(
    await page
      .locator(".workspace")
      .evaluate((e) => getComputedStyle(e).fontFamily),
    /IBM Plex Sans/,
  );
  assert.equal(
    await page.evaluate(
      () =>
        document.fonts.check('500 16px "Archivo"') &&
        document.fonts.check('400 16px "IBM Plex Sans"'),
    ),
    true,
  );
  await page.getByTestId("overview-copy-link").click();
  await page
    .getByTestId("overview-copy-link")
    .getByText("Copied", { exact: true })
    .waitFor();
  assert.match(
    await page.getByTestId("overview-copy-link").innerText(),
    /Copied/,
  );
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    `${origin}/yourname`,
  );
  await page.getByRole("button", { name: "7d", exact: true }).click();
  assert.equal(
    await page
      .getByRole("button", { name: "7d", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await page.locator(".ov-chart-data summary").click();
  assert.equal(await page.locator(".ov-chart-table tbody tr").count(), 7);
  await page.locator(".ov-chart").focus();
  const before = await page.locator(".ov-chart-readout").innerText();
  await page.keyboard.press("ArrowLeft");
  assert.notEqual(await page.locator(".ov-chart-readout").innerText(), before);
  await page.getByRole("button", { name: "Edit your details" }).click();
  await page.getByTestId("overview-display-name").fill("Alex");
  await page.getByTestId("overview-bio").fill("A page for the things I make.");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  assert.match(
    await page.getByTestId("overview-page").innerText(),
    /A page for the things I make/,
  );
  await page.reload();
  await page.getByTestId("overview-page").waitFor();
  assert.match(
    await page.getByTestId("overview-owner-name").innerText(),
    /Alex/,
  );
  assert.match(
    await page.getByTestId("overview-bio-summary").innerText(),
    /A page for the things I make/,
  );
  await page.getByRole("button", { name: "View full checklist" }).click();
  assert.equal(
    await page.locator('[data-testid="overview-checklist"]>button').count(),
    8,
  );
  await page.getByRole("button", { name: "Show less", exact: true }).click();
  await page.screenshot({
    path: "/tmp/upet-overview-premium-desktop.png",
    fullPage: true,
  });
  await page.getByTestId("overview-studio-card").click();
  await page.getByTestId("editor-page").waitFor();
  assert.match(
    await page.locator("h1").evaluate((e) => getComputedStyle(e).fontFamily),
    /Archivo/,
  );
  await page.goto(`${origin}/dashboard/settings`);
  await page.getByTestId("settings-page").waitFor();
  assert.match(
    await page.locator("h1").evaluate((e) => getComputedStyle(e).fontFamily),
    /Archivo/,
  );
  await page.goto(`${origin}/dashboard/overview`);
  await page.getByTestId("overview-page").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  assert.equal(
    await page.locator("body").evaluate((e) => e.scrollWidth <= innerWidth + 1),
    true,
  );
  await page.getByRole("button", { name: "Edit your details" }).click();
  await page.getByTestId("overview-basics").waitFor();
  assert.equal(
    await page.locator("body").evaluate((e) => e.scrollWidth <= innerWidth + 1),
    true,
  );
  await page.keyboard.press("Escape");
  await page.screenshot({
    path: "/tmp/upet-overview-premium-mobile.png",
    fullPage: true,
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await page.locator("canvas").count(), 0);
  assert.equal(
    await page.evaluate(
      () => matchMedia("(prefers-reduced-motion:reduce)").matches,
    ),
    true,
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(backend, []);
  assert.deepEqual(remoteFonts, []);
  console.log(
    "PASS: Tailwind overview without a decorative renderer, local fonts across screens, clipboard, chart ranges and keyboard inspection, details save/reload, checklist, navigation, mobile dialog/overflow, reduced motion, zero backend or remote-font requests.",
  );
} finally {
  await browser.close();
}
