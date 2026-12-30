import { build } from "vite";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
const hasil = await build({
  build: {
    write: false,
    assetsInlineLimit: 1000000,
    cssCodeSplit: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
const berkas = (Array.isArray(hasil) ? hasil : [hasil]).flatMap(
  (r) => r.output,
);
const js = berkas.filter((f) => f.type === "chunk");
if (js.length !== 1) throw Error("Modul belum tergabung");
const css = berkas
  .filter((f) => f.fileName.endsWith(".css"))
  .map((f) => f.source)
  .join("\n");
const logo =
  "data:image/png;base64," + readFileSync("public/logo.png").toString("base64");
const html = readFileSync("index.html", "utf8")
  .replace(
    /<script[^>]*><\/script>/,
    () =>
      "<style>" +
      css +
      '</style><script type="module">' +
      js[0].code.replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replaceAll("/logo.png", logo);
mkdirSync("paket", { recursive: true });
const file = "paket/PixelCraft-0.1.0.html";
writeFileSync(file, html);
const browser = await chromium.launch({ timeout: 900000 });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(e));
  await page.goto(pathToFileURL(file).href, { timeout: 180000 });
  await page.locator(".pc-kertas").waitFor({ timeout: 120000 });
  const ukuran = await page.locator(".pc-kertas").boundingBox();
  if (ukuran.width < 250) throw Error("Kanvas tidak terlihat");
  console.log("HTML lulus", ukuran);
} finally {
  await browser.close();
}
