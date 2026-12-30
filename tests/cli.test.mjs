import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { jalankan } from "../src/aksi.ts";

test(
  "CLI mencipta, menggambar, mengiris, memvalidasi dan mengekspor aset",
  { timeout: 1800000 },
  async () => {
    const folder = await mkdtemp(join(tmpdir(), "pixelcraft-"));
    const lokasi = (f) => join(folder, f);
    function uji(...args) {
      const gagal = args.at(-1) === false;
      if (gagal) args.pop();
      const r = spawnSync(process.execPath, ["scripts/cli.mjs", ...args], {
        encoding: "utf8",
        timeout: 180000,
      });
      assert.equal(
        r.status,
        gagal ? 1 : 0,
        (r.stdout + r.stderr).slice(0, 600),
      );
      return JSON.parse(r.stdout)[0];
    }
    const awal = lokasi("a.pxp"),
      akhir = lokasi("b.pcraft"),
      ops = lokasi("ops.json"),
      aturan = lokasi("aturan.json");
    uji(
      "new",
      awal,
      "--width",
      "8",
      "--height",
      "8",
      "--frames",
      "2",
      "--layers",
      "a,b",
    );
    await writeFile(
      ops,
      JSON.stringify([
        {
          op: "drawRect",
          x: 1,
          y: 1,
          w: 3,
          h: 3,
          color: "#ffffff",
          filled: true,
        },
      ]),
    );
    uji("apply-ops", awal, "--ops", ops, "--out", akhir);
    const p = JSON.parse(await readFile(akhir, "utf8"));
    assert.equal(p.lapis[1].sel[0][9], "#ffffff");
    const q = jalankan(p, [
      { op: "generateNormals" },
      { op: "duplicateFrame" },
      { op: "autoTrim" },
    ]);
    assert.equal(q.meta.material.kanal.normal[2].length, 9);
    assert.notEqual(
      q.meta.material.kanal.normal[0],
      q.meta.material.kanal.normal[2],
    );
    assert.equal(
      uji("inspect", akhir, "--deep", "--ascii-frame", "0").ascii.split(
        "\n",
      )[1],
      ".###....",
    );
    await writeFile(aturan, JSON.stringify({ maxWidth: 7 }));
    assert.match(
      uji("validate", akhir, "--rules", aturan, false).error,
      /maxWidth/,
    );
    await writeFile(aturan, JSON.stringify({ palette: ["#ffff00"] }));
    uji(
      "validate",
      akhir,
      "--rules",
      aturan,
      "--fix",
      "--out",
      lokasi("hasil.pcraft"),
    );
    assert.equal(
      JSON.parse(await readFile(lokasi("hasil.pcraft"))).lapis[1].sel[0][9],
      "#ffff00",
    );
    const png = lokasi("atlas.png");
    uji(
      "render-preview",
      akhir,
      "--contact-sheet",
      "--scale",
      "2",
      "--out",
      png,
    );
    assert.equal((await readFile(png)).readUInt32BE(16), 32);
    assert.equal(
      uji(
        "import-image",
        png,
        "--mode",
        "grid",
        "--cell-w",
        "16",
        "--cell-h",
        "16",
        "--out",
        lokasi("kisi.pcraft"),
      ).frames,
      2,
    );
    assert.equal(
      uji(
        "unify-assets",
        png,
        "--smart-slice",
        "--size",
        "12",
        "--out",
        lokasi("seragam"),
      ).width,
      12,
    );
    uji("export-bmfont", akhir, "--charset", "AB", "--out", folder);
    assert.match(await readFile(lokasi("b/font.fnt"), "utf8"), /char id=66/);
    p.meta = { profil: [{ nama: "coba", format: "png", otomatis: true }] };
    await writeFile(akhir, JSON.stringify(p));
    await writeFile(ops, JSON.stringify({ steps: [{ kind: "invert" }] }));
    uji("run-macro", akhir, "--macro", ops, "--out", lokasi("balik.pcraft"));
    assert.equal(
      JSON.parse(await readFile(lokasi("balik.pcraft"))).lapis[1].sel[0][9],
      "#000000",
    );
    const args = [
      "batch-export",
      akhir,
      "--all-profiles",
      "--changed-only",
      "--out",
      folder,
    ];
    assert.equal(uji(...args).ditulis.length, 1);
    assert.equal(uji(...args).ditulis.length, 0);
    await writeFile(lokasi("b/coba/coba.png"), "lokal");
    assert.match(uji(...args, false).error, /berubah di luar/);
    assert.ok(
      uji(
        "export",
        akhir,
        "--target",
        "godot-spriteframes",
        "--trim",
        "--dedup",
        "--extrude",
        "1",
        "--out",
        lokasi("mesin"),
      ).ditulis.length >= 4,
    );
  },
);
