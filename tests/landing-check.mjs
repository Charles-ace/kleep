import path from "node:path";
import {
  ARTIFACT_DIR,
  BASE_URL,
  attachLogs,
  ensureArtifactDir,
  launchBrowser,
} from "./_browser.mjs";

const tag = process.argv[3] ?? "landing";
ensureArtifactDir();

const browser = await launchBrowser();

async function run(width, height, suffix) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const logs = attachLogs(page);

  await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
  await page.waitForSelector(".market-card .market-price", { timeout: 60000 });
  await page.waitForTimeout(1200);

  await page.screenshot({ path: path.join(ARTIFACT_DIR, `${tag}-fold-${suffix}.png`) });
  for (const [id, name] of [
    ["live", "live"],
    ["try", "try"],
    ["rules", "rules"],
    ["real", "real"],
  ]) {
    await page.evaluate((sectionId) => {
      document.getElementById(sectionId)?.scrollIntoView({ block: "start" });
    }, id);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, `${tag}-${name}-${suffix}.png`) });
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, `${tag}-bottom-${suffix}.png`) });

  const metrics = await page.evaluate(() => {
    const bad = [...document.querySelectorAll("body *")]
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        return (
          rect.width > 0 &&
          (rect.right > document.documentElement.clientWidth + 1 || rect.left < -1)
        );
      })
      .slice(0, 8)
      .map((el) => `${el.tagName}.${el.className}`);
    const links = [...document.querySelectorAll("a")]
      .map((anchor) => anchor.getAttribute("href"))
      .filter(Boolean);
    const h2s = [...document.querySelectorAll("h2")].map((heading) =>
      heading.innerText.replace(/\s+/g, " "),
    );
    return {
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
      scrollH: document.documentElement.scrollHeight,
      overflow: bad,
      links,
      h2s,
    };
  });
  console.log(`METRICS ${suffix} ` + JSON.stringify(metrics));
  console.log(`LOGS ${suffix} ` + (logs.length ? logs.join(" | ") : "none"));

  if (suffix === "desktop") {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.locator(".hero-ctas a.btn-primary").click();
    await page.waitForSelector(".action-card-payout h3", { timeout: 60000 });
    await page.waitForTimeout(1200);
    const payout = await page.evaluate(() => {
      const el = document.getElementById("payout");
      const rect = el?.getBoundingClientRect();
      return {
        url: location.href,
        top: rect ? Math.round(rect.top) : null,
        inView: rect ? rect.top >= 0 && rect.top < window.innerHeight : false,
      };
    });
    console.log("CTA_PAYOUT " + JSON.stringify(payout));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, `${tag}-cta-payout.png`) });

    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded", timeout: 90000 });
    await page.waitForSelector(".try-card-cheat a", { timeout: 30000 });
    await page.locator(".try-card-cheat a").click();
    await page.waitForSelector(".action-card-cheat h3", { timeout: 60000 });
    await page.waitForTimeout(1200);
    const cheat = await page.evaluate(() => {
      const el = document.getElementById("cheat");
      const rect = el?.getBoundingClientRect();
      return {
        url: location.href,
        top: rect ? Math.round(rect.top) : null,
        inView: rect ? rect.top >= 0 && rect.top < window.innerHeight : false,
      };
    });
    console.log("CTA_CHEAT " + JSON.stringify(cheat));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, `${tag}-cta-cheat.png`) });
  }

  if (suffix === "mobile") {
    const sticky = await page.evaluate(() => {
      const el = document.querySelector(".mobile-cta");
      if (!el) return null;
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const foot = document.querySelector(".site-footer")?.getBoundingClientRect();
      return {
        display: style.display,
        position: style.position,
        top: Math.round(rect.top),
        height: Math.round(rect.height),
        vh: window.innerHeight,
        footerBottom: foot ? Math.round(foot.bottom) : null,
        scrollY: Math.round(window.scrollY),
      };
    });
    console.log("MOBILE_STICKY_BOTTOM " + JSON.stringify(sticky));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.locator(".mobile-cta a").click();
    await page.waitForSelector(".action-card-payout h3", { timeout: 60000 });
    await page.waitForTimeout(1000);
    console.log("MOBILE_CTA_URL " + page.url());
  }
  await context.close();
}

try {
  await run(1440, 900, "desktop");
  await run(390, 844, "mobile");
} finally {
  await browser.close();
}
