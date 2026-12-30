import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";
import { bacaGlb } from "../src/geometri.ts";
test(
  "Material · antarmuka, transaksi, paket 3D dan animasi",
  { timeout: 1200000 },
  async () => {
    const server = await createServer({
      cacheDir: "node_modules/.uji-material",
      server: { port: 15697, host: "127.0.0.1" },
    });
    await server.listen();
    let browser;
    try {
      browser = await chromium.launch({ timeout: 600000 });
      const page = await browser.newPage({
        viewport: { width: 1024, height: 680 },
      });
      const masalah = [];
      page.on("pageerror", (e) => {
        masalah.push(e.message);
        console.error(e);
      });
      page.setDefaultTimeout(90000);
      await page.goto(server.resolvedUrls.local[0]);
      const modal = page.locator("dialog.mt");
      async function buka() {
        await page.getByRole("button", { name: "Edit", exact: true }).click();
        await page
          .getByText("Material dan cahaya", { exact: true })
          .first()
          .click();
        await modal.waitFor();
      }
      const tombol = (nama) =>
        modal.getByRole("button", { name: nama, exact: true });
      const tab = (nama) =>
        modal
          .locator("aside nav")
          .getByRole("button", { name: nama, exact: true });
      await buka();
      await tombol("Tambah lampu").click();
      assert.equal(await modal.locator(".mt-titik").count(), 3);
      await tombol("Urungkan").click();
      assert.equal(await modal.locator(".mt-titik").count(), 2);
      await tombol("Ulangi").click();
      if (process.env.FOTO_MATERIAL)
        await page.screenshot({ path: process.env.FOTO_MATERIAL });
      await tab("Lukis").click();
      await modal.locator(".mt-lembar canvas").click();
      await tombol("Terapkan").click();
      await buka();
      assert.equal(await modal.locator(".mt-titik").count(), 3);
      await tab("Lukis").click();
      assert.ok(
        (await modal.getByText("Normal •", { exact: true }).count()) > 0,
      );
      await tab("3D").click();
      assert.equal(
        await modal.locator(".mt-lembar canvas").getAttribute("width"),
        "420",
      );
      await tab("Ekspor").click();
      async function simpan(fmt, mesin) {
        await modal.locator("fieldset select").first().selectOption(fmt);
        if (mesin) await modal.getByLabel("Mesin").selectOption(mesin);
        const [file] = await Promise.all([
          page.waitForEvent("download"),
          tombol("Unduh").click(),
        ]);
        return readFile(await file.path());
      }
      assert.equal((await simpan("gif")).subarray(0, 3).toString(), "GIF");
      const glb = await simpan("glb");
      assert.equal(
        bacaGlb(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length))
          .length,
        12,
      );
      for (const mesin of ["unity", "godot"]) {
        const data = unzipSync(await simpan("3d", mesin));
        assert.ok(
          data[mesin === "godot" ? "PixelCraft.tres" : "PixelCraft.mat"],
        );
        assert.ok(data["normal.png"]);
      }
      const data = unzipSync(await simpan("peta", "biasa"));
      assert.equal(Object.keys(data).length, 33);
      assert.deepEqual(masalah, []);
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
