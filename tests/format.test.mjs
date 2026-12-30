import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { zlibSync, unzipSync } from "fflate";

function contohAse(bit, ubin = false) {
  const u = (n) => Buffer.from([n, n >> 8]),
    d = (n) => Buffer.concat([u(n), u(n >> 16)]);
  const kata = (s) => Buffer.concat([u(Buffer.byteLength(s)), Buffer.from(s)]);
  const blok = (k, ...a) => {
    const b = Buffer.concat(a);
    return Buffer.concat([d(b.length + 6), u(k), b]);
  };
  const frame = (...isi) => {
    const b = Buffer.concat(isi);
    return Buffer.concat([
      d(b.length + 16),
      u(0xf1fa),
      u(isi.length),
      u(110),
      u(0),
      d(isi.length),
      b,
    ]);
  };
  const palet = blok(
    0x2019,
    d(2),
    d(0),
    d(1),
    Buffer.alloc(8),
    u(0),
    Buffer.from([0, 0, 0, 0]),
    u(0),
    Buffer.from([255, 20, 12, 255]),
  );
  const tag = blok(
    0x2018,
    u(1),
    Buffer.alloc(8),
    u(0),
    u(1),
    Buffer.from([2]),
    Buffer.alloc(12),
    kata("Lompat"),
  );
  const lapis = blok(
    0x2004,
    u(3),
    Buffer.alloc(10),
    Buffer.from([255, 0, 0, 0]),
    kata("Hiu"),
  );
  const sel = (x, jenis, ...isi) =>
    blok(
      0x2005,
      u(0),
      u(x),
      u(0),
      Buffer.from([255]),
      u(jenis),
      Buffer.alloc(7),
      ...isi,
    );
  const data = Buffer.from(
    bit === 8 ? [1] : bit === 16 ? [80, 255] : [255, 20, 12, 255],
  );
  const isi = zlibSync(Buffer.concat([Buffer.alloc(data.length), data]));
  const set = blok(
    0x2023,
    d(0),
    d(6),
    d(2),
    u(1),
    u(1),
    Buffer.alloc(16),
    kata("Batu"),
    d(isi.length),
    isi,
  );
  const peta = blok(
    0x2004,
    u(3),
    u(2),
    Buffer.alloc(8),
    Buffer.from([255, 0, 0, 0]),
    kata("Hiu"),
    d(0),
  );
  const petak = sel(
    0,
    3,
    u(1),
    u(1),
    u(32),
    d(0x1fffffff),
    d(0x80000000),
    d(0x40000000),
    d(0x20000000),
    Buffer.alloc(10),
    zlibSync(d(1)),
  );
  const a = ubin
    ? frame(set, peta, palet, tag, petak)
    : frame(lapis, palet, tag, sel(0, 2, u(1), u(1), zlibSync(data)));
  const b = frame(sel(1, 1, u(0)));
  return Buffer.concat([
    d(128 + a.length + b.length),
    u(0xa5e0),
    u(2),
    u(2),
    u(1),
    u(bit),
    d(1),
    Buffer.alloc(110),
    a,
    b,
  ]);
}

