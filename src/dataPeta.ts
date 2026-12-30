import type { Proyek } from "./model";

export type PetaData = {
  iid?: string;
  w: number;
  h: number;
  kolom: number;
  baris: number;
  ubin: string[][];
  isi: number[];
  putar: number[];
  aturan: number[];
  otomatis: boolean[];
  sudut: boolean;
  ulang: boolean;
};
export type KuasUbin = {
  jenis: "cap" | "hapus" | "otomatis" | "isi" | "piksel" | "karet";
  ubin: number;
  putar: number;
  warna: string;
};

export function ekstrak(
  s: string[],
  lebar: number,
  tinggi: number,
  w: number,
  h: number,
): PetaData {
  if (
    !Number.isInteger(w) ||
    !Number.isInteger(h) ||
    w < 1 ||
    h < 1 ||
    lebar % w ||
    tinggi % h ||
    lebar * tinggi !== s.length
  )
    throw Error("Ukuran tidak membagi kanvas / Incompatible tile size");
  const kolom = lebar / w,
    baris = tinggi / h;
  if (kolom * baris > 262144) throw Error("Maksimum 262144 petak / Tile limit");
  const indeks = new Map<string, number>(),
    ubin: string[][] = [],
    isi: number[] = [];
  for (let y = 0; y < tinggi; y += h)
    for (let x = 0; x < lebar; x += w) {
      const potong: string[] = [];
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) potong.push(s[(y + j) * lebar + x + i]);
      if (!potong.some(Boolean)) {
        isi.push(-1);
        continue;
      }
      const kode = potong.join(",");
      let k = indeks.get(kode);
      if (k === undefined) {
        k = ubin.length;
        indeks.set(kode, k);
        ubin.push(potong);
      }
      isi.push(k);
    }
  if (!ubin.length) ubin.push(Array(w * h).fill(""));
  return {
    iid: crypto.randomUUID(),
    w,
    h,
    kolom,
    baris,
    ubin,
    isi,
    putar: Array(isi.length).fill(0),
    aturan: Array(256).fill(-1),
    otomatis: Array(isi.length).fill(false),
    sudut: false,
    ulang: false,
  };
}

// Empat bit pertama menghubungkan utara, timur, selatan dan barat.
// Sudut hanya aktif jika kedua sisi yang berbatasan juga tersambung.
export function sambung(mask: number) {
  const m = mask & 15;
  return (
    m |
    ((m & 3) === 3 ? mask & 16 : 0) |
    ((m & 6) === 6 ? mask & 32 : 0) |
    ((m & 12) === 12 ? mask & 64 : 0) |
    ((m & 9) === 9 ? mask & 128 : 0)
  );
}
export const pola = Array.from({ length: 256 }, (_, i) => i).filter(
  (i) => sambung(i) === i,
);
const arah = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [1, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
];
const lingkar = (n: number, m: number) => ((n % m) + m) % m;
function alamat(p: PetaData, x: number, y: number) {
  if (p.ulang) return lingkar(y, p.baris) * p.kolom + lingkar(x, p.kolom);
  return x < 0 || x >= p.kolom || y < 0 || y >= p.baris ? -1 : y * p.kolom + x;
}

export function perbarui(p: PetaData, indeks?: number) {
  function hitung(i: number) {
    if (i < 0 || !p.otomatis[i]) return;
    const x = i % p.kolom,
      y = Math.floor(i / p.kolom);
    let mask = 0;
    arah.forEach(([u, v], bit) => {
      if (p.otomatis[alamat(p, x + u, y + v)]) mask |= 1 << bit;
    });
    const cocok = p.aturan[p.sudut ? sambung(mask) : mask & 15];
    p.isi[i] =
      cocok >= 0
        ? cocok
        : p.aturan[mask & 15] >= 0
          ? p.aturan[mask & 15]
          : p.aturan[0] >= 0
            ? p.aturan[0]
            : 0;
    p.putar[i] = 0;
  }
  if (indeks === undefined) {
    for (let i = 0; i < p.isi.length; i++) hitung(i);
  } else {
    hitung(indeks);
    for (const [u, v] of arah)
      hitung(
        alamat(p, (indeks % p.kolom) + u, Math.floor(indeks / p.kolom) + v),
      );
  }
}

