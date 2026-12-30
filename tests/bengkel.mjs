import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { unzipSync, strFromU8 } from "fflate";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

test(
  "Studio peta, karakter dan sinkronisasi",
  { timeout: 900000 },
  async () => {
    const server = await createServer({
      cacheDir: "node_modules/.ujiBengkel",
      server: { host: "127.0.0.1", port: 14618, hmr: false, watch: null },
    });
    let browser;
    try {
      await server.listen();
      browser = await chromium.launch({ timeout: 300000 });
      const halaman = await browser.newPage({
        viewport: { width: 1024, height: 680 },
      });
      const galat = [];
      halaman.on("pageerror", (e) => {
        galat.push(e.message);
        console.error(e);
      });
      halaman.on("console", (m) => {
        if (m.type() === "error") console.error(m.text().slice(0, 200));
      });
      halaman.setDefaultTimeout(90000);
      await halaman.goto(server.resolvedUrls.local[0]);
      const tombol = (nama) =>
        halaman
          .locator("dialog.pc-bengkel[open]")
          .getByRole("button", { name: nama, exact: true });
      const buka = async (nama) => {
        await halaman
          .getByRole("navigation")
          .getByRole("button", { name: "Edit", exact: true })
          .click();
        await halaman
          .getByRole("navigation")
          .getByRole("button", { name: nama, exact: true })
          .click();
        await halaman.locator("dialog.pc-bengkel").waitFor();
      };
      const unduh = async (nama) => {
        const [hasil] = await Promise.all([
          halaman.waitForEvent("download"),
          tombol(nama).click(),
        ]);
        return unzipSync(readFileSync(await hasil.path()));
      };
      const foto = async (nama) => {
        if (process.env.FOTO_BENGKEL) {
          mkdirSync("paket/bengkel", { recursive: true });
          await halaman.screenshot({ path: "paket/bengkel/" + nama + ".png" });
        }
      };
      console.log("Peta");
      await buka("Peta ubin");
      await tombol("Ubin otomatis").click();
      const bidang = halaman.locator(".bkl-panggung canvas");
      await bidang.click({ position: { x: 18, y: 18 } });
      await foto("ubin");
      const zip = await unduh("ZIP");
      assert.equal(JSON.parse(strFromU8(zip["peta.json"])).otomatis[0], true);
      const ldtk = JSON.parse(strFromU8(zip["peta.ldtk"]));
      assert.equal(
        ldtk.levels[0].layerInstances[0].__tilesetRelPath,
        "ubin.png",
      );
      assert.deepEqual((await unduh("ZIP"))["peta.ldtk"], zip["peta.ldtk"]);
      assert.match(strFromU8(zip["peta.tmx"]), /source="ubin.tsx"/);
      assert.match(strFromU8(zip["ubin.tsx"]), /source="ubin.png"/);
      assert.ok(zip["peta.tscn"]);
      assert.ok(zip["peta.tmx"]);
      if (process.env.UJI_PETA) {
        mkdirSync(process.env.UJI_PETA, { recursive: true });
        for (const [nama, data] of Object.entries(zip))
          writeFileSync(join(process.env.UJI_PETA, nama), data);
      }
      await halaman
        .locator("dialog.pc-bengkel")
        .getByRole("button", { name: "Lapisan baru", exact: true })
        .click();
      await buka("Peta ubin");
      await tombol("Perbarui peta").click();
      console.log("Rig");
      await buka("Rig dan penanda");
      await bidang.click();
      await tombol("Ke berikutnya").click();
      await tombol("Kostum").click();
      await halaman.getByPlaceholder("Nama slot").fill("S");
      await halaman.locator('[title="Tambah slot"]').click();
      await halaman.getByPlaceholder("Nama item").fill("I");
      await halaman.locator('[title="Tambah item"]').click();
      await halaman.getByPlaceholder("Nama kostum").fill("K");
      await halaman.locator('[title="Rekam kostum"]').click();
      await foto("rig");
      const rig = JSON.parse(
        strFromU8((await unduh("ZIP · bySlotItem"))["rig.json"]),
      );
      assert.equal(rig.rig.kostum[0].pilihan[0], "I");
      assert.equal(rig.bySlotItem.length, 2);
      assert.equal(rig.frames[1].markers[0].jenis, "Socket");
      await tombol("Terapkan").click();
      await buka("Rig dan penanda");
      assert.equal(
        (await tombol("Socket · A 56, 44").count()) ||
          (await halaman.locator(".bkl-daftar button").count()),
        1,
      );
      await halaman.keyboard.press("Escape");
      console.log("Sinkron");
      await buka("Profil sinkronisasi");
      await halaman.getByPlaceholder("Nama profil").fill("A");
      await tombol("Tambah").click();
      await foto("sinkron");
      await halaman.evaluate(() => {
        window.showDirectoryPicker = async () =>
          (await navigator.storage.getDirectory()).getDirectoryHandle(
            "Tujuan",
            { create: true },
          );
      });
      await halaman.getByLabel("Format A", { exact: true }).selectOption("png");
      await halaman
        .locator("dialog.pc-bengkel section input[type=checkbox]")
        .check();
      await tombol("Pilih folder").click();
      await halaman
        .locator("section small")
        .filter({ hasText: "Tujuan" })
        .waitFor();
      await halaman.keyboard.press("Escape");
      await halaman.locator(".pc-simpan").click();
      await halaman.waitForFunction(async () => {
        try {
          const dir = await (
            await navigator.storage.getDirectory()
          ).getDirectoryHandle("Tujuan");
          return (
            (await (await dir.getFileHandle("A.png")).getFile()).size > 100
          );
        } catch {
          return false;
        }
      });
      await buka("Profil sinkronisasi");
      await halaman
        .locator("section small")
        .filter({ hasText: "Tujuan" })
        .waitFor();
      await tombol("Sinkronkan semua").click();
      await halaman.getByText("Tidak ada perubahan.").waitFor();
      await halaman.locator('[title="Hapus profil"]').click();
      assert.ok(await tombol("Sinkronkan semua").isDisabled());
      assert.deepEqual(galat, []);
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