test(
  "Interoperabilitas format, ekspor mesin, dan perlindungan konflik",
  { timeout: 1800000 },
  async (t) => {
    const server = await createServer({
      cacheDir: "node_modules/.format",
      server: { host: "127.0.0.1", port: 15497, hmr: false },
    });
    let browser;
    try {
      await server.listen();
      browser = await chromium.launch({ timeout: 900000 });
      const page = await browser.newPage();
      page.setDefaultTimeout(300000);
      page.on("pageerror", (e) => console.error(e.message));
      await page.goto(server.resolvedUrls.local[0]);
      await page.evaluate(async () => {
        const inti = await import("/src/inti.ts"),
          berkas = await import("/src/berkas.ts");
        const { perbaruiFolder } = await import("/src/sinkronisasi.ts");
        await inti.hiu.decode();
        window.api = { ...inti, ...berkas };
        const p = inti.contoh();
        p.tag = [{ nama: "Renang", mulai: 1, akhir: 3, arah: "pantul" }];
        p.meta = {
          versiPxp: 2,
          tanda0: [
            {
              jenis: "Socket",
              nama: "Sirip",
              x: 5,
              y: 9,
              w: 1,
              h: 1,
              sudut: 30,
            },
            {
              jenis: "Hitbox",
              nama: "Badan",
              x: 2,
              y: 3,
              w: 8,
              h: 6,
              sudut: 0,
            },
            { jenis: "Event", nama: "Mulai", x: 0, y: 0, w: 0, h: 0, sudut: 0 },
          ],
        };
        window.p = p;
        const folder = await navigator.storage.getDirectory();
        const data = { "a.png": new Uint8Array([1, 2, 3]) };
        if ((await perbaruiFolder(folder, "uji", data)).length !== 1)
          throw Error("Sinkron awal");
        if ((await perbaruiFolder(folder, "uji", data)).length)
          throw Error("Sinkron ulang");
        const luar = await (
          await folder.getFileHandle("a.png")
        ).createWritable();
        await luar.write(new Uint8Array([3, 2, 1]));
        await luar.close();
        let konflik = false;
        try {
          await perbaruiFolder(folder, "uji", data);
        } catch (e) {
          konflik = String(e).includes("Konflik");
        }
        if (!konflik) throw Error("Konflik tidak terdeteksi");
      });
      const impor = async (nama, bytes) =>
        page.evaluate(
          async ([nama, b]) => {
            const { buka, enkode, gambar } = window.api;
            const p = await buka(new File([new Uint8Array(b)], nama));
            const q = await buka(
              new File([await enkode(p, 0, "pxp")], "cek.pxp"),
            );
            for (const [i, d] of p.durasi.entries())
              if (
                q.durasi[i] !== d ||
                gambar(p, i).toDataURL() !== gambar(q, i).toDataURL()
              )
                throw Error(nama + " frame " + i);
            return [
              p.w,
              p.h,
              p.durasi.length,
              p.lapis.length,
              p.tag?.[0]?.nama,
              p.lapis[0].sel[1]?.[1],
              p.palet[1],
              !!p.meta?.material,
              !!p.meta?.peta,
            ];
          },
          [nama, Array.from(bytes)],
        );
      for (const bit of [8, 16, 32])
        for (const ubin of [true, false]) {
          const hasil = await impor("tes.aseprite", contohAse(bit, ubin));
          assert.deepEqual(hasil.slice(0, 7), [
            2,
            1,
            2,
            1,
            "Lompat",
            bit === 16 ? "#505050" : "#ff140c",
            "#ff140c",
          ]);
        }
      if (process.env.CONTOH_PXP) {
        const folder = process.env.CONTOH_PXP;
        const files = (await readdir(folder)).filter((f) => f.endsWith(".pxp"));
        assert.ok(files.length);
        for (const file of files)
          t.diagnostic(
            file +
              " " +
              JSON.stringify(
                await impor(file, await readFile(join(folder, file))),
              ),
          );
      }
      for (const fmt of ["pxp", "godot", "unity", "unreal", "aseprite-json"]) {
        const data = await page.evaluate(async (fmt) => {
          const { enkode, buka } = window.api;
          const b = await enkode(window.p, 0, fmt);
          if (fmt === "pxp") {
            const q = await buka(new File([b], "nami.pxp"));
            if (q.meta.versiPxp !== 2 || q.meta.tanda0[1].nama !== "Badan")
              throw Error("PXP 2");
          }
          return Array.from(b);
        }, fmt);
        const isi = unzipSync(Uint8Array.from(data));
        if (fmt === "pxp") {
          assert.ok(isi["project.json"]);
          continue;
        }
        if (fmt === "unreal" || fmt === "aseprite-json") {
          const data = JSON.parse(
            new TextDecoder().decode(
              isi[fmt === "unreal" ? "atlas.paper2dsprites" : "aseprite.json"],
            ),
          );
          assert.equal(Object.keys(data.frames).length, 8);
          assert.equal(data.meta.frameTags[0].direction, "pingpong");
          assert.equal(Array.isArray(data.frames), fmt === "unreal");
          continue;
        }
        const atlas = JSON.parse(new TextDecoder().decode(isi["atlas.json"]));
        assert.deepEqual(atlas.clips[1].indices, [1, 2, 3, 2]);
        assert.equal(atlas.frames[0].markers[0].nama, "Sirip");
        for (const key of [
          "normal.png",
          "emisi.png",
          "spekular.png",
          "atlas.png",
        ])
          assert.ok(isi[key].length > 100);
        if (process.env.UJI_MESIN) {
          const tujuan =
            fmt === "unity"
              ? "paket/mesin/Unity/Assets/Nami"
              : "paket/mesin/Godot";
          for (const [key, data] of Object.entries(isi)) {
            await mkdir(dirname(join(tujuan, key)), { recursive: true });
            await writeFile(join(tujuan, key), data);
          }
        }
      }
    } finally {
      await browser?.close();
      await server.close();
    }
  },
);
