import type { Proyek } from "./model";

type Titik = { x: number; y: number };
export function lintasan(
  p: Proyek,
  l: number,
  awal: number,
  akhir: number,
  tujuan: Titik,
  lengkung: number,
  susulan: number,
  jejak: boolean,
) {
  const lapis = p.lapis[l];
  if (lapis.kunci || awal >= akhir || awal < 0 || akhir >= p.durasi.length)
    throw Error("Rentang atau lapisan / Range or layer");
  const asal = lapis.sel[awal];
  const lama = p.durasi.slice(awal, akhir).reduce((a, b) => a + b, 0);
  let waktu = 0;
  for (let f = awal + 1; f <= akhir; f++) {
    waktu += p.durasi[f - 1];
    const t = waktu / lama;
    const dx = Math.round(t * tujuan.x);
    const dy = Math.round(
      t * tujuan.y +
        4 * t * (1 - t) * lengkung +
        Math.sin(t * Math.PI * 4) * susulan * (1 - t),
    );
    const sel = Array(p.w * p.h).fill("");
    asal.forEach((v, i) => {
      if (!v) return;
      const x = (i % p.w) + dx,
        y = Math.floor(i / p.w) + dy;
      if (x < 0 || x >= p.w || y < 0 || y >= p.h) return;
      sel[y * p.w + x] = v;
    });
    if (jejak && f < akhir)
      lapis.sel[f - 1].forEach((v, i) => {
        if (!sel[i] && v) sel[i] = v.slice(0, 7) + "60";
      });
    lapis.sel[f] = sel;
  }
}

export function periksaKaki(
  p: Proyek,
  nama: string,
  awal: number,
  akhir: number,
  kecepatan: number,
) {
  const lokasi = (i: number) =>
    (
      (p.meta?.["tanda" + i] || []) as (Titik & {
        jenis: string;
        nama: string;
      })[]
    ).find((a) => a.jenis === "Socket" && a.nama === nama);
  const hasil = [];
  for (
    let i = Math.max(0, awal);
    i < Math.min(akhir, p.durasi.length - 1);
    i++
  ) {
    const a = lokasi(i),
      b = lokasi(i + 1);
    if (a && b)
      hasil.push({
        f: i + 1,
        jarak: Math.hypot(
          b.x - a.x + (kecepatan * p.durasi[i]) / 1000,
          b.y - a.y,
        ),
      });
  }
  return hasil;
}
