import { bacaMaterial } from "./cahaya.ts";
import type { Proyek, Lapis } from "./model";
export type Langkah = Record<string, unknown>;
export type Makro = { nama: string; langkah: Langkah[] };
export const alat = [
  "outline",
  "cleanup",
  "autoTrim",
  "generateNormals",
  "syncAllProfiles",
  "setPixels",
  "drawLine",
  "drawRect",
  "drawEllipse",
  "drawGrid",
  "fill",
  "replaceColor",
  "clear",
  "flipX",
  "flipY",
  "translate",
  "grayscale",
  "invert",
  "addLayer",
  "duplicateLayer",
  "removeLayer",
  "setOpacity",
  "setVisible",
  "setOutline",
  "renameLayer",
  "addFrame",
  "duplicateFrame",
  "setDuration",
  "setPalette",
  "setSkin",
  "addTag",
  "setPivot",
  "addSocket",
  "addHitbox",
  "addHurtbox",
  "addEvent",
  "setNineSlice",
];
function objek(v: unknown): Langkah {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw Error("JSON");
  return v as Langkah;
}
function angka(v: unknown, a = 0, b = 4294967295) {
  if (typeof v !== "number" || !Number.isInteger(v) || v < a || v > b)
    throw Error("Nilai / value " + String(v) + " ∉ " + a + "…" + b);
  return v;
}
function nama(v: unknown) {
  if (typeof v !== "string" || !v.trim() || v.length > 100)
    throw Error("Nama / name");
  return v.trim();
}
function warna(v: unknown) {
  if (v === null || v === "") return "";
  if (typeof v !== "string" || !/^#?[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v))
    throw Error("Warna / color");
  return "#" + v.replace("#", "").toLowerCase();
}
export function daftarAksi(v: unknown): Makro[] {
  const o = Array.isArray(v) ? { ops: v } : objek(v);
  const semua = o.actions ?? o.aksi ?? [o];
  if (!Array.isArray(semua) || !semua.length || semua.length > 32)
    throw Error("1–32");
  const hasil = semua.map((x) => {
    const a = objek(x),
      langkah = a.langkah ?? a.steps ?? a.ops;
    if (
      !Array.isArray(langkah) ||
      !langkah.length ||
      langkah.length > (a.ops ? 8192 : 64)
    )
      throw Error("Langkah / steps");
    return {
      nama: nama(a.nama ?? a.name ?? "Agent"),
      langkah: langkah.map((v) => {
        const q = objek(v),
          kind = String(q.kind ?? q.op);
        if (!alat.includes(kind)) throw Error("Operasi / operation " + kind);
        return { ...q, kind };
      }),
    };
  });
  if (new Set(hasil.map((a) => a.nama)).size !== hasil.length)
    throw Error("Nama ganda / Duplicate names");
  return hasil;
}
function tetangga(i: number, w: number, h: number, diagonal = true) {
  const x = i % w,
    y = Math.floor(i / w),
    hasil: number[] = [];
  for (let b = -1; b <= 1; b++)
    for (let a = -1; a <= 1; a++) {
      if (
        (!a && !b) ||
        (!diagonal && a && b) ||
        x + a < 0 ||
        x + a >= w ||
        y + b < 0 ||
        y + b >= h
      )
        continue;
      hasil.push(i + b * w + a);
    }
  return hasil;
}
function bersih(s: string[], w: number, h: number, batas: number) {
  const dikunjungi = new Uint8Array(s.length);
  s.forEach((v, i) => {
    if (!v || dikunjungi[i]) return;
    dikunjungi[i] = 1;
    const pulau = [i];
    for (const j of pulau)
      for (const k of tetangga(j, w, h)) {
        if (s[k] && !dikunjungi[k]) {
          pulau.push(k);
          dikunjungi[k] = 1;
        }
      }
    if (pulau.length <= batas) for (const j of pulau) s[j] = "";
  });
}
const heks = (n: number) =>
  Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, "0");
