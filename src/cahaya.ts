import type { Proyek } from "./model";

export const kanalMaterial = [
  "normal",
  "spekular",
  "emisi",
  "tinggi",
  "oklusi",
  "kasar",
  "logam",
] as const;
export type Kanal = (typeof kanalMaterial)[number];
export type Mesin = "godot" | "unity" | "unreal" | "biasa";
export type Lampu = {
  jenis: "arah" | "titik";
  x: number;
  y: number;
  z: number;
  daya: number;
  jarak: number;
  warna: string;
  aktif: boolean;
};
export type MaterialPBR = {
  kanal: Record<Kanal, Record<number, string[]>>;
  lampu: Lampu[];
  sekitar: number;
  pijar: number;
  crt: number;
  negatifY: boolean;
  profil: "bulat" | "datar" | "sudut";
  lebar: number;
  kekuatan: number;
  ambang: number;
  relief: number;
  sumber: "kuas" | "tinggi" | "ceruk";
  berulang: boolean;
  kilau: number;
  halus: number;
  logam: number;
  warnaPijar: string[];
  hidup: Record<Kanal, boolean>;
};
export function lampuBaru(
  x = 0.25,
  y = 0.18,
  warna = "#fff7ed",
  daya = 2.1,
): Lampu {
  return {
    jenis: "titik",
    x,
    y,
    z: 0.52,
    daya,
    jarak: 1.2,
    warna,
    aktif: true,
  };
}
export function materialAwal(): MaterialPBR {
  return {
    kanal: {
      normal: {},
      spekular: {},
      emisi: {},
      tinggi: {},
      oklusi: {},
      kasar: {},
      logam: {},
    },
    hidup: {
      normal: true,
      spekular: true,
      emisi: true,
      tinggi: true,
      oklusi: true,
      kasar: true,
      logam: true,
    },
    lampu: [lampuBaru(), lampuBaru(0.89, 0.7, "#67daff", 1.5)],
    sekitar: 0.25,
    pijar: 0.35,
    crt: 0,
    negatifY: false,
    profil: "bulat",
    lebar: 4,
    kekuatan: 1.2,
    ambang: 1,
    relief: 4,
    sumber: "kuas",
    berulang: false,
    kilau: 0.32,
    halus: 0.48,
    logam: 0,
    warnaPijar: [],
  };
}
export function bacaMaterial(p: Proyek) {
  const asal = materialAwal(),
    nilai = p.meta?.material as MaterialPBR | undefined;
  if (!nilai || typeof nilai !== "object") return asal;
  const hasil = {
    ...asal,
    ...nilai,
    kanal: { ...asal.kanal, ...nilai.kanal },
    hidup: { ...asal.hidup, ...nilai.hidup },
  };
  hasil.lampu = Array.isArray(nilai.lampu)
    ? nilai.lampu.filter((v) => v && typeof v.warna === "string").slice(0, 16)
    : asal.lampu;
  if (!Array.isArray(hasil.warnaPijar)) hasil.warnaPijar = [];
  for (const k of kanalMaterial)
    if (!hasil.kanal[k] || typeof hasil.kanal[k] !== "object")
      hasil.kanal[k] = {};
  return hasil;
}
export function geserMaterial(
  p: Proyek,
  f: number,
  aksi: "baru" | "salin" | "hapus",
) {
  if (!p.meta?.material) return;
  const data = bacaMaterial(p);
  for (const k of kanalMaterial) {
    const sumber = data.kanal[k],
      hasil: Record<number, string[]> = {};
    for (const [i, v] of Object.entries(sumber)) {
      if (aksi === "hapus" && +i === f) continue;
      hasil[+i <= f ? +i : +i + (aksi === "hapus" ? -1 : 1)] = v;
    }
    if (aksi === "salin" && sumber[f]) hasil[f + 1] = sumber[f].slice();
    data.kanal[k] = hasil;
  }
  p.meta.material = data;
}
const jepit = (n: number) => Math.max(0, Math.min(1, n));
export const heksa = (n: number) =>
  Math.round(jepit(n) * 255)
    .toString(16)
    .padStart(2, "0");
