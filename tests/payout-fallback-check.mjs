import path from "node:path";
import {
  ARTIFACT_DIR,
  BASE_URL,
  attachLogs,
  ensureArtifactDir,
  launchBrowser,
} from "./_browser.mjs";

// Checks the "if none are left, say so and show the simulation" fallback:
// only the /api/payout assignment response is intercepted; the simulation
// itself still calls the live backend.
const tag = process.argv[3] ?? "payout-fallback";
ensureArtifactDir();

const browser = await launchBrowser();
const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
const page = await context.newPage();
const logs = attachLogs(page);

try {
  await page.route("**/api/payout", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "Cache-Control": "no-store" },
      body: JSON.stringify({
        ok: false,
        reason: "no-key",
        message:
          "No unclaimed demo policy with a throwaway key is left right now. The keeper is restocking; the read-only check is shown until a fresh policy is ready to pay.",
        ripeCount: 1,
        availableKeyableCount: 0,
      }),
    });
  });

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

  await page.getByRole("button", { name: /^Try the payout$/i }).click();
  await page.waitForSelector(".action-card-payout .result-reject", { timeout: 60000 });
  console.log(
    "NONE_MESSAGE",
    (await page.locator(".action-card-payout .result-reject").innerText()).replace(/\s+/g, " "),
  );
  await page.waitForSelector(".action-card-payout .result-panel.result-pass", {
    timeout: 60000,
  });
  console.log(
    "FALLBACK_SIM",
    (await page.locator(".action-card-payout .result-panel.result-pass").innerText()).replace(/\s+/g, " "),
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
