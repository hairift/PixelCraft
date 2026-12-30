import test from "node:test";
import assert from "node:assert/strict";
import {
  ekstrak,
  cap,
  raster,
  ratakan,
  pola,
  perbarui,
} from "../src/dataPeta.ts";
import {
  penanda,
  antarTanda,
  letakkan,
  tandaBaru,
  lintasanBebas,
  gunakan,
  terapkanKostum,
} from "../src/dataRig.ts";

test("Ekstraksi, isi kosong, rotasi dan pencerminan ubin mempertahankan raster", () => {
  const isi = ["a", "b", "", "", "c", "d", "", ""];
  const q = ekstrak(isi, 4, 2, 2, 2);
  assert.deepEqual(q.isi, [0, -1]);
  assert.deepEqual(raster(q), isi);
  cap(q, 3, 0, { jenis: "cap", ubin: 0, putar: 1 });
  assert.deepEqual(raster(q), ["a", "b", "c", "a", "c", "d", "d", "b"]);
  const { isi: k, atlas } = ratakan(q);
  assert.deepEqual(k, [0, 1]);
  assert.deepEqual(atlas[1], ["c", "a", "d", "b"]);
  cap(q, 2, 0, { jenis: "piksel", warna: "x" });
  assert.equal(q.ubin[0][2], "x");
  cap(q, 6, 0, { jenis: "cap", ubin: 0, putar: 4 });
  assert.equal(raster(q)[2], "b");
  assert.throws(() => ekstrak(isi, 4, 2, 3, 2));
});
test("Aturan otomatis memperbarui tetangga, tepian, sudut dan penghapusan", () => {
  const q = ekstrak(["a", "b", "c", "d", "e", "f", "g", "h", "i"], 3, 3, 1, 1);
  assert.equal(pola.length, 47);
  q.aturan[0] = 1;
  q.aturan[2] = 2;
  q.aturan[8] = 3;
  q.aturan[6] = 4;
  q.aturan[38] = 5;
  const alat = { jenis: "otomatis", ubin: 0, putar: 0 };
  cap(q, 0, 0, alat);
  cap(q, 1, 0, alat);
  assert.equal(q.isi[0], 2);
  assert.equal(q.isi[1], 3);
  cap(q, 0, 1, alat);
  assert.equal(q.isi[0], 4);
  q.sudut = true;
  cap(q, 1, 1, alat);
  assert.equal(q.isi[0], 5);
  cap(q, 1, 1, { ...alat, jenis: "hapus" });
  assert.equal(q.isi[0], 4);
  cap(q, 0, 1, { ...alat, jenis: "hapus" });
  cap(q, 1, 0, { ...alat, jenis: "hapus" });
  q.ulang = true;
  cap(q, 2, 0, alat);
  perbarui(q);
  assert.equal(q.isi[0], 3);
});
test("Rig mengatur visibilitas berdasar ID, termasuk ketika nama lapisan sama", () => {
  const q = {
    lapis: ["a", "b", "c"].map((id) => ({ id, nama: "x", terlihat: true })),
  };
  const rig = {
    slot: [
      {
        nama: "A",
        aktif: "A",
        item: [
          { nama: "A", lapis: ["a"] },
          { nama: "B", lapis: ["b"] },
        ],
      },
    ],
  };
  const r = terapkanKostum(rig, { pilihan: ["B"] });
  assert.deepEqual(
    gunakan(q, r).lapis.map((l) => l.terlihat),
    [false, true, true],
  );
  assert.equal(rig.slot[0].aktif, "A");
});
test("Pivot tunggal, interpolasi waktu, lintasan, jejak dan titik akhir", () => {
  const tanda = tandaBaru("Pivot", "P", 0, 0),
    tujuan = tandaBaru("Pivot", "Q", 3, 0);
  assert.equal(letakkan([tanda], tujuan).length, 1);
  const p = {
    durasi: [100, 200, 100],
    w: 6,
    h: 1,
    lapis: [{ sel: [["#ff0000", "", "", "", "", ""], [], []] }],
  };
  const q = antarTanda(p, 0, 2, tanda, tujuan);
  assert.equal(penanda(q, 1)[0].x, 1);
  const r = lintasanBebas(q, 0, 0, 2, [tanda, tujuan], 0, 3);
  assert.equal(r.lapis[0].sel[1][1], "#ff0000");
  assert.equal(r.lapis[0].sel[2][3], "#ff0000");
  assert.equal(r.lapis[0].sel[2].filter(Boolean).length, 1);
  assert.deepEqual(p.lapis[0].sel[1], []);
});
