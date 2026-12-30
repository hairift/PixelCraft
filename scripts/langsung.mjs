import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readFile, stat } from "node:fs/promises";
import { chromium } from "playwright";

// CLI dan klien eksternal melewati persetujuan editor yang sama.
export async function langsung(perintah, proyek, o, simpan) {
  if (!proyek?.endsWith(".pcraft") || !(await stat(proyek)).isFile())
    throw Error("Tentukan satu proyek .pcraft");
  const kirim = (alat, args = {}) => ({
    method: "tools/call",
    params: { name: "pixelcraft_" + alat, arguments: args },
  });
  let bahan = o["--request"];
  if (bahan === "-" || (!bahan && perintah === "live-stream")) {
    const potongan = [];
    for await (const a of process.stdin) potongan.push(a);
    bahan = Buffer.concat(potongan).toString();
  } else bahan = bahan ? await readFile(bahan, "utf8") : "{}";
  let isi;
  try {
    isi = JSON.parse(bahan);
  } catch (e) {
    if (perintah !== "live-stream") throw e;
    isi = bahan
      .trim()
      .split(/\r?\n/)
      .map((s) => JSON.parse(s));
    if (isi.pop()?.action !== "finish") throw Error("Akhiri dengan finish");
  }
  const ops = Array.isArray(isi) ? isi : isi.ops;
  const daftar = {
    "live-open": [kirim("inspect")],
    "live-status": [kirim("live_status")],
    "live-inspect": [kirim("live_status")],
    "live-preview": [kirim("live_preview", { ops })],
    "live-compare": [kirim("live_preview"), kirim("live_preview", { ops })],
    "live-apply-ops": [kirim("live_apply_ops", { ops })],
    "live-stream": [
      kirim("live_stream", { action: "begin" }),
      kirim("live_stream", { action: "append", seq: 1, ops }),
      kirim("live_stream", { action: "commit" }),
    ],
  }[perintah];
  if (!daftar) throw Error("Perintah live tidak tersedia");
  if (
    ["live-apply-ops", "live-stream", "live-compare"].includes(perintah) &&
    (!Array.isArray(ops) || !ops.length || ops.length > 8192)
  )
    throw Error("Periksa ops");
  const input =
    daftar
      .map((a, i) => JSON.stringify({ ...a, id: i + 1, jsonrpc: "2.0" }))
      .join("\n") + "\n";
  const hasil = spawnSync(
    process.execPath,
    [
      "--experimental-strip-types",
      fileURLToPath(new URL("./mcp.mjs", import.meta.url)),
      proyek,
      "--live",
    ],
    {
      input,
      encoding: "utf8",
      windowsHide: true,
      maxBuffer: 67108864,
      timeout: 150000,
    },
  );
  if (hasil.status !== 0) throw Error(hasil.stderr || "MCP");
  const tugas = hasil.stdout
    .trim()
    .split("\n")
    .map((a) => JSON.parse(a))
    .filter((a) => a.id)
    .map((a) => {
      if (a.error || a.result?.isError)
        throw Error(a.error?.message ?? a.result.content[0].text);
      return a.result.structuredContent;
    });
  const hasilAkhir = tugas.at(-1);
  if (perintah === "live-open") hasilAkhir.tautan = proyek + ".pclink";
  if (perintah === "live-compare") {
    const browser = await chromium.launch();
    try {
      const halaman = await browser.newPage();
      hasilAkhir.png = await halaman.evaluate(async (daftar) => {
        const citra = await Promise.all(
          daftar.map(async (a) => {
            const im = new Image();
            im.src = "data:image/png;base64," + a.png;
            await im.decode();
            return im;
          }),
        );
        const c = document.createElement("canvas");
        c.width = citra[0].width * 2;
        c.height = citra[0].height;
        citra.forEach((im, i) =>
          c.getContext("2d").drawImage(im, i * citra[0].width, 0),
        );
        return c.toDataURL().split(",")[1];
      }, tugas);
    } finally {
      await browser.close();
    }
  }
  if (hasilAkhir.png && o["--out"]) {
    if (!o["--out"].toLowerCase().endsWith(".png"))
      throw Error("Gunakan keluaran .png");
    await simpan(
      o["--out"],
      Buffer.from(hasilAkhir.png, "base64"),
      !!o["--force"],
    );
    delete hasilAkhir.png;
    hasilAkhir.ditulis = [o["--out"]];
  }
  return hasilAkhir;
}
