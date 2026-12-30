import test from "node:test";
import assert from "node:assert/strict";
import {
  materialAwal,
  buatNormal,
  normalBingkai,
  cerminNormal,
  arahWarna,
  terangi,
  geserMaterial,
} from "../src/cahaya.ts";
import {
  kubus,
  bacaGlb,
  tulisGlb,
  potongUV,
  proyeksi,
} from "../src/geometri.ts";

function lembar(w = 5, h = 5) {
  const a = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) a.set([140, 116, 104, 255], i * 4);
  return a;
}

test("Profil dan ambang normal mempertimbangkan siluet dan relief", () => {
  const a = lembar(),
    m = materialAwal();
  const normal = buatNormal(a, 5, 5, m, 0);
  assert.ok(normal[10 * 4] < 128 && normal[14 * 4] > 128);
  assert.deepEqual(Array.from(normal.slice(48, 52)), [128, 128, 255, 255]);
  a[51] = 80;
  m.ambang = 100;
  assert.equal(buatNormal(a, 5, 5, m, 0)[51], 0);
  m.sumber = "tinggi";
  m.berulang = true;
  m.ambang = 1;
  assert.deepEqual(
    Array.from(buatNormal(a, 5, 5, m, 0).slice(0, 4)),
    [128, 128, 255, 255],
  );
  m.kanal.tinggi[0] = Array(25).fill("#000000");
  m.kanal.tinggi[0][11] = "#ffffff";
  assert.ok(buatNormal(a, 5, 5, m, 0)[48] > 128);
});
test("Kuas dan konvensi normal dipisahkan dari byte tujuan ekspor", () => {
  const m = materialAwal(),
    a = lembar();
  const v = arahWarna(0.5, 0.5, Math.sqrt(0.5));
  m.kanal.normal[0] = Array(25).fill(v);
  assert.equal(normalBingkai(a, 5, 5, m, 0, true)[12], v);
  assert.notEqual(normalBingkai(a, 5, 5, m, 0, false)[12], v);
  assert.equal(
    cerminNormal(v, true, false),
    arahWarna(-0.5, 0.5, Math.sqrt(0.5)),
  );
  const godot = terangi(a, 5, 5, m, 0, "godot"),
    unreal = terangi(a, 5, 5, m, 0, "unreal");
  assert.equal(godot.n[1] + unreal.n[1], 256);
  m.negatifY = true;
  assert.deepEqual(terangi(a, 5, 5, m, 0, "unity").n, unreal.n);
  assert.equal(m.kanal.normal[0][0], v);
});
test("Masukan lampu dijumlahkan dan warna emisi berpijar di area kosong", () => {
  const m = materialAwal(),
    a = lembar();
  m.sekitar = 0;
  m.lampu.forEach((v) => (v.aktif = false));
  assert.equal(terangi(a, 5, 5, m, 0).bakar[48], 0);
  m.lampu[0].aktif = true;
  const tunggal = terangi(a, 5, 5, m, 0).bakar;
  m.lampu[1].aktif = true;
  assert.ok(terangi(a, 5, 5, m, 0).bakar[50] > tunggal[50]);
  a.fill(0);
  m.kanal.emisi[0] = Array(25).fill("");
  m.kanal.emisi[0][12] = "#fff00f";
  const hasil = terangi(a, 5, 5, m, 0);
  assert.equal(hasil.e[48], 255);
  assert.equal(hasil.e[44], 0);
  assert.ok(hasil.bakar[47] > 0);
  m.hidup.emisi = false;
  assert.equal(terangi(a, 5, 5, m, 0).bakar[47], 0);
});
test("Specular Godot dan kanal ORM mempertahankan intensitas pengguna", () => {
  const m = materialAwal();
  m.kanal.spekular[0] = ["#408000"];
  m.kanal.oklusi[0] = ["#242424"];
  m.kanal.logam[0] = ["#101010"];
  m.kanal.kasar[0] = ["#555555"];
  const data = terangi(lembar(1, 1), 1, 1, m, 0, "godot");
  assert.deepEqual([...data.s], [64, 64, 64, 128]);
  assert.deepEqual([...data.orm], [36, 85, 16, 255]);
});
test("Salin, sisip dan hapus bingkai memindahkan semua kanal", () => {
  const m = materialAwal(),
    p = { meta: { material: m } };
  m.kanal.emisi[0] = ["#ff0000"];
  m.kanal.emisi[1] = ["#00ff00"];
  geserMaterial(p, 0, "salin");
  assert.notEqual(
    p.meta.material.kanal.emisi[0],
    p.meta.material.kanal.emisi[1],
  );
  geserMaterial(p, 0, "baru");
  assert.equal(p.meta.material.kanal.emisi[1], undefined);
  geserMaterial(p, 0, "hapus");
  assert.deepEqual(p.meta.material.kanal.emisi[2], ["#00ff00"]);
});
test("GLB statis mempertahankan geometri dan perubahan UV sisi", () => {
  const model = kubus(),
    hasil = potongUV(model, [0, 1], 1, 0, 2, 2);
  assert.equal(hasil[0][0][3], 0.5);
  assert.equal(model[0][0][3], 0);
  const biner = tulisGlb(hasil, []);
  assert.deepEqual(bacaGlb(biner.buffer), hasil);
  const { texel, muka } = proyeksi(hasil, 80, 0.5, 0.2, 16, 16);
  assert.ok(new Set(muka).size >= 5);
  assert.ok(texel.every((i) => i === -1 || (i >= 0 && i < 256)));
  assert.throws(() => bacaGlb(biner.slice(0, 30).buffer));
});
