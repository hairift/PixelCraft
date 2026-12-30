// Satu proses MCP hanya boleh membuka proyek yang dipilih saat proses dimulai.
import { createInterface } from "node:readline";
import { readFile, writeFile, rename, lstat, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { jalankan, alat } from "../src/aksi.ts";
const [jalur, ...opsi] = process.argv.slice(2);
if (!jalur || !jalur.endsWith(".pcraft"))
  throw Error(
    "node --experimental-strip-types scripts/mcp.mjs file.pcraft [--live] [--write]",
  );
const lokasi = resolve(jalur),
  tautan = lokasi + ".pclink",
  format = "pixelcraft.link.v1",
  aktif = opsi.includes("--live"),
  tulis = opsi.includes("--write");
const induk = dirname(dirname(fileURLToPath(import.meta.url)));
const jeda = (ms) => new Promise((ok) => setTimeout(ok, ms));
const kirim = (o) =>
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...o }) + "\n");
const deskripsi = {
  schema: "Describe editing operations and formats",
  inspect: "Inspect the selected project, layers and timeline",
  validate: "Check dimensions, cell counts and palette coverage",
  render_preview: "Render one PNG frame with optional draft operations",
  apply_ops: "Apply ordered drawing operations. Defaults to dry run.",
  run_macro: "Run a macro of built-in steps. Defaults to dry run.",
  export: "Return a base64 asset from the selected project",
  art_guide: "Read a short pixel art guide",
  live_status: "Read the connected tab metadata",
  live_preview: "Preview an optional operation array without editing",
  live_apply_ops: "Ask the desktop user to approve operations",
  live_stream:
    "Build an ordered draft with begin, append, preview, commit, cancel",
};
const contoh = {
  ops: [{ op: "drawLine", x0: 0, y0: 0, x1: 3, y1: 3, color: "#1677ee" }],
};
const panduan =
  "Kerjakan siluet terlebih dahulu. Batasi palet, pertahankan arah cahaya, lalu periksa tiap pose pada ukuran aslinya.";
const skema = {
  ops: alat,
  contoh,
  indeks: 0,
  format: [
    "png",
    "apng",
    "gif",
    "webp",
    "zip",
    "sheet",
    "svg",
    "pxp",
    "godot",
    "unity",
    "unreal",
    "aseprite-json",
    "map",
    "rig",
  ],
  writable: tulis,
  live: aktif,
};
const daftar = Object.entries(deskripsi)
  .filter(([k]) => aktif || !k.startsWith("live_"))
  .map(([k, description]) => ({
    name: "pixelcraft_" + k,
    description,
    inputSchema: {
      type: "object",
      properties: {
        frame: { type: "integer", minimum: 0 },
        layer: { type: "integer", minimum: 0 },
        ops: { type: "array", items: { type: "object" } },
        steps: { type: "array", items: { type: "object" } },
        format: { type: "string", enum: skema.format },
        dryRun: { type: "boolean" },
        action: {
          type: "string",
          enum: ["begin", "append", "preview", "commit", "cancel"],
        },
        seq: { type: "integer", minimum: 0 },
      },
    },
    annotations: {
      readOnlyHint: ![
        "live_stream",
        "live_apply_ops",
        "apply_ops",
        "run_macro",
      ].includes(k),
      openWorldHint: false,
    },
  }));