export function asalPiksel(
  w: number,
  h: number,
  x: number,
  y: number,
  putar: number,
) {
  if (putar & 4) x = w - 1 - x;
  if (putar & 8) y = h - 1 - y;
  switch (putar & 3) {
    case 1:
      return (h - 1 - x) * w + y;
    case 2:
      return (h - 1 - y) * w + w - 1 - x;
    case 3:
      return x * w + w - 1 - y;
    default:
      return y * w + x;
  }
}
export function cap(p: PetaData, x: number, y: number, k: KuasUbin) {
  x = lingkar(x, p.w * p.kolom);
  y = lingkar(y, p.h * p.baris);
  const i = Math.floor(y / p.h) * p.kolom + Math.floor(x / p.w);
  if (k.jenis === "piksel" || k.jenis === "karet") {
    if (p.isi[i] === -1) return;
    const n = p.isi[i],
      sel = p.ubin[n].slice();
    sel[asalPiksel(p.w, p.h, x % p.w, y % p.h, p.putar[i])] =
      k.jenis === "karet" ? "" : k.warna;
    p.ubin[n] = sel;
    return;
  }
  if (k.jenis === "isi") {
    const lama = p.isi[i],
      antrian = [i],
      selesai = new Set<number>();
    while (antrian.length) {
      const j = antrian.pop()!;
      if (j < 0 || selesai.has(j) || p.isi[j] !== lama) continue;
      selesai.add(j);
      p.isi[j] = k.ubin;
      p.putar[j] = k.putar;
      p.otomatis[j] = false;
      for (const [u, v] of arah.slice(0, 4))
        antrian.push(alamat(p, (j % p.kolom) + u, Math.floor(j / p.kolom) + v));
    }
    perbarui(p);
    return;
  }
  p.isi[i] = k.jenis === "hapus" ? -1 : k.ubin;
  p.putar[i] = k.jenis === "hapus" ? 0 : k.putar;
  p.otomatis[i] = k.jenis === "otomatis";
  if (p.otomatis[i] && p.aturan[0] < 0) p.aturan[0] = k.ubin;
  perbarui(p, i);
}
export function raster(p: PetaData) {
  const s = Array<string>(p.w * p.kolom * p.h * p.baris).fill("");
  p.isi.forEach((n, i) => {
    const ubin = p.ubin[n];
    if (!ubin) return;
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        const j =
          (Math.floor(i / p.kolom) * p.h + y) * p.w * p.kolom +
          (i % p.kolom) * p.w +
          x;
        s[j] = ubin[asalPiksel(p.w, p.h, x, y, p.putar[i])];
      }
  });
  return s;
}
export function bacaPeta(p: Proyek, id?: string) {
  if (!id) return;
  const a = (p.meta?.peta as Record<string, PetaData>)?.[id];
  if (
    !a ||
    a.w * a.kolom !== p.w ||
    a.h * a.baris !== p.h ||
    a.isi?.length !== a.kolom * a.baris ||
    a.putar?.length !== a.isi.length ||
    !a.ubin?.length
  )
    return;
  return {
    ...a,
    otomatis: a.otomatis ?? a.isi.map(() => false),
    aturan: a.aturan ?? Array(256).fill(-1),
  };
}
export function salinPeta(p: PetaData): PetaData {
  return {
    ...p,
    isi: p.isi.slice(),
    putar: p.putar.slice(),
    otomatis: p.otomatis.slice(),
    aturan: p.aturan.slice(),
    ubin: p.ubin.slice(),
  };
}
// Ubin hasil rotasi disimpan sekali sebagai variasi agar indeks sama di semua mesin.
export function ratakan(p: PetaData) {
  const atlas = p.ubin.slice();
  const varian = new Map<number, number>();
  const isi = p.isi.map((n, i) => {
    const putar = p.putar[i];
    if (!putar || n < 0) return n;
    const k = n * 16 + putar;
    if (!varian.has(k)) {
      varian.set(k, atlas.length);
      atlas.push(
        p.ubin[n].map(
          (_, j) =>
            p.ubin[n][
              asalPiksel(p.w, p.h, j % p.w, Math.floor(j / p.w), putar)
            ],
        ),
      );
    }
    return varian.get(k)!;
  });
  return { isi, atlas };
}
