/** Koordinat memakai piksel asli dokumen, terlepas dari zoom layar. */
export type Titik = { x: number; y: number };
export type Wilayah = Set<number>;
export type Potongan = Titik & {
  w: number;
  h: number;
  isi: (string | undefined)[];
};
export const batas = (n: number, a: number, b: number) =>
  Math.min(b, Math.max(a, n));
export const nomor = (x: number, y: number, w: number, h: number) =>
  x < 0 || x >= w || y < 0 || y >= h ? -1 : y * w + x;

export function garis(
  a: Titik,
  b: Titik,
  tulis: (x: number, y: number) => void,
) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const n = Math.max(Math.abs(dx), Math.abs(dy), 1);
  for (let i = 0; i <= n; i++)
    tulis(Math.round(a.x + (dx * i) / n), Math.round(a.y + (dy * i) / n));
}

export function elips(
  a: Titik,
  b: Titik,
  penuh: boolean,
  tulis: (x: number, y: number) => void,
) {
  const cx = (a.x + b.x) / 2,
    cy = (a.y + b.y) / 2,
    rx = Math.abs(a.x - b.x) / 2,
    ry = Math.abs(a.y - b.y) / 2;
  if (!rx || !ry) return garis(a, b, tulis);
  for (let y = cy - ry; y <= cy + ry; y++) {
    const dx = rx * Math.sqrt(1 - ((y - cy) / ry) ** 2);
    const kiri = Math.round(cx - dx),
      kanan = Math.round(cx + dx);
    if (penuh) for (let x = kiri; x <= kanan; x++) tulis(x, y);
    else {
      tulis(kiri, y);
      tulis(kanan, y);
    }
  }
  if (!penuh)
    for (let x = cx - rx; x <= cx + rx; x++) {
      const dy = ry * Math.sqrt(1 - ((x - cx) / rx) ** 2);
      tulis(x, Math.round(cy - dy));
      tulis(x, Math.round(cy + dy));
    }
}

export function poligon(jalur: Titik[], w: number, h: number) {
  const area: Wilayah = new Set();
  const isi = (x: number, y: number) => {
    const i = nomor(x, y, w, h);
    if (i >= 0) area.add(i);
  };
  const potong = Array.from({ length: h }, () => [] as number[]);
  jalur.forEach((a, k) => {
    const b = jalur[(k + 1) % jalur.length];
    garis(a, b, isi);
    for (let y = Math.min(a.y, b.y); y < Math.max(a.y, b.y); y++)
      potong[y].push(a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y));
  });
  potong.forEach((baris, y) => {
    baris.sort((a, b) => a - b);
    for (let k = 1; k < baris.length; k += 2)
      for (let x = Math.ceil(baris[k - 1]); x <= baris[k]; x++) isi(x, y);
  });
  return area;
}

export function kanal(s: string) {
  return s
    ? [1, 3, 5, 7].map((i) => parseInt(s.slice(i, i + 2) || "ff", 16))
    : [0, 0, 0, 0];
}
export const heksa = (nilai: number[]) =>
  "#" +
  nilai
    .map((x) => batas(Math.round(x), 0, 255).toString(16).padStart(2, "0"))
    .join("")
    .replace(/^(.{6})ff$/, "$1");
export function campur(a: string, b: string, k: number) {
  const akhir = kanal(b);
  return heksa(kanal(a).map((n, i) => n + (akhir[i] - n) * batas(k, 0, 1)));
}
export function bacaPiksel(kanvas: HTMLCanvasElement) {
  const { width, height } = kanvas;
  const data = kanvas.getContext("2d")!.getImageData(0, 0, width, height).data;
  return Array.from({ length: width * height }, (_, i) =>
    data[i * 4 + 3] ? heksa(Array.from(data.subarray(i * 4, i * 4 + 4))) : "",
  );
}

export function ubahTepi(asal: Wilayah, w: number, h: number, langkah: number) {
  let hasil = asal;
  for (let k = 0; k < Math.abs(langkah); k++) {
    const baru: Wilayah = new Set();
    for (const i of hasil) {
      const dekat = [
        i % w ? i - 1 : -1,
        (i + 1) % w ? i + 1 : -1,
        i - w,
        i + w,
      ];
      if (langkah > 0) {
        baru.add(i);
        for (const j of dekat) if (j >= 0 && j < w * h) baru.add(j);
      } else if (dekat.every((j) => hasil.has(j))) baru.add(i);
    }
    hasil = baru;
  }
  return hasil;
}

