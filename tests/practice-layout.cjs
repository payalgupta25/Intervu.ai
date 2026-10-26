// Run with a local Vite server and Playwright installed (or PLAYWRIGHT_PATH set).
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const output = path.join(process.env.TEMP || process.cwd(), "intervu-practice-qa");
fs.mkdirSync(output, { recursive: true });
const base = process.env.PRACTICE_TEST_URL || "http://localhost:5173/tests/practice-preview.html";

async function assertFits(page, selector) {
  const result = await page.locator(selector).evaluate((element) => {
    const box = element.getBoundingClientRect();
    return { width: box.width, height: box.height, right: box.right, bottom: box.bottom, scrollHeight: element.scrollHeight, scrollWidth: element.scrollWidth, clientHeight: element.clientHeight, clientWidth: element.clientWidth, viewportWidth: innerWidth, viewportHeight: innerHeight };
  });
  assert.ok(result.width > 0 && result.height > 0, `${selector} must remain visible`);
  assert.ok(result.right <= result.viewportWidth + 1 && result.bottom <= result.viewportHeight + 1, `${selector} outside viewport: ${JSON.stringify(result)}`);
  assert.ok(result.scrollWidth <= result.clientWidth + 1, `${selector} horizontal overflow`);
  assert.ok(result.scrollHeight <= result.clientHeight + 2, `${selector} vertical overflow: ${JSON.stringify(result)}`);
}

(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 568], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await page.goto(base, { waitUntil: "networkidle" });
      await page.locator(".practice-text:not(.practice-probe)").waitFor();
      await assertFits(page, ".practice-shell");
      await assertFits(page, ".practice-text-area");
      assert.equal(await page.locator(".practice-reveal").count(), 1);
      await page.getByRole("button", { name: "Reveal answer", exact: true }).click();
      await page.getByRole("button", { name: "Next text page", exact: true }).waitFor();
      const chunks = [];
      do {
        await assertFits(page, ".practice-text-area");
        await assertFits(page, ".practice-footer");
        chunks.push(await page.locator(".practice-text:not(.practice-probe)").textContent());
        const nextPage = page.getByRole("button", { name: "Next text page", exact: true });
        if (await nextPage.isDisabled()) break;
        await nextPage.click();
      } while (chunks.length < 150);
      const expected = "Start by separating the API layer from business logic. Validate inputs, write focused tests, and monitor latency before adding a cache. Explain the trade-offs and use concrete measurements to check the result.\n\n".repeat(30);
      assert.equal(chunks.join(""), expected, "All answer text must remain accessible without scrolling");
      await page.screenshot({ path: path.join(output, `answer-${width}x${height}.png`) });
      await page.getByRole("button", { name: "Next question", exact: true }).click();
      assert.equal(await page.getByRole("button", { name: "Reveal answer", exact: true }).count(), 1);
      assert.match(await page.locator(".practice-text:not(.practice-probe)").textContent(), /most difficult technical decision/);
      await page.goto(`${base}?graph`, { waitUntil: "networkidle" });
      assert.equal(await page.locator(".generation-step").count(), 5);
      await assertFits(page, ".generation-panel");
      await page.screenshot({ path: path.join(output, `graph-${width}x${height}.png`) });
      console.log(`PASS ${width}x${height}: content, one reveal control, navigation, all answer pages, loading graph`);
    }
    assert.deepEqual(errors, []);
    console.log(`Screenshots: ${output}`);
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
