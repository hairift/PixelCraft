import { createServer } from "vite";
import { chromium } from "playwright";
import test from "node:test";
import assert from "node:assert/strict";

test(
  "Makro, agen, pemilihan varian dan audio tertanam di editor",
  { timeout: 900000 },
  async () => {
    const server = await createServer({
      server: { host: "127.0.0.1", port: 15662 },
      cacheDir: "node_modules/.ot",
    });
    let browser;
    try {
      await server.listen();
      browser = await chromium.launch({ timeout: 300000 });
      const page = await browser.newPage({
        viewport: { width: 1024, height: 680 },
      });
      page.setDefaultTimeout(60000);
      const masalah = [];
      page.on("pageerror", (e) => {
        masalah.push(e.message);
        console.error(e);
      });
      await page.goto(server.resolvedUrls.local[0]);
      await page.locator(".pc-logo").waitFor();
      await page.getByTitle("Varian palet dan LUT").click();
      await page.getByPlaceholder("Nama varian").fill("Biru");
      await page
        .locator(".insp-kotak")
        .getByRole("button", { name: "Simpan", exact: true })
        .click();
      await page.locator(".insp-kotak select").selectOption("Biru");
      assert.equal(
        await page.locator(".insp-kotak select").inputValue(),
        "Biru",
      );
      await page.keyboard.press("Escape");
      await page.getByTitle("Audio dan sel").click();
      const wav = Buffer.alloc(16044);
      wav.write("RIFF");
      wav.writeUInt32LE(wav.length - 8, 4);
      wav.write("WAVEfmt ", 8);
      wav.writeUInt32LE(16, 16);
      wav.writeUInt16LE(1, 20);
      wav.writeUInt16LE(1, 22);
      wav.writeUInt32LE(8000, 24);
      wav.writeUInt32LE(16000, 28);
      wav.writeUInt16LE(2, 32);
      wav.writeUInt16LE(16, 34);
      wav.write("data", 36);
      wav.writeUInt32LE(16000, 40);
      await page
        .locator(".insp-kotak input[type=file]")
        .setInputFiles({
          name: "irama.wav",
          mimeType: "audio/wav",
          buffer: wav,
        });
      await page.getByText("Lepas irama.wav").waitFor();
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      await page.getByText("Makro dan agen").first().click();
      const modal = page.locator(".otomasi");
      await modal.getByPlaceholder("Nama makro").fill("Asli");
      await modal.getByTitle("Simpan di proyek").click();
      await modal.getByText("Tersimpan di proyek").waitFor();
      await modal.getByText("Agen · JSON").click();
      await modal.getByText("Demo bintang").click();
      await modal.getByText("Terapkan", { exact: true }).click();
      await page.getByText("✦ Nami", { exact: true }).waitFor();
      const file = page.waitForEvent("download");
      await page.locator(".pc-simpan").click();
      const proyek = JSON.parse(
        await (
          await import("node:fs/promises")
        ).readFile(await (await file).path(), "utf8"),
      );
      assert.equal(proyek.meta.varianAktif, "Biru");
      assert.equal(proyek.meta.audio.nama, "irama.wav");
      assert.equal(proyek.meta.aksi[0].nama, "Asli");
      assert.equal(proyek.lapis.at(-1).nama, "✦ Nami");
      assert.deepEqual(masalah, []);
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
