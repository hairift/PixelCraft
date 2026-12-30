import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile } from "node:fs/promises";
import os from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { jalankan, daftarAksi } from "../src/aksi.ts";
import { paletAktif, paletAsal } from "../src/palet.ts";
import { bacaAudio, waktuAudio } from "../src/audio.ts";

const putih = "#ffffff",
  isi = () => {
    const s = Array(25).fill("");
    s[12] = putih;
    return {
      w: 5,
      h: 5,
      nama: "A",
      palet: [putih],
      lapis: [{ nama: "A", kunci: false, terlihat: true, sel: [s, s] }],
      durasi: [50, 75],
    };
  };
test("Makro mengeksekusi sel taut sekali, urutan sinkronisasi sebelum pangkas, normal tiap bingkai", () => {
  const p = isi(),
    versi = [];
  const q = jalankan(
    p,
    {
      steps: [
        { kind: "outline", connectivity: 4, color: "#aaaaaa" },
        { kind: "syncAllProfiles" },
        { kind: "autoTrim", margin: 0 },
        { kind: "generateNormals", bevel: 1 },
      ],
    },
    0,
    0,
    (s) => versi.push(s),
  );
  assert.equal(p.lapis[0].sel[0].filter(Boolean).length, 1);
  assert.equal(versi[0].w, 5);
  assert.equal(q.w, 3);
  assert.equal(q.lapis[0].sel[0].filter(Boolean).length, 5);
  assert.equal(q.lapis[0].sel[0], q.lapis[0].sel[1]);
  assert.equal(q.lapis[1].sel[1][4], "#8080ff");
});
test("Agen menolak langkah asing, lapisan terkunci, koordinat melampaui batas tanpa mengubah sumber", () => {
  const p = isi();
  assert.throws(() => jalankan(p, [{ op: "shell" }]));
  assert.throws(() =>
    jalankan(p, [
      { op: "clear" },
      { op: "setPixels", pixels: [{ x: 14, y: 0, color: putih }] },
    ]),
  );
  assert.equal(p.lapis[0].sel[0][12], putih);
  p.lapis[0].kunci = true;
  assert.throws(() => jalankan(p, [{ op: "clear" }]));
  assert.throws(() =>
    daftarAksi({
      actions: [
        { name: "A", steps: [{ kind: "clear" }] },
        { name: "A", steps: [{ kind: "invert" }] },
      ],
    }),
  );
});
test("Perintah agen gambar, lapisan, waktu dan metadata", () => {
  const p = jalankan(isi(), {
    ops: [
      { op: "cleanup" },
      { op: "drawLine", x0: 0, y0: 2, x1: 4, y1: 2, color: putih },
      { op: "addLayer", name: "B" },
      {
        op: "drawGrid",
        x: 0,
        y: 0,
        layer: "B",
        legend: { a: "#ff0000", ".": null },
        rows: ["a.a"],
      },
      { op: "setDuration", duration: 30 },
      { op: "addSocket", name: "A", x: 1, y: 3 },
    ],
  });
  assert.equal(p.lapis[0].sel[0].filter(Boolean).length, 5);
  assert.deepEqual(p.lapis[1].sel[0].slice(0, 3), ["#ff0000", "", "#ff0000"]);
  assert.equal(p.durasi[0], 30);
  assert.equal(p.meta.tanda0[0].jenis, "Socket");
});
test("Varian aktif mengubah tampilan tanpa merusak sumber. Offset audio mempertahankan ketukan", () => {
  const p = isi();
  p.meta = {
    varianAktif: "A",
    varianPalet: [{ nama: "A", warna: ["#ffaa11"] }],
  };
  assert.equal(paletAktif(p)(putih), "#ffaa11");
  assert.equal(paletAktif(paletAsal(p))(putih), putih);
  assert.equal(waktuAudio(p.durasi, 1, 20), 0.03);
  assert.equal(
    bacaAudio({
      nama: "x",
      data: "https://remote.invalid",
      volume: 1,
      offset: 0,
    }),
    undefined,
  );
  assert.ok(
    bacaAudio({
      nama: "x",
      data: "data:audio/wav;base64,AA==",
      volume: 1,
      offset: 0,
    }),
  );
});
test("MCP stdio memeriksa, menolak tulis bawaan, dan menerapkan operasi dengan izin", async () => {
  const folder = await mkdtemp(join(os.tmpdir(), "pixelcraft-")),
    alamat = join(folder, "tes.pcraft");
  await writeFile(alamat, JSON.stringify({ ...isi(), taut: [[0, 0]] }));
  const input =
    [
      { id: 1, method: "initialize" },
      { id: 2, method: "tools/list" },
      { id: 3, method: "tools/call", params: { name: "pixelcraft_inspect" } },
      {
        id: 4,
        method: "tools/call",
        params: {
          name: "pixelcraft_apply_ops",
          arguments: { dryRun: false, ops: [{ op: "clear" }] },
        },
      },
    ]
      .map((v) => JSON.stringify({ jsonrpc: "2.0", ...v }))
      .join("\n") + "\n";
  for (const boleh of [false, true]) {
    const r = spawnSync(
      process.execPath,
      [
        "--experimental-strip-types",
        "scripts/mcp.mjs",
        alamat,
        ...(boleh ? ["--write"] : []),
      ],
      { input, encoding: "utf8", timeout: 180000, windowsHide: true },
    );
    assert.equal(r.status, 0, r.stderr);
    const data = r.stdout
      .trim()
      .split("\n")
      .map((s) => JSON.parse(s).result);
    assert.equal(data[0].serverInfo.name, "pixelcraft");
    assert.ok(data[1].tools.length >= 8);
    assert.equal(data[2].structuredContent.w, 5);
    assert.equal(!!data[3].isError, !boleh);
    const q = JSON.parse(await readFile(alamat, "utf8"));
    assert.equal(q.lapis[0].sel[1][12], boleh ? "" : putih);
  }
});
