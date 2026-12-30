import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { readFile, writeFile, mkdtemp } from "node:fs/promises";
import { chromium } from "playwright";
import { createServer } from "vite";

test(
  "MCP dan CLI langsung melewati tinjauan editor dengan adaptor berkas simulasi",
  { timeout: 600000 },
  async () => {
    const server = await createServer({
      cacheDir: "node_modules/.langsung",
      server: { host: "127.0.0.1", port: 15499, hmr: false },
    });
    const dir = await mkdtemp(join(tmpdir(), "pc-live-")),
      lokasi = join(dir, "ikan.pcraft"),
      link = lokasi + ".pclink",
      ops = join(dir, "ops.json");
    const panggil = async (nama, ...args) => {
      const { stdout } = await promisify(execFile)(
        process.execPath,
        ["scripts/cli.mjs", "live-" + nama, lokasi, ...args],
        { windowsHide: true, timeout: 180000 },
      );
      return JSON.parse(stdout)[0];
    };
    let browser;
    try {
      await server.listen();
      browser = await chromium.launch({ timeout: 300000 });
      const halaman = await browser.newPage();
      halaman.setDefaultTimeout(45000);
      await halaman.goto(server.resolvedUrls.local[0]);
      await halaman.locator(".pc-kertas").waitFor();
      const unduh = halaman.waitForEvent("download");
      await halaman.locator(".pc-simpan").click();
      await (await unduh).saveAs(lokasi);
      await writeFile(
        ops,
        JSON.stringify([{ op: "addLayer", name: "Sirip tambahan" }]),
      );
      assert.equal((await panggil("open")).tautan, link);
      await halaman.exposeFunction("bacaTautan", async () =>
        Array.from(await readFile(link)),
      );
      await halaman.exposeFunction("tulisTautan", async (data) =>
        writeFile(link, Buffer.from(data)),
      );
      await halaman.evaluate((link) => {
        window.isTauri = true;
        window.__TAURI_INTERNALS__ = {
          invoke: async (k, a) => {
            if (k === "plugin:dialog|open") return link;
            if (k === "plugin:fs|read_file") return window.bacaTautan();
            if (k === "plugin:fs|write_file")
              return window.tulisTautan(Array.from(a));
            throw Error(k);
          },
        };
      }, link);
      await halaman.getByRole("button", { name: "Edit", exact: true }).click();
      await halaman.getByText("Makro dan agen").first().click();
      const dialog = halaman.locator(".otomasi");
      await dialog.getByText("Agen · JSON").click();
      await dialog.getByText("Hubungkan MCP").click();
      await dialog.getByText("Putus MCP").waitFor();
      const awal = await panggil("status");
      assert.equal(awal.w, 112);
      const gambar = join(dir, "beda.png");
      await panggil("compare", "--request", ops, "--out", gambar);
      assert.equal((await readFile(gambar)).readUInt32BE(16), awal.w * 2);
      const balasan = panggil("stream", "--request", ops).catch((e) => ({
        error: e.message,
      }));
      await dialog.getByText("Tolak", { exact: true }).waitFor();
      await dialog.getByText("Terapkan", { exact: true }).click();
      const akhir = await balasan;
      assert.equal(akhir.lapis?.at(-1)?.nama, "Sirip tambahan", akhir.error);
      assert.equal(
        JSON.parse(await readFile(lokasi)).lapis.length,
        awal.lapis.length,
      );
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
