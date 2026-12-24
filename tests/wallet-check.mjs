import path from "node:path";
import {
  ARTIFACT_DIR,
  BASE_URL,
  attachLogs,
  ensureArtifactDir,
  launchBrowser,
} from "./_browser.mjs";

const tag = process.argv[3] ?? "wallet";
ensureArtifactDir();

const browser = await launchBrowser();
const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
const page = await context.newPage();
const logs = attachLogs(page);

try {
  await page.goto(`${BASE_URL}/app`, {
    waitUntil: "domcontentloaded",
    timeout: 90000,
  });
  await page.waitForSelector(".action-card-cheat", { timeout: 90000 });
  await page.waitForSelector(".app-market-card .market-price", { timeout: 60000 });
  const cheatCopy = (await page.locator(".action-card-cheat").innerText()).replace(/\s+/g, " ");
  console.log("CHEAT_COPY", cheatCopy.slice(0, 260));

  await page.locator("#wallet").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: /Create demo wallet/i }).click();
  await page.waitForSelector(".wallet-active", { timeout: 120000 });
  await page.waitForFunction(
    () => {
      const button = document.querySelector(".wallet-actions .btn-primary");
      return Boolean(button) && !button.disabled && /Buy 1,000 KUSD/i.test(button.innerText);
    },
    null,
    { timeout: 150000 },
  );
  console.log(
    "WALLET_BALANCE",
    (await page.locator(".wallet-balance-num").innerText()).replace(/\s+/g, " "),
  );
  await page.locator(".wallet-actions .btn-primary").click();
  await page.waitForSelector(".wallet-section .tx-banner", { timeout: 150000 });
  await page.waitForTimeout(4000);
  console.log(
    "BUY_TX",
    (await page.locator(".wallet-section .tx-banner").innerText()).replace(/\s+/g, " "),
  );
  console.log(
    "BALANCE_AFTER",
    (await page.locator(".wallet-balance-num").innerText()).replace(/\s+/g, " "),
  );
  console.log(
    "POLICIES",
    (await page.locator(".your-policies li").allInnerTexts())
      .map((text) => text.replace(/\s+/g, " "))
      .join(" || "),
  );
  console.log(
    "INLINE_ERRORS",
    (await page.locator(".inline-error").allInnerTexts()).join(" || ") || "none",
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
