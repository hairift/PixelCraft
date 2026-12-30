import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { mkdirSync } from "node:fs";

mkdirSync("paket/rekaman", { recursive: true });
const browser = await chromium.launch({ timeout: 900000 });
try {
  const ukuran = { width: 1280, height: 800 };
  const page = await browser.newPage({
    viewport: ukuran,
    recordVideo: { dir: "paket/rekaman", size: ukuran },
  });
  page.setDefaultTimeout(240000);
  await page.goto(pathToFileURL("paket/PixelCraft-0.1.0.html").href);
  await page.locator(".pc-kertas").waitFor();
  await page.locator("button:has(.lucide-play)").first().click();
  await page.waitForTimeout(1800);
  await page.locator("button:has(.lucide-sun)").first().click();
  await page.waitForTimeout(2350);
  await page.locator("button:has(.lucide-moon)").first().click();
  await page.waitForTimeout(2200);
  await page.locator("button:has(.lucide-pause)").first().click();
  await page.waitForTimeout(400);
  const video = page.video();
  await page.close();
  await video.saveAs("docs/demo.webm");
} finally {
  await browser.close();
}
