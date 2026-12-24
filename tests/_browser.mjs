import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

export const BASE_URL =
  process.argv[2] ?? process.env.KLEEP_BASE_URL ?? "http://localhost:3000";

export const ARTIFACT_DIR =
  process.env.KLEEP_ARTIFACT_DIR ??
  path.join(process.cwd(), "tests", ".artifacts");

export function ensureArtifactDir() {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  return ARTIFACT_DIR;
}

function candidateBrowsers() {
  const candidates = [process.env.CHROME_PATH, chromium.executablePath()];
  const cacheDirs = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    path.join(os.homedir(), "AppData", "Local", "ms-playwright"),
    path.join(os.homedir(), ".cache", "ms-playwright"),
    path.join(os.homedir(), "Library", "Caches", "ms-playwright"),
  ].filter(Boolean);

  for (const cacheDir of cacheDirs) {
    if (!fs.existsSync(cacheDir)) continue;
    const builds = fs
      .readdirSync(cacheDir)
      .filter((name) => /^chromium-\d+$/.test(name))
      .sort()
      .reverse();
    for (const build of builds) {
      const root = path.join(cacheDir, build);
      candidates.push(
        path.join(root, "chrome-win64", "chrome.exe"),
        path.join(root, "chrome-linux64", "chrome"),
        path.join(root, "chrome-linux", "chrome"),
        path.join(root, "chrome-mac", "Chromium.app", "Contents", "MacOS", "Chromium"),
      );
    }
  }

  candidates.push(
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  );
  return candidates.filter(Boolean);
}

export async function launchBrowser() {
  const executablePath = candidateBrowsers().find((candidate) =>
    fs.existsSync(candidate),
  );
  if (!executablePath) {
    throw new Error(
      "No Chromium browser found. Set CHROME_PATH or run `npx playwright-core install chromium`.",
    );
  }
  return chromium.launch({ executablePath, headless: true });
}

export function attachLogs(page) {
  const logs = [];
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) {
      logs.push(`[${message.type()}] ${message.text()}`);
    }
  });
  page.on("pageerror", (error) => logs.push(`[pageerror] ${error.message}`));
  page.on("requestfailed", (request) =>
    logs.push(`[requestfailed] ${request.url()} ${request.failure()?.errorText}`),
  );
  return logs;
}
