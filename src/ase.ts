import { baru, lapisan, piksel } from "./inti";
import { unzlibSync } from "fflate";
import type { Lapis } from "./model";

const mode: GlobalCompositeOperation[] = [
  "source-over",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "color-burn",
  "hard-light",
  "soft-light",
  "difference",
  "exclusion",
  "hue",
  "saturation",
  "color",
  "luminosity",
  "lighter",
];
type Sel = {
  x: number;
  y: number;
  w: number;
  h: number;
  alfa: number;
  data: Uint8Array;
};
function syarat(ok: boolean): asserts ok {
  if (!ok) throw Error("Data Aseprite tidak valid / Invalid Aseprite data");
}

// Semua ukuran potongan diperiksa sebelum dekompresi. Cel taut menyimpan
// referensi ke gambar asli karena posisi dan opasitas boleh berbeda.
export function ase(data: ArrayBuffer, nama: string) {
  const v = new DataView(data),
    byte = (i: number) => v.getUint8(i),
    u = (i: number) => v.getUint16(i, true),
    angka = (i: number) => v.getUint32(i, true),
    tanda = (i: number) => v.getInt16(i, true);
  const n = u(6),
    w = u(8),
    h = u(10),
    bpp = u(12) / 8;
  syarat(
    u(4) === 0xa5e0 &&
      [1, 2, 4].includes(bpp) &&
      n > 0 &&
      n <= 4096 &&
      w * h * n <= 16777216,
  );
  const p = baru(nama, w, h),
    palet: string[] = [],
    grup: string[] = [],
    latar: boolean[] = [],
    sel: Sel[][] = [],
    cache = new Map<Uint8Array, { s: Sel; isi: string[]; warna: string }>();
  p.lapis = [];
  p.durasi = [];
  p.tag = [];
  const indeksUbin: number[] = [];
  const kumpulan: {
    id: number;
    w: number;
    h: number;
    n: number;
    nol: boolean;
    isi: Uint8Array;
  }[] = [];
  let a = 128,
    batas = 0,
    baruPalet = false;
  const teks = (i: number) => {
    const akhir = i + 2 + u(i);
    syarat(akhir <= batas);
    return new TextDecoder().decode(new Uint8Array(data, i + 2, u(i)));
  };
  for (let f = 0; f < n; f++) {
    const akhir = a + angka(a);
    syarat(akhir <= data.byteLength && akhir >= a + 16 && u(a + 4) === 0xf1fa);
    p.durasi.push(u(a + 8) || u(18) || 100);
    let b = a + 16;
    while (b < akhir) {
      batas = b + angka(b);
      const tipe = u(b + 4),
        i = b + 6;
      syarat(batas > i && batas <= akhir);
      if (tipe === 0x2004) {
        syarat(w * h * n * (p.lapis.length + 1) <= 33554432);
        const l = lapisan(teks(i + 16), w, h, n),
          kedalaman = u(i + 4),
          jenis = u(i + 2);
        if (jenis === 2) {
          syarat(i + 22 + u(i + 16) <= batas);
          indeksUbin[p.lapis.length] = angka(i + 18 + u(i + 16));
        }
        l.id = "ase" + p.lapis.length;
        l.terlihat = !!(u(i) & 1);
        l.kunci = !(u(i) & 2);
        l.grup = grup[kedalaman - 1];
        grup.length = kedalaman;
        if (jenis === 1) grup.push(l.nama);
        l.mode = mode[u(i + 10)] ?? "source-over";
        l.opasitas = angka(14) & 1 ? byte(i + 12) / 255 : 1;
        p.lapis.push(l);
        latar.push(!!(u(i) & 8));
        sel.push([]);
      } else if (tipe === 0x2023) {
        const id = angka(i),
          opsi = angka(i + 4),
          jumlah = angka(i + 8),
          lebar = u(i + 12),
          tinggi = u(i + 14);
        const panjang = jumlah * lebar * tinggi * bpp;
        const j = i + 34 + u(i + 32) + (opsi & 1 ? 8 : 0);
        if (!(opsi & 2))
          throw Error("Sertakan tileset di berkas Aseprite / Embed tileset");
        syarat(
          panjang > 0 &&
            panjang <= 67108864 &&
            j + 4 <= batas &&
            j + 4 + angka(j) <= batas,
        );
        const isi = unzlibSync(new Uint8Array(data, j + 4, angka(j)), {
          out: new Uint8Array(panjang),
        });
        syarat(isi.length === panjang);
        kumpulan.push({
          id,
          w: lebar,
          h: tinggi,
          n: jumlah,
          nol: !!(opsi & 4),
          isi,
        });
      } else if (tipe === 0x2005) {
        const k = u(i),
          x = tanda(i + 2),
          y = tanda(i + 4),
          alfa = byte(i + 6),
          cara = u(i + 7);
        syarat(!!sel[k] && batas >= i + 18);
        if (cara === 1) {
          const indeks = u(i + 16);
          syarat(indeks < f && !!sel[k][indeks]);
          sel[k][f] = { ...sel[k][indeks], x, y, alfa };
        } else if (cara === 3) {
          const set =
            kumpulan[indeksUbin[k]] ??
            kumpulan.find((a) => a.id === indeksUbin[k]);
          syarat(set && i + 48 <= batas && u(i + 20) === 32);
          const kolom = u(i + 16),
            baris = u(i + 18),
            cw = kolom * set.w,
            ch = baris * set.h;
          syarat(cw * ch > 0 && cw * ch <= 16777216);
          const kode = unzlibSync(
            new Uint8Array(data, i + 48, batas - i - 48),
            { out: new Uint8Array(4 * kolom * baris) },
          );
          syarat(kode.length === kolom * baris * 4);
          const baca = new DataView(kode.buffer, kode.byteOffset, kode.length),
            hasil = new Uint8Array(cw * ch * bpp);
          if (bpp === 1) hasil.fill(byte(28));
          for (let j = 0; j < kolom * baris; j++) {
            const nilai = baca.getUint32(j * 4, true),
              id = nilai & angka(i + 22);
            if (set.nol ? id === 0 : nilai === 0xffffffff) continue;
            syarat(id >= 0 && id < set.n);
            for (let py = 0; py < set.h; py++)
              for (let px = 0; px < set.w; px++) {
                let sx = nilai & angka(i + 26) ? set.w - 1 - px : px,
                  sy = nilai & angka(i + 30) ? set.h - 1 - py : py;
                if (nilai & angka(i + 34)) {
                  syarat(set.w === set.h);
                  [sx, sy] = [sy, sx];
                }
                const dari = ((id * set.h + sy) * set.w + sx) * bpp;
                const ke =
                  ((Math.floor(j / kolom) * set.h + py) * cw +
                    (j % kolom) * set.w +
                    px) *
                  bpp;
                hasil.set(set.isi.subarray(dari, dari + bpp), ke);
              }
          }
          sel[k][f] = { x, y, w: cw, h: ch, alfa, data: hasil };
        } else {
          const cw = u(i + 16),
            ch = u(i + 18),
            panjang = cw * ch * bpp;
          syarat(
            (cara === 0 || cara === 2) &&
              panjang > 0 &&
              panjang <= 67108864 &&
              i + 20 <= batas,
          );
          const sumber = new Uint8Array(data, i + 20, batas - i - 20);
          const d =
            cara === 0
              ? sumber
              : unzlibSync(sumber, { out: new Uint8Array(panjang) });
          syarat(d.length === panjang);
          sel[k][f] = { x, y, w: cw, h: ch, alfa, data: d };
        }
      } else if (tipe === 0x2018) {
        let j = i + 10;
        for (let z = 0; z < u(i); z++) {
          const mulai = u(j),
            sampai = u(j + 2),
            arah = byte(j + 4);
          syarat(mulai <= sampai && sampai < n);
          p.tag.push({
            nama: teks(j + 17),
            mulai,
            akhir: sampai,
            arah: ["maju", "balik", "pantul", "pantul"][arah] ?? "maju",
          });
          j += 19 + u(j + 17);
        }
      } else if (tipe === 0x2019) {
        const akhirWarna = angka(i + 8);
        syarat(akhirWarna < 65536);
        let j = i + 20;
        baruPalet = true;
        for (let k = angka(i + 4); k <= akhirWarna; k++) {
          syarat(j + 6 <= batas);
          palet[k] = pikselRGBA(
            byte(j + 2),
            byte(j + 3),
            byte(j + 4),
            byte(j + 5),
          );
          j += 6 + (u(j) & 1 ? 2 + u(j + 6) : 0);
        }
      } else if (!baruPalet && (tipe === 4 || tipe === 17)) {
        let j = i + 2,
          k = 0;
        const rgb = (n: number) =>
          tipe === 4 ? n : Math.round((n * 255) / 63);
        for (let z = 0; z < u(i); z++) {
          k += byte(j++);
          const jumlah = byte(j++) || 256;
          syarat(j + jumlah * 3 <= batas && k + jumlah <= 65536);
          for (let q = 0; q < jumlah; q++)
            palet[k++] = pikselRGBA(
              rgb(byte(j++)),
              rgb(byte(j++)),
              rgb(byte(j++)),
              255,
            );
        }
      }
      b = batas;
    }
    const sidik = bpp === 1 ? palet.join() : "";
    p.lapis.forEach((l: Lapis, k) => {
      const s = sel[k][f];
      if (!s) return;
      const lama = cache.get(s.data);
      if (
        lama &&
        lama.s.x === s.x &&
        lama.s.y === s.y &&
        lama.s.alfa === s.alfa &&
        lama.warna === sidik
      ) {
        l.sel[f] = lama.isi;
        return;
      }
      const rgba = new Uint8Array(s.w * s.h * 4);
      for (let j = 0; j < s.w * s.h; j++) {
        const warna = s.data[j * bpp];
        if (bpp === 4) rgba.set(s.data.subarray(j * 4, j * 4 + 4), 4 * j);
        else if (bpp === 2)
          rgba.set([warna, warna, warna, s.data[2 * j + 1]], 4 * j);
        else if (warna !== byte(28) || latar[k]) {
          const c = palet[warna];
          if (!c) continue;
          const v = parseInt(c.slice(1, 7), 16);
          rgba.set(
            [
              v >> 16,
              v >> 8,
              v,
              c.length === 9 ? parseInt(c.slice(7), 16) : 255,
            ],
            4 * j,
          );
        }
        rgba[j * 4 + 3] = Math.round((rgba[j * 4 + 3] * s.alfa) / 255);
      }
      piksel(rgba).forEach((c, j) => {
        const x = s.x + (j % s.w),
          y = s.y + Math.floor(j / s.w);
        if (x >= 0 && x < w && y >= 0 && y < h) l.sel[f][y * w + x] = c;
      });
      cache.set(s.data, { s, isi: l.sel[f], warna: sidik });
    });
    a = akhir;
  }
  syarat(!!p.lapis.length);
  if (palet.length) p.palet = Array.from(palet, (c) => c || "#00000000");
  return p;
}
function pikselRGBA(r: number, g: number, b: number, a: number) {
  return (
    "#" +
    [r, g, b, ...(a === 255 ? [] : [a])]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
  );
}
