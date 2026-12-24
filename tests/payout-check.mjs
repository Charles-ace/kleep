import path from "node:path";
import {
  ARTIFACT_DIR,
  BASE_URL,
  attachLogs,
  ensureArtifactDir,
  launchBrowser,
} from "./_browser.mjs";

const tag = process.argv[3] ?? "payout";
ensureArtifactDir();

const browser = await launchBrowser();
const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
const page = await context.newPage();
const logs = attachLogs(page);

try {
  await page.goto(`${BASE_URL}/app#payout`, {
    waitUntil: "domcontentloaded",
    timeout: 90000,
  });
  await page.waitForSelector(".action-card-payout h3", { timeout: 90000 });
  await page.waitForSelector(".app-market-card .market-price", { timeout: 60000 });
  await page.locator(".action-card-payout").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: /Run payout check/i }).click();
  await page.waitForSelector(".action-card-payout .result-panel:not(.result-idle)", {
    timeout: 60000,
  });
  console.log(
    "PAYOUT_RESULT",
    (await page.locator(".action-card-payout .result-panel").innerText()).replace(/\s+/g, " "),
  );
  console.log("READINGS", await page.locator(".action-card-payout .reading").count());
  console.log(
    "CHEAT_COPY",
    (await page.locator(".action-card-cheat").innerText()).replace(/\s+/g, " ").slice(0, 220),
  );
  console.log("LOGS", logs.join(" || ") || "none");
  await page.screenshot({ path: path.join(ARTIFACT_DIR, `${tag}-result.png`) });
} catch (error) {
  console.log("FAILED", error?.message ?? error);
  console.log("LOGS", logs.join(" || ") || "none");
  process.exitCode = 1;
} finally {
  await browser.close();
}
