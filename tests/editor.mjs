import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import fs from "node:fs/promises";

test("Studio PixelCraft", { timeout: 1800000 }, async () => {
  const server = await createServer({
    cacheDir: "node_modules/.uji",
    server: { port: 14567, host: "127.0.0.1" },
  });
  await server.listen();
  let browser;
  try {
    console.log("Membuka Chromium");
    browser = await chromium.launch({
      timeout: 900000,
      args: ["--no-sandbox"],
    });
    console.log("Membuka studio");
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    const masalah = [];
    page.on("pageerror", (e) => {
      console.error(e);
      masalah.push(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 400));
    });
    page.setDefaultTimeout(300000);
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator(".pc-logo").waitFor();
    await page.evaluate(() => document.fonts.ready);
    const foto = async (nama) => {
      if (process.env.FOTO)
        await page.screenshot({ path: "docs/" + nama + ".png" });
    };
    const ruang = page.locator(".pc-kertas canvas").first();
    const kotak = await ruang.boundingBox();
    assert.ok(kotak.width > 300 && kotak.height > 280, "Kanvas harus terlihat");
    await foto("studio");
    await ruang.evaluate((c) => (c.dataset.sebelum = c.toDataURL()));
    await page.mouse.click(
      kotak.x + kotak.width / 2,
      kotak.y + kotak.height / 2,
    );
    await page.waitForFunction(() => {
      const c = document.querySelector(".pc-kertas canvas");
      return c.toDataURL() !== c.dataset.sebelum;
    });
    await page.keyboard.press("Control+z");
    await page.waitForFunction(() => {
      const c = document.querySelector(".pc-kertas canvas");
      return c.toDataURL() === c.dataset.sebelum;
    });
    console.log((await page.locator("body").innerText()).slice(0, 480));
    const data = await page.evaluate(async () => {
      const { baca, serial, contoh, gambar, baru } =
        await import("/src/inti.ts");
      const { buka } = await import("/src/berkas.ts");
      const { potongAtlas, ubin } = await import("/src/lab.ts");
      const p = contoh();
      p.lapis[0].sel[2] = p.lapis[0].sel[0];
      const q = baca(serial(p));
      if (q.lapis[0].sel[0] !== q.lapis[0].sel[2]) throw Error("Tautan sel");
      const a = baru("Uji", 4, 4);
      a.lapis[0].sel[0][0] = "#ff0000";
      const img = gambar(a, 0);
      const bit = await new Promise((ok) => img.toBlob(ok));
      const impor = await buka(new File([bit], "uji.png"));
      if (
        impor.lapis[0].sel[0][0] !== "#ff0000" ||
        impor.lapis[0].sel[0][1] !== ""
      )
        throw Error("Warna PNG");
      if (ubin(a, 0, 2, 2).peta.join() !== "0,1,1,1") throw Error("Ubin");
      potongAtlas(a, 0, 2, 2);
      if (a.durasi.length !== 4) throw Error("Atlas");
      return q.durasi.length;
    });
    assert.equal(data, 8);
    await page
      .locator("button:has(.lucide-sun),button:has(.lucide-moon)")
      .first()
      .click();
    await page.waitForTimeout(1600);
    await foto("tema");
    await page.setViewportSize({ width: 1024, height: 680 });
    await page.waitForTimeout(400);
    await foto("ringkas");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => window.dispatchEvent(new Event("lanjutan")));
    await page.locator("dialog.lab").waitFor();
    await foto("lab");
    await page.keyboard.press("Escape");
    for (const format of [
      "gif",
      "apng",
      "webp",
      "png",
      "sheet",
      "zip",
      "svg",
      "json",
    ]) {
      const tunggu = page.waitForEvent("download", { timeout: 20000 });
      await page.evaluate(async (fmt) => {
        const { ekspor } = await import("/src/berkas.ts");
        const { contoh } = await import("/src/inti.ts");
        await ekspor(contoh(), 0, fmt);
      }, format);
      const file = await tunggu;
      const isi = await fs.readFile(await file.path());
      assert.ok(isi.length > 128, format);
      if (process.env.FOTO && ["gif", "webp", "apng"].includes(format))
        await file.saveAs("docs/nami." + format);
      console.log(format, isi.length);
    }
    assert.deepEqual(masalah, []);
  } finally {
    await browser?.close();
    await server.close();
  }
});