const sumber = { schema: skema, guide: { teks: panduan } };
let browser, server, halaman;
async function peramban() {
  if (halaman) return halaman;
  const { createServer } = await import("vite");
  const { chromium } = await import("playwright");
  server = await createServer({
    root: induk,
    cacheDir: "node_modules/.mcp",
    logLevel: "silent",
    server: {
      host: "127.0.0.1",
      port: 0,
      fs: {
        strict: true,
        allow: [induk + "/src", induk + "/node_modules"],
        deny: ["**/.env*", "**/.git/**"],
      },
    },
  });
  await server.listen();
  browser = await chromium.launch({ timeout: 300000 });
  halaman = await browser.newPage();
  halaman.setDefaultTimeout(180000);
  await halaman.route("**/mcp-blank", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
  );
  await halaman.goto(server.resolvedUrls.local[0] + "mcp-blank");
  return halaman;
}
async function validasi(file) {
  const info = await lstat(file);
  if (!info.isFile() || info.isSymbolicLink() || info.size > 128 * 1024 * 1024)
    throw Error("File");
  return readFile(file, "utf8");
}
const sambung = async (jenis, ops, id) => {
  const awal = JSON.parse(await validasi(tautan));
  if (awal.format !== format) throw Error("Link");
  const kode = randomUUID(),
    data = JSON.stringify({
      format,
      id: kode,
      jenis,
      ops,
      batas: Date.now() + 60000,
    });
  if (data.length > 1048576) throw Error("1 MiB");
  await writeFile(tautan, data, { mode: 0o600 }).catch(() => {
    throw Error("Link");
  });
  for (let i = 0; i < 240; i++) {
    if (batal.has(id)) {
      await writeFile(tautan, JSON.stringify({ format }), { mode: 0o600 });
      throw Error("Cancelled");
    }
    await jeda(250);
    let r;
    try {
      r = JSON.parse(await validasi(tautan));
    } catch {
      continue;
    }
    if (r.id === kode && r.hasil) {
      if (r.hasil.error) throw Error(r.hasil.error);
      return r.hasil;
    }
  }
  throw Error("Timeout");
};
const batal = new Set();
let draf = null;
async function panggil(nama, a, id) {
  if (!daftar.some((v) => v.name === nama)) throw Error("Unknown tool");
  const k = nama.slice("pixelcraft_".length);
  if (k === "schema") return skema;
  if (k === "art_guide") return { teks: panduan };
  if (k === "live_status") return sambung("status", undefined, id);
  if (k === "live_preview") return sambung("preview", a.ops, id);
  if (k === "live_apply_ops") return sambung("apply", a.ops, id);
  if (k === "live_stream") {
    if (a.action === "begin") {
      draf = { ops: a.ops ?? [], seq: 0 };
      return { ok: true };
    }
    if (!draf) throw Error("begin");
    if (a.action === "cancel") {
      draf = null;
      return { ok: true };
    }
    if (a.action === "append") {
      if (
        a.seq !== draf.seq + 1 ||
        !Array.isArray(a.ops) ||
        a.ops.length + draf.ops.length > 8192
      )
        throw Error("seq/ops");
      draf.seq++;
      draf.ops.push(...a.ops);
      return { seq: draf.seq };
    }
    if (a.action === "preview") return sambung("preview", draf.ops, id);
    if (a.action === "commit") {
      const hasil = await sambung("apply", draf.ops, id);
      draf = null;
      return hasil;
    }
    throw Error("action");
  }
  const teks = await validasi(lokasi),
    p = JSON.parse(teks);
  if (
    !Array.isArray(p.lapis) ||
    !p.lapis.length ||
    !Array.isArray(p.durasi) ||
    !p.durasi.length ||
    !Number.isInteger(p.w) ||
    !Number.isInteger(p.h) ||
    p.w * p.h < 1 ||
    p.w * p.h * p.lapis.length * p.durasi.length > 33554432
  )
    throw Error("Project");
  const cacat = [];
  for (const [i, l] of p.lapis.entries()) {
    if (l.sel.length !== p.durasi.length) throw Error("Frames");
    for (const [f, s] of l.sel.entries()) {
      if (
        !Array.isArray(s) ||
        s.length !== p.w * p.h ||
        s.some(
          (v) =>
            typeof v !== "string" ||
            (v && !/^#[a-f0-9]{6}([a-f0-9]{2})?$/i.test(v)),
        )
      )
        throw Error("Pixel");
      const j = p.taut?.[i]?.[f];
      if (Number.isInteger(j) && j >= 0 && j < f) l.sel[f] = l.sel[j];
    }
  }
  const info = (q) => ({
    nama: q.nama,
    w: q.w,
    h: q.h,
    durasi: q.durasi,
    palet: q.palet,
    lapis: q.lapis.map((l) => ({
      nama: l.nama,
      kunci: l.kunci,
      terlihat: l.terlihat,
    })),
  });
  if (k === "inspect") return info(p);
  if (k === "validate") {
    const warna = new Set(p.palet);
    p.lapis.forEach((l, i) =>
      l.sel.forEach((s, f) => {
        if (s.some((c) => c && !warna.has(c)) && cacat.length < 512)
          cacat.push({ layer: i, frame: f, rule: "palette" });
      }),
    );
    return { ok: !cacat.length, violations: cacat };
  }
  const f = a.frame ?? 0,
    l = a.layer ?? p.lapis.length - 1;
  if (
    !Number.isInteger(f) ||
    f < 0 ||
    f >= p.durasi.length ||
    !Number.isInteger(l) ||
    l < 0 ||
    l >= p.lapis.length
  )
    throw Error("frame/layer");
  if (k === "apply_ops" || k === "run_macro") {
    const baru = jalankan(
      p,
      k === "apply_ops" ? { ops: a.ops } : { steps: a.steps },
      f,
      l,
    );
    const simpan = a.dryRun === false;
    if (simpan) {
      if (!tulis || batal.has(id)) throw Error("--write");
      baru.taut = baru.lapis.map((l) => l.sel.map((s) => l.sel.indexOf(s)));
      const temp = lokasi + "." + randomUUID() + ".tmp";
      const isi = JSON.stringify(baru);
      if (Buffer.byteLength(isi) > 128 * 1024 * 1024) throw Error("128 MiB");
      await writeFile(temp, isi, { flag: "wx", mode: 0o600 });
      try {
        if (teks !== (await validasi(lokasi)) || batal.has(id))
          throw Error("Conflict");
        await rename(temp, lokasi);
      } finally {
        await unlink(temp).catch(() => {});
      }
    }
    return { ...info(baru), saved: simpan };
  }
  const fmt = k === "render_preview" ? "png" : a.format;
  if (!skema.format.includes(fmt)) throw Error("format");
  const page = await peramban();
  const data = await page.evaluate(
    async ([q, i, format]) => {
      const { enkode } = await import("/src/berkas.ts");
      const data = await enkode(q, i, format);
      let biner = "";
      for (let k = 0; k < data.length; k += 16384)
        biner += String.fromCharCode(...data.subarray(k, k + 16384));
      return btoa(biner);
    },
    [a.ops ? jalankan(p, a.ops, f, l) : p, f, fmt],
  );
  return fmt === "png" ? { png: data } : { format: fmt, data };
}
async function jawab({ method, params = {}, id }) {
  if (method === "initialize")
    return {
      protocolVersion: ["2024-11-05", "2025-03-26", "2025-06-18"].includes(
        params.protocolVersion,
      )
        ? params.protocolVersion
        : "2025-06-18",
      capabilities: { tools: {}, resources: {} },
      serverInfo: { name: "pixelcraft", version: "1.0.0" },
    };
  if (method === "ping") return {};
  if (method === "tools/list") return { tools: daftar };
  if (method === "resources/list")
    return {
      resources: Object.keys(sumber).map((name) => ({
        name,
        uri: "pixelcraft://" + name,
        mimeType: "application/json",
      })),
    };
  if (method === "resources/templates/list") return { resourceTemplates: [] };
  if (method === "resources/read") {
    const key = Object.keys(sumber).find(
      (k) => "pixelcraft://" + k === params.uri,
    );
    if (!key) throw Error("URI");
    return {
      contents: [
        {
          uri: params.uri,
          text: JSON.stringify(sumber[key]),
          mimeType: "application/json",
        },
      ],
    };
  }
  if (method !== "tools/call") throw Error("Method");
  const token = params._meta?.progressToken;
  const lapor = (progress) => {
    if (token !== undefined)
      kirim({
        method: "notifications/progress",
        params: { progressToken: token, progress, total: 1 },
      });
  };
  try {
    lapor(0);
    const data = await panggil(params.name, params.arguments ?? {}, id);
    return {
      content: [
        data.png
          ? { type: "image", mimeType: "image/png", data: data.png }
          : { type: "text", text: JSON.stringify(data) },
      ],
      structuredContent: data,
    };
  } catch (e) {
    return { isError: true, content: [{ type: "text", text: e.message }] };
  } finally {
    lapor(1);
  }
}
if (aktif) {
  const nilai = JSON.stringify({ format });
  try {
    await writeFile(tautan, nilai, { flag: "wx", mode: 0o600 });
  } catch (e) {
    if (
      e.code !== "EEXIST" ||
      JSON.parse(await validasi(tautan)).format !== format
    )
      throw e;
  }
}
const masukan = createInterface({ input: process.stdin, crlfDelay: Infinity });
let antrian = Promise.resolve();
for await (const baris of masukan) {
  let pesan;
  try {
    pesan = JSON.parse(baris);
  } catch {
    kirim({ id: null, error: { code: -32700, message: "JSON" } });
    continue;
  }
  if (!pesan || typeof pesan !== "object") {
    kirim({ id: null, error: { code: -32600, message: "Request" } });
    continue;
  }
  if (pesan.method === "notifications/cancelled") {
    batal.add(pesan.params?.requestId);
    continue;
  }
  if (pesan.id === undefined) continue;
  const { id } = pesan;
  antrian = antrian.then(async () => {
    try {
      if (batal.has(id)) return;
      const result = await jawab(pesan);
      if (!batal.has(id)) kirim({ id, result });
    } catch (e) {
      kirim({ id, error: { code: -32601, message: e.message } });
    } finally {
      batal.delete(id);
    }
  });
}
await antrian;
await browser?.close();
await server?.close();
