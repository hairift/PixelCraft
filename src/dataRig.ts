import type { Proyek } from "./model";
export type Penanda = {
  jenis: string;
  nama: string;
  x: number;
  y: number;
  w: number;
  h: number;
  sudut: number;
  nilai?: string;
};
export type Item = { nama: string; lapis: string[] };
export type Slot = { nama: string; item: Item[]; aktif: string };
export type Kostum = { nama: string; pilihan: string[] };
export type DataRig = { slot: Slot[]; kostum: Kostum[] };
export function penanda(p: Proyek, f: number): Penanda[] {
  const data = p.meta?.["tanda" + f];
  return Array.isArray(data)
    ? data.filter(
        (v) =>
          typeof v?.nama === "string" &&
          typeof v?.jenis === "string" &&
          Number.isFinite(v.x) &&
          Number.isFinite(v.y),
      )
    : [];
}
export function tandaBaru(
  jenis: string,
  nama: string,
  x: number,
  y: number,
): Penanda {
  return { jenis, nama, x, y, w: 1, h: 1, sudut: 0 };
}
export function letakkan(s: Penanda[], a: Penanda) {
  const tunggal = a.jenis === "Pivot" || a.jenis === "9-slice";
  const i = s.findIndex(
    (b) => b.jenis === a.jenis && (tunggal || a.nama === b.nama),
  );
  return i < 0 ? [...s, a] : s.map((v, j) => (i === j ? a : v));
}
export function dataRig(p: Proyek): DataRig {
  const rig = p.meta?.rig as DataRig | undefined;
  if (!Array.isArray(rig?.slot) || !Array.isArray(rig.kostum))
    return { slot: [], kostum: [] };
  return rig;
}
export function terapkanKostum(r: DataRig, k: Kostum) {
  return {
    ...r,
    slot: r.slot.map((s, i) => ({
      ...s,
      aktif: s.item.some((a) => a.nama === k.pilihan[i]) ? k.pilihan[i] : "",
    })),
  };
}
export function gunakan(p: Proyek, r: DataRig) {
  const semua = new Set<string>(),
    terlihat = new Set<string>();
  for (const s of r.slot)
    for (const a of s.item)
      for (const id of a.lapis) {
        semua.add(id);
        if (s.aktif === a.nama) terlihat.add(id);
      }
  return {
    ...p,
    lapis: p.lapis.map((l) =>
      semua.has(l.id ?? l.nama)
        ? { ...l, terlihat: terlihat.has(l.id ?? l.nama) }
        : l,
    ),
    meta: { ...p.meta, rig: r },
  };
}

export function pindahkan(s: Penanda, dx: number, dy: number, sudut: number) {
  return { ...s, x: s.x + dx, y: s.y + dy, sudut: s.sudut + sudut };
}
export function antarTanda(
  p: Proyek,
  awal: number,
  akhir: number,
  tanda: Penanda,
  tujuan: Penanda,
) {
  const lama = p.durasi.slice(awal, akhir).reduce((a, b) => a + b, 0);
  const meta = { ...p.meta };
  let detik = 0;
  for (let i = awal; i <= akhir; i++) {
    const rasio = lama ? detik / lama : 0;
    const baru = { ...tanda };
    for (const k of ["x", "y", "w", "h", "sudut"] as const)
      baru[k] = Math.round(tanda[k] + (tujuan[k] - tanda[k]) * rasio);
    meta["tanda" + i] = letakkan(penanda(p, i), baru);
    detik += p.durasi[i];
  }
  return { ...p, meta };
}
export function lintasanBebas(
  p: Proyek,
  l: number,
  awal: number,
  akhir: number,
  titik: { x: number; y: number }[],
  susulan: number,
  jejak: number,
) {
  const a = p.lapis[l],
    sel = a.sel[awal];
  if (
    !sel ||
    a.kunci ||
    titik.length < 2 ||
    akhir >= p.durasi.length ||
    akhir <= awal
  )
    throw Error("Lintasan / Path");
  const panjang = [0];
  for (let i = 1; i < titik.length; i++)
    panjang.push(
      panjang[i - 1] +
        Math.hypot(titik[i].x - titik[i - 1].x, titik[i].y - titik[i - 1].y),
    );
  const total = panjang.at(-1)!;
  const lama = p.durasi.slice(awal, akhir).reduce((a, b) => a + b, 0);
  const posisi = (t: number) => {
    const jarak = total * Math.max(0, Math.min(1, t));
    let i = panjang.findIndex((v, j) => j > 0 && v >= jarak);
    if (i < 1) i = titik.length - 1;
    const r = (jarak - panjang[i - 1]) / (panjang[i] - panjang[i - 1] || 1);
    const x = titik[i - 1].x + r * (titik[i].x - titik[i - 1].x);
    const y = titik[i - 1].y + r * (titik[i].y - titik[i - 1].y);
    return {
      x: Math.round(x - titik[0].x),
      y: Math.round(
        y - titik[0].y + Math.sin(t * 4 * Math.PI) * susulan * (1 - t),
      ),
    };
  };
  const urutan = a.sel.slice();
  let waktu = 0;
  for (let i = awal + 1; i <= akhir; i++) {
    const awalWaktu = waktu;
    waktu += p.durasi[i - 1];
    const hasil = Array(sel.length).fill("");
    const n = i === akhir ? 0 : jejak;
    for (let k = n; k >= 0; k--) {
      const { x, y } = posisi(
        (waktu - ((waktu - awalWaktu) * k) / (n + 1)) / lama,
      );
      sel.forEach((v, j) => {
        const u = (j % p.w) + x,
          b = Math.floor(j / p.w) + y;
        if (v && u >= 0 && u < p.w && b >= 0 && b < p.h)
          hasil[b * p.w + u] = k
            ? v.slice(0, 7) +
              Math.round(parseInt(v.slice(7) || "ff", 16) * (1 - k / (n + 1)))
                .toString(16)
                .padStart(2, "0")
            : v;
      });
    }
    urutan[i] = hasil;
  }
  return {
    ...p,
    lapis: p.lapis.map((v, j) => (j === l ? { ...v, sel: urutan } : v)),
  };
}
