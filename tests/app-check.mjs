import path from "node:path";
import {
  ARTIFACT_DIR,
  BASE_URL,
  attachLogs,
  ensureArtifactDir,
  launchBrowser,
} from "./_browser.mjs";

const tag = process.argv[3] ?? "app";
ensureArtifactDir();

const browser = await launchBrowser();
try {
  for (const [width, height, suffix] of [
    [1440, 900, "desktop"],
    [390, 844, "mobile"],
  ]) {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    const logs = attachLogs(page);
    try {
      await page.goto(`${BASE_URL}/app`, {
        waitUntil: "domcontentloaded",
        timeout: 90000,
      });
      await page.waitForSelector(".app-market-card .market-price", {
        timeout: 90000,
      });
      await page.waitForTimeout(800);
      await page.screenshot({
        path: path.join(ARTIFACT_DIR, `${tag}-top-${suffix}.png`),
      });
      const metrics = await page.evaluate(() => {
        const card = document.querySelector(".app-market-card");
        const style = card ? getComputedStyle(card) : null;
        const rect = card?.getBoundingClientRect();
        return {
          cards: document.querySelectorAll(".app-market-card").length,
          cardW: rect ? Math.round(rect.width) : null,
          cardBorder: style?.borderTopWidth ?? null,
          scrollW: document.documentElement.scrollWidth,
          clientW: document.documentElement.clientWidth,
          scrollH: document.documentElement.scrollHeight,
          payBtn: Boolean(document.querySelector(".action-card-payout button")),
          cheatCard: Boolean(document.querySelector(".action-card-cheat")),
          wallet: Boolean(document.querySelector("#wallet")),
        };
      });
      console.log(suffix, JSON.stringify(metrics), "LOGS", logs.join(" | ") || "none");
    } catch (error) {
      console.log("FAILED", suffix, error?.message ?? error, "LOGS", logs.join(" | ") || "none");
      process.exitCode = 1;
    }
    await context.close();
  }
} finally {
  await browser.close();
}