/** Tandai celah sementara supaya pengisian tidak bocor, tanpa mengubah garis asli. */
export function banjir(
  sumber: string[],
  w: number,
  h: number,
  awal: number,
  toleransi: number,
  diagonal: boolean,
  tutup: boolean,
  tepi: number,
) {
  const antre = [awal],
    area: Wilayah = new Set(),
    sudah = new Uint8Array(w * h);
  const asal = kanal(sumber[awal]);
  const cocok = new Map<string, boolean>();
  while (antre.length) {
    const i = antre.pop()!;
    if (sudah[i]) continue;
    sudah[i] = 1;
    const s = sumber[i];
    if (!cocok.has(s))
      cocok.set(
        s,
        kanal(s).every((n, k) => Math.abs(n - asal[k]) <= toleransi),
      );
    if (!cocok.get(s)) continue;
    const x = i % w,
      y = Math.floor(i / w);
    const sekat = (a: number, b: number) =>
      sumber[a] && sumber[a] !== s && sumber[a] === sumber[b];
    if (
      tutup &&
      i !== awal &&
      ((x && x < w - 1 && sekat(i - 1, i + 1)) ||
        (y && y < h - 1 && sekat(i - w, i + w)))
    )
      continue;
    area.add(i);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!diagonal && dx && dy) continue;
        const j = nomor(x + dx, y + dy, w, h);
        if (j >= 0 && !sudah[j]) antre.push(j);
      }
  }
  return ubahTepi(area, w, h, tepi);
}

export function potong(
  sel: string[],
  w: number,
  h: number,
  pilihan: Wilayah | null,
): Potongan {
  let kiri = w,
    kanan = -1,
    atas = h,
    bawah = -1;
  if (pilihan?.size) {
    for (const i of pilihan) {
      const x = i % w,
        y = Math.floor(i / w);
      kiri = Math.min(kiri, x);
      kanan = Math.max(kanan, x);
      atas = Math.min(atas, y);
      bawah = Math.max(bawah, y);
    }
  } else return { x: 0, y: 0, w, h, isi: sel.slice() };
  const lebar = kanan - kiri + 1,
    tinggi = bawah - atas + 1;
  const isi = Array<string | undefined>(lebar * tinggi);
  for (const i of pilihan)
    isi[(Math.floor(i / w) - atas) * lebar + (i % w) - kiri] = sel[i];
  return { x: kiri, y: atas, w: lebar, h: tinggi, isi };
}

export function tempel(
  sel: string[],
  w: number,
  h: number,
  objek: Potongan,
  x: number,
  y: number,
  lebar = objek.w,
  tinggi = objek.h,
  sudut = 0,
  balikX = false,
  balikY = false,
) {
  const area: Wilayah = new Set(),
    rad = (sudut * Math.PI) / 180,
    cos = Math.cos(rad),
    sin = Math.sin(rad);
  const cx = x + lebar / 2,
    cy = y + tinggi / 2;
  const rx = Math.ceil((Math.abs(cos) * lebar + Math.abs(sin) * tinggi) / 2);
  const ry = Math.ceil((Math.abs(sin) * lebar + Math.abs(cos) * tinggi) / 2);
  for (
    let j = Math.max(0, Math.floor(cy - ry));
    j < Math.min(h, cy + ry);
    j++
  ) {
    for (
      let i = Math.max(0, Math.floor(cx - rx));
      i < Math.min(w, cx + rx);
      i++
    ) {
      const dx = i + 0.5 - cx,
        dy = j + 0.5 - cy;
      const u = Math.floor(
        (0.5 + ((dx * cos + dy * sin) / lebar) * (balikX ? -1 : 1)) * objek.w,
      );
      const v = Math.floor(
        (0.5 + ((dy * cos - dx * sin) / tinggi) * (balikY ? -1 : 1)) * objek.h,
      );
      const s = objek.isi[nomor(u, v, objek.w, objek.h)];
      if (s === undefined) continue;
      area.add(j * w + i);
      if (s) sel[j * w + i] = s;
    }
  }
  return area;
}