export function arahWarna(x: number, y: number, z: number, negatifY = false) {
  const m = Math.hypot(x, y, z) || 1;
  return (
    "#" +
    heksa(0.5 + (0.5 * x) / m) +
    heksa(0.5 + ((0.5 * y) / m) * (negatifY ? -1 : 1)) +
    heksa(0.5 + (0.5 * z) / m)
  );
}
export function bacaArah(w: string, negatifY = false) {
  const n = parseInt(w.slice(1, 7), 16);
  return [
    ((n >> 16) - 128) / 127,
    ((((n >> 8) & 255) - 128) / 127) * (negatifY ? -1 : 1),
    ((n & 255) - 128) / 127,
  ];
}
export function cerminNormal(w: string, x: boolean, y: boolean, putar = 0) {
  const [a, b, c] = bacaArah(w);
  const u = x ? -a : a,
    v = y ? -b : b;
  return arahWarna(
    u * Math.cos(putar) - v * Math.sin(putar),
    u * Math.sin(putar) + v * Math.cos(putar),
    c,
  );
}
export function buatNormal(
  a: Uint8ClampedArray,
  w: number,
  h: number,
  m: MaterialPBR,
  f: number,
) {
  const jumlah = w * h,
    jarak = new Float32Array(jumlah),
    hasil = new Uint8ClampedArray(jumlah * 4);
  const sumber = m.sumber === "tinggi" && m.hidup.tinggi;
  const tinggi = m.kanal.tinggi[f];
  for (let i = 0; i < jumlah; i++) {
    if (a[i * 4 + 3] < m.ambang) continue;
    if (sumber) {
      const cat = tinggi?.[i];
      jarak[i] = cat
        ? parseInt(cat.slice(1, 3), 16) / 255
        : (0.2126 * a[i * 4] + 0.7152 * a[i * 4 + 1] + 0.0722 * a[i * 4 + 2]) /
          255;
    } else
      jarak[i] = Math.min(
        (i % w) + 1,
        w - (i % w),
        Math.floor(i / w) + 1,
        h - Math.floor(i / w),
      );
  }
  // Transformasi jarak dua lintasan membentuk relief pada tepi luar dan lubang alfa.
  if (!sumber) {
    for (const langkah of [1, -1]) {
      for (
        let i = langkah === 1 ? 0 : jumlah - 1;
        i >= 0 && i < jumlah;
        i += langkah
      ) {
        if (jarak[i] <= 1) continue;
        const atas = i - w * langkah;
        jarak[i] = Math.min(
          jarak[i],
          jarak[atas] + 1,
          jarak[i - langkah] + 1,
          jarak[atas + 1] + Math.SQRT2,
          jarak[atas - 1] + Math.SQRT2,
        );
      }
    }
    for (let i = 0; i < jumlah; i++) {
      const z = jepit(jarak[i] / Math.max(1, m.lebar));
      jarak[i] =
        (m.profil === "bulat"
          ? Math.sqrt(z * (2 - z))
          : m.profil === "datar"
            ? z * z * (3 - 2 * z)
            : z) * m.lebar;
    }
  }
  const skala = (sumber ? m.relief : m.kekuatan) * 0.5;
  for (let i = 0; i < jumlah; i++) {
    const k = i * 4;
    if (a[k + 3] < m.ambang) continue;
    const tepi = sumber && m.berulang;
    const kiri = i % w ? jarak[i - 1] : tepi ? jarak[i + w - 1] : 0;
    const kanan = i % w < w - 1 ? jarak[i + 1] : tepi ? jarak[i - w + 1] : 0;
    const atas = i >= w ? jarak[i - w] : tepi ? jarak[i + jumlah - w] : 0;
    const bawah =
      i < jumlah - w ? jarak[i + w] : tepi ? jarak[i - jumlah + w] : 0;
    const dx = (kiri - kanan) * skala,
      dy = (bawah - atas) * skala * (m.negatifY ? -1 : 1);
    const r = 127 / Math.hypot(dx, dy, 1);
    hasil[k] = 128 + dx * r;
    hasil[k + 1] = 128 + dy * r;
    hasil[k + 2] = 128 + r;
    hasil[k + 3] = 255;
  }
  return hasil;
}
export function normalBingkai(
  a: Uint8ClampedArray,
  w: number,
  h: number,
  m: MaterialPBR,
  f: number,
  isiKosong: boolean,
) {
  const hasil = buatNormal(a, w, h, m, f);
  return Array.from({ length: w * h }, (_, i) => {
    if (isiKosong && m.kanal.normal[f]?.[i]) return m.kanal.normal[f][i];
    const k = 4 * i;
    return hasil[k + 3]
      ? "#" +
          (0x1000000 + hasil[k] * 65536 + hasil[k + 1] * 256 + hasil[k + 2])
            .toString(16)
            .slice(1)
      : "";
  });
}
function kabur(sumber: Float32Array, w: number, h: number) {
  const temp = new Float32Array(sumber.length);
  for (const datar of [true, false]) {
    const a = datar ? sumber : temp,
      b = datar ? temp : sumber,
      langkah = datar ? 4 : 4 * w;
    for (let i = 0; i < w * h; i++) {
      const posisi = datar ? i % w : Math.floor(i / w),
        batas = datar ? w : h;
      for (let j = 4 * i; j < 4 * i + 4; j++) {
        b[j] =
          (a[j] * 6 +
            (posisi >= 1 ? a[j - langkah] * 4 : 0) +
            (posisi >= 2 ? a[j - 2 * langkah] : 0) +
            (posisi + 1 < batas ? a[j + langkah] * 4 : 0) +
            (posisi + 2 < batas ? a[j + 2 * langkah] : 0)) /
          16;
      }
    }
  }
}
const linier = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
export function terangi(
  a: Uint8ClampedArray,
  w: number,
  h: number,
  m: MaterialPBR,
  f: number,
  mesin: Mesin = "biasa",
) {
  const n = buatNormal(a, w, h, m, f),
    s = new Uint8ClampedArray(a.length),
    e = s.slice(),
    orm = s.slice(),
    bakar = s.slice();
  const warnaPijar = new Set(
    m.warnaPijar.map((v) => parseInt(v.slice(1, 7), 16)),
  );
  const pijar = m.pijar > 0 ? new Float32Array(a.length) : null;
  const lampu = m.lampu
    .filter((v) => v.aktif)
    .map((v) => {
      const rgb = parseInt(v.warna.slice(1), 16);
      return {
        ...v,
        rgb: [linier[rgb >> 16], linier[(rgb >> 8) & 255], linier[rgb & 255]],
      };
    });
  const kanal = (k: Kanal) => (m.hidup[k] ? m.kanal[k][f] : undefined);
  const normal = kanal("normal"),
    kilau = kanal("spekular"),
    emisi = kanal("emisi"),
    oklusi = kanal("oklusi"),
    logam = kanal("logam"),
    kasar = kanal("kasar");
  const sisi = Math.max(w, h),
    hasil = [0, 0, 0];
  for (let i = 0; i < w * h; i++) {
    const k = i * 4,
      alfa = a[k + 3],
      warna = normal?.[i];
    if (m.sumber === "kuas" && warna) {
      const rgb = parseInt(warna.slice(1, 7), 16);
      n[k] = rgb >> 16;
      n[k + 1] = (rgb >> 8) & 255;
      n[k + 2] = rgb & 255;
      n[k + 3] = 255;
    }
    if (!m.hidup.normal) n.set([128, 128, 255, alfa], k);
    const dx = n[k + 3] ? (n[k] - 128) / 127 : 0,
      dy = n[k + 3] ? ((n[k + 1] - 128) / 127) * (m.negatifY ? -1 : 1) : 0,
      dz = n[k + 3] ? Math.max(0, n[k + 2] - 128) / 127 : 1;
    if (n[k + 3] && mesin !== "biasa" && m.negatifY !== (mesin === "unreal"))
      n[k + 1] = 256 - n[k + 1];
    const cat = kilau?.[i];
    const intensitas = !m.hidup.spekular
      ? 0
      : cat
        ? parseInt(cat.slice(1, 3), 16) / 255
        : m.kilau;
    const halus = cat ? parseInt(cat.slice(3, 5), 16) / 255 : m.halus;
    const ef = emisi?.[i];
    const rgb = a[k] * 65536 + a[k + 1] * 256 + a[k + 2];
    const sinar = ef
      ? parseInt(ef.slice(1, 7), 16)
      : m.hidup.emisi && alfa && warnaPijar.has(rgb)
        ? rgb
        : 0;
    if (sinar) {
      e[k] = sinar >> 16;
      e[k + 1] = (sinar >> 8) & 255;
      e[k + 2] = sinar & 255;
      e[k + 3] = 255;
      if (pijar) {
        for (let j = 0; j < 3; j++) pijar[k + j] = e[k + j];
        pijar[k + 3] = 255;
      }
    }
    if (!alfa && !sinar) continue;
    const ao = oklusi?.[i] ? parseInt(oklusi[i].slice(1, 3), 16) / 255 : 1;
    const metal = logam?.[i]
      ? parseInt(logam[i].slice(1, 3), 16) / 255
      : m.logam;
    const rough = kasar?.[i]
      ? parseInt(kasar[i].slice(1, 3), 16) / 255
      : 1 - halus;
    orm[k] = ao * 255;
    orm[k + 1] = rough * 255;
    orm[k + 2] = metal * 255;
    orm[k + 3] = 255;
    s[k] = intensitas * 255;
    s[k + 1] = mesin === "godot" ? s[k] : halus * 255;
    s[k + 2] = mesin === "godot" ? s[k] : 0;
    s[k + 3] = mesin === "godot" ? halus * 255 : 255;
    for (let j = 0; j < 3; j++) hasil[j] = linier[a[k + j]] * m.sekitar * ao;
    const x = i % w,
      y = Math.floor(i / w);
    const kuadrat = Math.max(0.005, rough ** 4),
      kekasaran = (rough + 1) ** 2 / 8;
    // Distribusi GGX, visibilitas Smith-Schlick, Fresnel Schlick. Kamera ortografis menghadap +Z.
    for (const lamp of lampu) {
      const titik = lamp.jenis === "titik";
      let lx = ((lamp.x - (titik ? (x + 0.5) / w : 0.5)) * w) / sisi,
        ly = (((titik ? (y + 0.5) / h : 0.5) - lamp.y) * h) / sisi,
        lz = lamp.z;
      const r = Math.hypot(lx, ly, lz) || 1;
      lx /= r;
      ly /= r;
      lz /= r;
      const nl = jepit(dx * lx + dy * ly + dz * lz);
      if (!nl) continue;
      const tenaga =
        lamp.daya * nl * (titik ? 1 / (1 + (r / lamp.jarak) ** 2) : 1);
      const panjang = Math.sqrt(2 + 2 * lz),
        nh = jepit((nl + dz) / panjang);
      const d = kuadrat / (1 + (kuadrat - 1) * nh * nh) ** 2;
      const v =
        0.25 /
        ((nl * (1 - kekasaran) + kekasaran) *
          (dz * (1 - kekasaran) + kekasaran));
      const f5 = (1 - (1 + lz) / panjang) ** 5;
      for (let j = 0; j < 3; j++) {
        const dasar = linier[a[k + j]],
          f0 = 0.08 * intensitas * (1 - metal) + dasar * metal;
        const fresnel = f0 + (1 - f0) * f5;
        hasil[j] +=
          tenaga *
          lamp.rgb[j] *
          ((1 - fresnel) * (1 - metal) * dasar +
            (intensitas || metal ? d * v * fresnel : 0));
      }
    }
    for (let j = 0; j < 3; j++)
      bakar[k + j] = 255 * Math.pow(hasil[j] + linier[e[k + j]], 1 / 2.2);
    bakar[k + 3] = Math.max(alfa, e[k + 3]);
  }
  if (pijar) {
    kabur(pijar, w, h);
    kabur(pijar, w, h);
  }
  for (let i = 0; i < w * h; i++) {
    const k = 4 * i,
      baris = Math.floor(i / w);
    const alfa = pijar ? pijar[k + 3] * m.pijar : 0;
    for (let j = 0; j < 3; j++) {
      const kabut = pijar
        ? pijar[k + j] *
          (bakar[k + 3] ? m.pijar : 255 / Math.max(1, pijar[k + 3]))
        : 0;
      bakar[k + j] = (bakar[k + j] + kabut) * (baris % 2 ? 1 - m.crt : 1);
    }
    bakar[k + 3] = Math.max(bakar[k + 3], alfa);
  }
  return { n, s, e, orm, bakar };
}