function tepi(s: string[], w: number, h: number, a: Langkah) {
  const c = warna(a.color ?? "#081439"),
    dalam = !!a.inner,
    diagonal = a.connectivity === 8;
  const lapis = angka(a.thickness ?? 1, 1, 2),
    mask = s.slice();
  for (let j = 0; j < lapis; j++) {
    const awal = mask.slice();
    awal.forEach((v, i) => {
      if (!!v !== dalam) return;
      const sekitar = tetangga(i, w, h, diagonal);
      const k = sekitar.find((n) => !!awal[n] !== dalam);
      if (k === undefined && (!dalam || sekitar.length === (diagonal ? 8 : 4)))
        return;
      const asal = v || awal[k!];
      s[i] =
        a.mode === "selOut"
          ? "#" +
            [1, 3, 5]
              .map((b) => heks(parseInt(asal.slice(b, b + 2), 16) * 0.6))
              .join("") +
            asal.slice(7)
          : c;
      mask[i] = dalam ? "" : s[i];
    });
  }
}
function pangkas(p: Proyek, batas: number) {
  const { w, h } = p;
  let x = w,
    y = h,
    r = -1,
    b = -1;
  const semua = new Set(p.lapis.flatMap((l) => l.sel));
  for (const s of semua)
    s.forEach((v, i) => {
      if (v) {
        x = Math.min(x, i % w);
        y = Math.min(y, Math.floor(i / w));
        r = Math.max(r, i % w);
        b = Math.max(b, Math.floor(i / w));
      }
    });
  if (r < 0) return;
  x = Math.max(0, x - batas);
  y = Math.max(0, y - batas);
  p.w = Math.min(w, r + 1 + batas) - x;
  p.h = Math.min(h, b + 1 + batas) - y;
  if (
    p.meta?.peta &&
    Object.keys(p.meta.peta).length &&
    (p.w !== w || p.h !== h)
  )
    throw Error("Pisahkan peta ubin sebelum memangkas / Detach tilemap first");
  if (p.meta?.material) {
    const bahan = bacaMaterial({ ...p, w, h });
    for (const kanal of Object.values(bahan.kanal))
      for (const s of Object.values(kanal)) semua.add(s);
    p.meta.material = bahan;
  }
  for (const s of semua) {
    for (let j = 0; j < p.h; j++)
      for (let i = 0; i < p.w; i++) s[j * p.w + i] = s[(y + j) * w + x + i];
    s.length = p.w * p.h;
  }
  p.durasi.forEach((_, i) => {
    const daftar = p.meta?.["tanda" + i];
    if (Array.isArray(daftar))
      for (const a of daftar) {
        a.x -= x;
        a.y -= y;
      }
  });
}
function normal(p: Proyek, lebar: number) {
  const { w, h } = p;
  const sel = p.durasi.map((_, f) => {
    const tinggi = new Float32Array(w * h);
    for (const l of p.lapis)
      if (l.terlihat)
        l.sel[f].forEach((c, i) => {
          if (c) tinggi[i] = 1;
        });
    const nilai = (x: number, y: number) =>
      x >= 0 && x < w && y >= 0 && y < h ? tinggi[y * w + x] : 0;
    return Array.from(tinggi, (v, i) => {
      if (!v) return "";
      const x = i % w,
        y = Math.floor(i / w);
      let dx = 0,
        dy = 0;
      for (let k = 1; k <= lebar; k++) {
        dx += (nilai(x - k, y) - nilai(x + k, y)) / lebar;
        dy += (nilai(x, y + k) - nilai(x, y - k)) / lebar;
      }
      const k = 127 / Math.hypot(dx, dy, 1);
      return "#" + heks(128 + dx * k) + heks(128 + dy * k) + heks(128 + k);
    });
  });
  const bahan = bacaMaterial(p);
  bahan.kanal.normal = Object.fromEntries(sel.map((s, i) => [i, s.slice()]));
  bahan.hidup.normal = true;
  bahan.negatifY = false;
  p.meta = { ...p.meta, material: bahan };
  const l = p.lapis.find((l) => l.nama === "_n");
  if (l) {
    if (l.kunci) throw Error("_n");
    l.sel = sel;
  } else
    p.lapis.push({
      nama: "_n",
      terlihat: false,
      kunci: false,
      opasitas: 1,
      mode: "source-over",
      sel,
    });
}
function jalankanSatu(p: Proyek, a: Langkah, f: number, l: number) {
  const { w, h } = p,
    k = String(a.kind);
  const semua = new Set(p.lapis.filter((l) => !l.kunci).flatMap((l) => l.sel));
  if (k === "cleanup") {
    for (const s of semua) bersih(s, w, h, angka(a.maxIslandSize ?? 1));
    return;
  }
  if (k === "outline") {
    for (const s of semua) tepi(s, w, h, a);
    return;
  }
  if (k === "autoTrim") return pangkas(p, angka(a.margin ?? 0));
  if (k === "generateNormals") return normal(p, angka(a.bevel ?? 2, 1, 16));
  if (k === "setPalette") {
    if (!Array.isArray(a.colors) || !a.colors.length || a.colors.length > 4096)
      throw Error("Palet / palette");
    const palet = a.colors.map(warna);
    if (palet.includes("")) throw Error("RGB/A");
    p.palet = palet;
    return;
  }
  if (k === "setSkin") {
    p.meta = {
      ...p.meta,
      varianAktif: typeof a.name === "string" ? a.name : "",
    };
    return;
  }
  const frame = angka(a.frame ?? f, 0, p.durasi.length - 1);
  if (k === "addTag") {
    const mulai = angka(a.from ?? frame, 0, p.durasi.length - 1);
    (p.tag ??= []).push({
      nama: nama(a.name),
      mulai,
      akhir: angka(a.to ?? mulai, mulai, p.durasi.length - 1),
      arah:
        a.direction === "reverse"
          ? "balik"
          : a.direction === "pingpong"
            ? "pantul"
            : "maju",
    });
    return;
  }
  if (k === "setDuration") {
    p.durasi[frame] = angka(a.duration, 1, 60000);
    return;
  }
  if (k === "addFrame" || k === "duplicateFrame") {
    if (p.durasi.length >= 512) throw Error("512");
    p.durasi.push(angka(a.duration ?? p.durasi[frame], 1, 60000));
    for (const lap of p.lapis)
      lap.sel.push(
        k === "addFrame" ? Array(w * h).fill("") : lap.sel[frame].slice(),
      );
    if (k === "duplicateFrame" && p.meta) {
      const akhir = p.durasi.length - 1;
      for (const key of ["tanda", "urutan"])
        p.meta[key + akhir] = structuredClone(p.meta[key + frame]);
      if (p.meta.material) {
        const bahan = bacaMaterial(p);
        for (const kanal of Object.values(bahan.kanal))
          if (kanal[frame]) kanal[akhir] = kanal[frame].slice();
        p.meta.material = bahan;
      }
    }
    return;
  }
  const penanda: Record<string, string> = {
    setPivot: "Pivot",
    addSocket: "Socket",
    addHitbox: "Hitbox",
    addHurtbox: "Hurtbox",
    addEvent: "Event",
    setNineSlice: "9-slice",
  };
  if (penanda[k]) {
    const key = "tanda" + frame;
    const daftar = p.meta?.[key],
      jenis = penanda[k];
    const isi = Array.isArray(daftar)
      ? daftar.filter(
          (v) => v.jenis !== jenis || !["Pivot", "9-slice"].includes(jenis),
        )
      : [];
    isi.push({
      jenis,
      nama: nama(a.name ?? jenis),
      x: angka(a.x ?? 0, -w, w),
      y: angka(a.y ?? 0, -h, h),
      w: angka(a.w ?? 1, 0, w),
      h: angka(a.h ?? 1, 0, h),
      sudut: angka(a.angle ?? 0, -360, 360),
    });
    p.meta = { ...p.meta, [key]: isi };
    return;
  }
  if (k === "addLayer") {
    const lap: Lapis = {
      nama: nama(a.name),
      terlihat: true,
      kunci: false,
      opasitas: 1,
      mode: "source-over",
      sel: p.durasi.map(() => Array(w * h).fill("")),
    };
    p.lapis.push(lap);
    return;
  }
  const indeks =
    typeof a.layer === "string"
      ? p.lapis.findIndex((v) => v.nama === a.layer)
      : angka(
          a.layer ?? Math.min(l, p.lapis.length - 1),
          0,
          p.lapis.length - 1,
        );
  const lap = p.lapis[indeks];
  if (!lap) throw Error("Lapisan / layer");
  if (k === "setVisible") {
    lap.terlihat = !!a.visible;
    return;
  }
  if (lap.kunci) throw Error("Terkunci / locked " + lap.nama);
  if (k === "duplicateLayer") {
    p.lapis.push({
      ...structuredClone(lap),
      nama: nama(a.name ?? lap.nama + " +"),
    });
    return;
  }
  if (k === "removeLayer") {
    if (p.lapis.length < 2) throw Error("1");
    p.lapis.splice(indeks, 1);
    return;
  }
  if (k === "renameLayer") {
    lap.nama = nama(a.name);
    return;
  }
  if (k === "setOpacity") {
    lap.opasitas = angka(a.opacity, 0, 255) / 255;
    return;
  }
  if (k === "setOutline") {
    lap.garis = warna(a.color) || undefined;
    return;
  }
  const s = lap.sel[frame];
  function indeksPiksel(x: unknown, y: unknown) {
    return angka(y, 0, h - 1) * w + angka(x, 0, w - 1);
  }
  function titik(x: unknown, y: unknown, c: string) {
    const i = indeksPiksel(x, y);
    if (!lap.alfa || s[i]) s[i] = c;
  }
  if (k === "setPixels") {
    if (!Array.isArray(a.pixels) || a.pixels.length > 4194304)
      throw Error("pixels");
    for (const v of a.pixels) titik(v.x, v.y, warna(v.color));
    return;
  }
  if (k === "drawGrid") {
    if (!Array.isArray(a.rows) || a.rows.length > h) throw Error("rows");
    const kamus = objek(a.legend);
    a.rows.forEach((baris, j) => {
      if (typeof baris !== "string" || baris.length > w) throw Error("row");
      Array.from(baris).forEach((b, i) => {
        const c = kamus[b];
        if (c !== null)
          titik(angka(a.x ?? 0) + i, angka(a.y ?? 0) + j, warna(c));
      });
    });
    return;
  }
  if (k === "clear") {
    s.fill("");
    return;
  }
  if (k === "replaceColor") {
    const asal = warna(a.from),
      tujuan = warna(a.to);
    s.forEach((v, i) => {
      if (v.toLowerCase() === asal && (v || !lap.alfa)) s[i] = tujuan;
    });
    return;
  }
  if (k === "flipX" || k === "flipY" || k === "translate") {
    const salin = s.slice(),
      dx = angka(a.dx ?? 0, -w, w),
      dy = angka(a.dy ?? 0, -h, h);
    s.fill("");
    salin.forEach((v, i) => {
      const x = i % w,
        y = Math.floor(i / w);
      const u = k === "flipX" ? w - 1 - x : x + dx,
        b = k === "flipY" ? h - 1 - y : y + dy;
      if (u >= 0 && u < w && b >= 0 && b < h) s[b * w + u] = v;
    });
    return;
  }
  if (k === "grayscale" || k === "invert") {
    s.forEach((v, i) => {
      if (!v) return;
      const rgb = [1, 3, 5].map((n) => parseInt(v.slice(n, n + 2), 16));
      s[i] =
        "#" +
        (k === "invert"
          ? rgb.map((n) => heks(255 - n)).join("")
          : heks(0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]).repeat(
              3,
            )) +
        v.slice(7);
    });
    return;
  }
  const c = warna(a.color),
    x = angka(a.x ?? a.x0 ?? 0, 0, w - 1),
    y = angka(a.y ?? a.y0 ?? 0, 0, h - 1);
  if (k === "fill") {
    const i = y * w + x,
      asal = s[i];
    if (c === asal || (lap.alfa && !asal)) return;
    const antrian = [i];
    s[i] = c;
    for (const j of antrian)
      for (const n of tetangga(j, w, h, false))
        if (s[n] === asal) {
          s[n] = c;
          antrian.push(n);
        }
    return;
  }
  if (k === "drawLine") {
    const dx = angka(a.x1, 0, w - 1) - x,
      dy = angka(a.y1, 0, h - 1) - y,
      n = Math.max(Math.abs(dx), Math.abs(dy), 1);
    for (let i = 0; i <= n; i++)
      titik(x + Math.round((i * dx) / n), y + Math.round((i * dy) / n), c);
    return;
  }
  const lebar = angka(a.w ?? a.width, 1, w - x),
    tinggi = angka(a.h ?? a.height, 1, h - y);
  const dalam = (u: number, v: number) =>
    ((2 * u + 1 - lebar) / lebar) ** 2 + ((2 * v + 1 - tinggi) / tinggi) ** 2 <=
    1;
  for (let j = 0; j < tinggi; j++)
    for (let i = 0; i < lebar; i++) {
      if (
        k === "drawRect"
          ? a.filled || !i || !j || i === lebar - 1 || j === tinggi - 1
          : dalam(i, j) &&
            (a.filled ||
              !dalam(i - 1, j) ||
              !dalam(i + 1, j) ||
              !dalam(i, j - 1) ||
              !dalam(i, j + 1))
      )
        titik(x + i, y + j, c);
    }
}
export function jalankan(
  p: Proyek,
  v: unknown,
  f = 0,
  l = p.lapis.length - 1,
  sinkron?: (p: Proyek) => void,
) {
  const q = structuredClone(p),
    daftar = daftarAksi(v);
  if (daftar.length !== 1) throw Error("Pilih satu aksi / Choose one action");
  let beban = 0;
  daftar[0].langkah.forEach((a, i) => {
    try {
      const total = q.w * q.h * q.lapis.length * q.durasi.length;
      beban += ["outline", "cleanup", "generateNormals", "autoTrim"].includes(
        String(a.kind),
      )
        ? total
        : q.w * q.h;
      if (total > 33554432 || beban > 250000000 || q.lapis.length > 128)
        throw Error("Batas operasi / Operation limit");
      if (a.kind === "syncAllProfiles") {
        if (!sinkron) throw Error("Sinkronisasi / sync");
        sinkron(structuredClone(q));
      } else jalankanSatu(q, a, Math.min(f, q.durasi.length - 1), l);
    } catch (e) {
      throw Error("#" + (i + 1) + " " + String(e));
    }
  });
  return q;
}
