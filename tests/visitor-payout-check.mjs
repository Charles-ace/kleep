import path from "node:path";
import {
  ARTIFACT_DIR,
  BASE_URL,
  attachLogs,
  ensureArtifactDir,
  launchBrowser,
} from "./_browser.mjs";

// Real per-visitor payout: a fresh browser gets a ripe demo policy's
// throwaway owner key, signs and sends the claim, and sees that account's
// KUSD balance rise on-chain. This consumes one ripe demo policy on testnet.
const tag = process.argv[3] ?? "visitor";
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
  await page.waitForFunction(
    () => {
      const buttons = [...document.querySelectorAll(".action-card-payout button")];
      const tryButton = buttons.find((button) => /^Try the payout$/i.test(button.innerText.trim()));
      return Boolean(tryButton) && !tryButton.disabled;
    },
    null,
    { timeout: 90000 },
  );

  const beforeText = (await page.locator(".action-card-payout").innerText()).replace(/\s+/g, " ");
  const policyMatch = beforeText.match(/Policy\s*#(\d+)/i);
  console.log("POLICY_BEFORE", policyMatch ? policyMatch[1] : "unknown");
  console.log("CARD_BEFORE", beforeText.slice(0, 420));

  await page.getByRole("button", { name: /^Try the payout$/i }).click();
  await page.waitForSelector(".visitor-claim-pass", { timeout: 150000 });

  const pass = (await page.locator(".visitor-claim-pass").innerText()).replace(/\s+/g, " ");
  console.log("CLAIM_RESULT", pass);
  console.log(
    "TX_HREF",
    await page.locator(".visitor-claim-pass a.tx-link").getAttribute("href"),
  );
  const afterText = (await page.locator(".action-card-payout").innerText()).replace(/\s+/g, " ");
  console.log("CARD_AFTER", afterText.slice(0, 500));
  console.log("LOGS", logs.join(" || ") || "none");
  await page.screenshot({ path: path.join(ARTIFACT_DIR, `${tag}-result.png`) });

  // Reload in the same browser and confirm the claim record persists.
  await page.reload({ waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForSelector(".visitor-claim-pass", { timeout: 90000 });
  console.log(
    "PERSISTED",
    (await page.locator(".visitor-claim-pass").innerText()).replace(/\s+/g, " ").slice(0, 260),
  );
} catch (error) {
  console.log("FAILED", error?.message ?? error);
  console.log("LOGS", logs.join(" || ") || "none");
  process.exitCode = 1;
} finally {
  await browser.close();
}
