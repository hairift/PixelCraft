import { gambar, kanvas, lapisan, piksel } from "./inti";
import type { Proyek } from "./model";
export function bahan(p: Proyek, f: number, jenis: string, cahaya: number) {
  const { w, h } = p,
    d = kanvas(w, h);
  d.drawImage(gambar(p, f), 0, 0);
  const im = d.getImageData(0, 0, w, h),
    a = im.data;
  const tinggi = Float32Array.from(
    { length: w * h },
    (_, i) =>
      (a[i * 4] * 0.21 + a[i * 4 + 1] * 0.72 + a[i * 4 + 2] * 0.07) / 255,
  );
  for (let i = 0; i < w * h; i++) {
    const x = i % w,
      y = Math.floor(i / w),
      k = 4 * i;
    if (!a[k + 3]) continue;
    const dx = ((x ? tinggi[i - 1] : 0) - (x < w - 1 ? tinggi[i + 1] : 0)) * 2;
    const dy = ((y ? tinggi[i - w] : 0) - (y < h - 1 ? tinggi[i + w] : 0)) * 2;
    const m = Math.hypot(dx, dy, 1),
      s = tinggi[i],
      abu = s * 255;
    if (jenis === "Normal")
      a.set([127 + (127 * dx) / m, 127 - (127 * dy) / m, 128 + 127 / m], k);
    if (jenis === "Specular") a.set([abu * s, abu * s, abu * s], k);
    if (jenis === "Emission" && s < 0.72) a.set([0, 0, 0], k);
    if (jenis === "Grayscale") a.set([abu, abu, abu], k);
    if (jenis === "Deuteranopia") {
      const [r, g, b] = a.slice(k, k + 3);
      a.set(
        [
          0.367 * r + 0.861 * g - 0.228 * b,
          0.28 * r + 0.673 * g + 0.047 * b,
          -0.012 * r + 0.043 * g + 0.969 * b,
        ],
        k,
      );
    }
    if (jenis === "Light") {
      const u = (cahaya / 100 - x / w) * 3,
        v = (0.25 - y / h) * 3;
      const kilau = Math.max(
        0,
        (dx * u + dy * v + 1) / m / Math.hypot(u, v, 1),
      );
      for (let j = 0; j < 3; j++)
        a[k + j] = a[k + j] * (0.36 + kilau) + kilau ** 20 * 55 * s;
    }
  }
  d.putImageData(im, 0, 0);
  return d.canvas;
}

export function potongAtlas(p: Proyek, f: number, w: number, h: number) {
  const kolom = Math.floor(p.w / w),
    baris = Math.floor(p.h / h);
  if (
    !Number.isInteger(w) ||
    !Number.isInteger(h) ||
    !kolom ||
    !baris ||
    w < 1 ||
    h < 1 ||
    kolom * baris > 4096
  )
    throw Error("Ukuran / Size");
  const c = gambar(p, f).getContext("2d")!;
  const l = lapisan("Atlas", w, h, kolom * baris);
  l.sel = l.sel.map((_, i) =>
    piksel(
      c.getImageData((i % kolom) * w, Math.floor(i / kolom) * h, w, h).data,
    ),
  );
  Object.assign(p, {
    w,
    h,
    lapis: [l],
    durasi: l.sel.map(() => p.durasi[f]),
    tag: [],
    meta: {},
  });
}

export function ubin(p: Proyek, f: number, w: number, h: number) {
  const c = gambar(p, f).getContext("2d")!,
    atlas = kanvas(p.w, p.h),
    peta: number[] = [],
    indeks = new Map<string, number>();
  const kolom = Math.floor(p.w / w),
    baris = Math.floor(p.h / h);
  if (
    !Number.isInteger(w) ||
    !Number.isInteger(h) ||
    w < 1 ||
    h < 1 ||
    !kolom ||
    !baris
  )
    throw Error("Ukuran / Size");
  for (let i = 0; i < kolom * baris; i++) {
    const im = c.getImageData((i % kolom) * w, Math.floor(i / kolom) * h, w, h);
    const kode = im.data.join(",");
    if (!indeks.has(kode)) {
      const j = indeks.size;
      indeks.set(kode, j);
      atlas.putImageData(im, (j % kolom) * w, Math.floor(j / kolom) * h);
    }
    peta.push(indeks.get(kode)!);
  }
  return { atlas: atlas.canvas, peta, kolom, baris, w, h };
}
