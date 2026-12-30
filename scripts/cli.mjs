import { createServer } from "vite";
import { chromium } from "playwright";
import { readFile, writeFile, stat } from "node:fs/promises";
import { basename, extname, join } from "node:path";

const [perintah, tujuan, ...daftar] = process.argv.slice(2);
if (
  !["periksa", "png", "gif", "sheet", "webp", "apng", "zip", "svg"].includes(
    perintah,
  ) ||
  !tujuan ||
  !daftar.length
)
  throw Error(
    "node scripts/cli.mjs periksa|png|gif|sheet|webp|apng|zip|svg folder berkas.pcraft ...",
  );
if (!(await stat(tujuan)).isDirectory())
  throw Error("Folder keluaran tidak ada");
const server = await createServer({
  server: {
    host: "127.0.0.1",
    port: 15432,
    fs: {
      strict: true,
      deny: ["**/.env*", "**/.git/**", "**/PixelPen-main/**"],
    },
  },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch();
  const halaman = await browser.newPage();
  await halaman.goto(server.resolvedUrls.local[0]);
  for (const alamat of daftar) {
    try {
      const teks = await readFile(alamat, "utf8");
      const info = await halaman.evaluate(async (teks) => {
        const { baca } = await import("/src/inti.ts");
        const { w, h, lapis, durasi } = baca(teks);
        return { w, h, lapisan: lapis.length, bingkai: durasi.length };
      }, teks);
      console.log(alamat, info);
      if (perintah === "periksa") continue;
      const file = join(
        tujuan,
        basename(alamat, extname(alamat)) +
          "." +
          (perintah === "sheet" ? "png" : perintah),
      );
      const [hasil] = await Promise.all([
        halaman.waitForEvent("download"),
        halaman.evaluate(
          async ([teks, fmt]) => {
            const { baca } = await import("/src/inti.ts"),
              { ekspor } = await import("/src/berkas.ts");
            await ekspor(baca(teks), 0, fmt);
          },
          [teks, perintah],
        ),
      ]);
      await writeFile(file, await readFile(await hasil.path()), { flag: "wx" });
    } catch (e) {
      console.error(alamat, e.message);
      process.exitCode = 1;
    }
  }
} finally {
  await browser?.close();
  await server.close();
}
