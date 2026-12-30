import {
  baru,
  lapisan,
  kanvas,
  gambar,
  piksel,
  baca,
  serial,
} from "../src/inti.ts";
import { biner } from "../src/berkas.ts";
import { jalankan } from "../src/aksi.ts";
function angka(v, maks = 4096, min = 1) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > maks)
    throw Error("Nilai di luar rentang " + v);
  return n;
}
function kanvasAman(w, h) {
  if (w * h > 33554432 || Math.max(w, h) > 16384)
    throw Error("Atlas terlalu besar");
  const ctx = kanvas(w, h);
  ctx.imageSmoothingEnabled = false;
  return ctx;
}
export function buat(o, nama) {
  const p = baru(
    o["--name"] || nama,
    angka(o["--width"]),
    angka(o["--height"]),
  );
  const n = angka(o["--frames"] ?? 1, 512),
    namaLapis = (o["--layers"] || "01").split(",");
  if (p.w * p.h * n * namaLapis.length > 33554432 || namaLapis.length > 128)
    throw Error("Proyek terlalu besar");
  p.lapis = namaLapis.map((k) => lapisan(k, p.w, p.h, n));
  p.durasi = Array(n).fill(Math.round(1000 / angka(o["--fps"] ?? 10, 240)));
  if (o["--palette"]) p.palet = o["--palette"].split(",");
  return baca(serial(p));
}
// Cari rentang baris lalu kolom yang tidak dipisahkan transparansi.
function rentang(n, ada) {
  const hasil = [];
  let awal = -1;
  for (let i = 0; i <= n; i++) {
    if (i < n && ada(i)) {
      if (awal < 0) awal = i;
    } else if (awal >= 0) {
      hasil.push([awal, i]);
      awal = -1;
    }
  }
  return hasil;
}
export function potong(p, o) {
  const mode = o["--mode"] ?? (o["--smart-slice"] ? "smart-slice" : "auto");
  if (mode === "auto") return p;
  if (!["grid", "smart-slice", "single"].includes(mode))
    throw Error("Mode tidak dikenal");
  const c = gambar(p, 0),
    ctx = c.getContext("2d"),
    kotak = [];
  let w = p.w,
    h = p.h;
  if (mode === "grid") {
    w = angka(o["--cell-w"], p.w);
    h = angka(o["--cell-h"], p.h);
    if (p.w % w || p.h % h || (p.w * p.h) / (w * h) > 512)
      throw Error("Kisi tidak pas atau terlalu banyak bingkai");
    for (let y = 0; y < p.h; y += h)
      for (let x = 0; x < p.w; x += w) kotak.push([x, y, w, h]);
  } else if (mode === "smart-slice") {
    const data = ctx.getImageData(0, 0, w, h).data;
    const baris = new Uint8Array(h);
    for (let i = 0; i < w * h; i++)
      if (data[i * 4 + 3]) baris[Math.floor(i / w)] = 1;
    for (const [a, b] of rentang(h, (y) => baris[y])) {
      const kolom = new Uint8Array(w);
      for (let y = a; y < b; y++)
        for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) kolom[x] = 1;
      for (const [l, r] of rentang(w, (x) => kolom[x])) {
        kotak.push([l, a, r - l, b - a]);
        if (kotak.length > 512) throw Error("Terlalu banyak bagian");
      }
    }
    w = Math.max(...kotak.map((a) => a[2]));
    h = Math.max(...kotak.map((a) => a[3]));
  } else kotak.push([0, 0, w, h]);
  if (!kotak.length || w * h * kotak.length > 33554432)
    throw Error("Ukuran potongan tidak valid");
  const q = baru(p.nama, w, h);
  q.palet = p.palet;
  q.durasi = kotak.map(() => p.durasi[0]);
  q.lapis[0].sel = kotak.map(([x, y, a, b]) => {
    const d = kanvas(w, h);
    d.drawImage(c, x, y, a, b, Math.floor((w - a) / 2), h - b, a, b);
    return piksel(d.getImageData(0, 0, w, h).data);
  });
  return q;
}
export async function pratinjau(p, f, o) {
  const daftar = o["--contact-sheet"] ? p.durasi.map((_, i) => i) : [f];
  const kolom = angka(
    o["--columns"] ?? Math.ceil(Math.sqrt(daftar.length)),
    512,
  );
  const skala = angka(o["--scale"] ?? 1, 16);
  const r = JSON.parse(o["--region"] || "{}");
  const x = angka(r.x ?? 0, p.w - 1, 0),
    y = angka(r.y ?? 0, p.h - 1, 0);
  const w = angka(r.w ?? r.width ?? p.w - x, p.w - x),
    h = angka(r.h ?? r.height ?? p.h - y, p.h - y);
  const d = kanvasAman(
    kolom * w * skala,
    Math.ceil(daftar.length / kolom) * h * skala,
  );
  d.scale(skala, skala);
  daftar.forEach((i, j) => {
    d.save();
    d.translate((j % kolom) * w, Math.floor(j / kolom) * h);
    d.beginPath();
    d.rect(0, 0, w, h);
    d.clip();
    const latar = o["--checker"];
    if (latar && latar !== "none")
      for (let a = 0; a < w; a += 4)
        for (let b = 0; b < h; b += 4) {
          const terang = (a + b) % 8 === 0;
          d.fillStyle =
            latar === "dark"
              ? terang
                ? "#303449"
                : "#242738"
              : terang
                ? "#eee"
                : "#ddd";
          d.fillRect(a, b, 4, 4);
        }
    const bayang = o["--onion-skin"];
    d.globalAlpha = 0.3;
    for (const [jenis, k] of [
      ["previous", i - 1],
      ["next", i + 1],
    ])
      if ((bayang === jenis || bayang === "both") && p.durasi[k])
        d.drawImage(gambar(p, k), -x, -y);
    d.globalAlpha = 1;
    const citra = gambar(p, i),
      k = citra.getContext("2d");
    if (o["--view"] === "silhouette") {
      k.globalCompositeOperation = "source-in";
      k.fillStyle = "#101626";
      k.fillRect(0, 0, p.w, p.h);
    }
    if (o["--view"] === "grayscale") d.filter = "grayscale(1)";
    d.drawImage(citra, -x, -y);
    d.filter = "none";
    d.lineWidth = 1 / skala;
    if (o["--grid"]) {
      d.fillStyle = "#7185a352";
      for (let a = 0; a < w; a++) d.fillRect(a, 0, d.lineWidth, h);
      for (let b = 0; b < h; b++) d.fillRect(0, b, w, d.lineWidth);
    }
    if (o["--overlays"])
      for (const t of p.meta?.["tanda" + i] ?? []) {
        d.strokeStyle = "#ff4050";
        d.strokeRect(t.x - x, t.y - y, t.w || 1, t.h || 1);
      }
    d.restore();
  });
  return biner(d.canvas);
}
export async function fon(p, o, tambah) {
  const huruf = [...new Set(o["--charset"] || "")];
  if (!huruf.length || huruf.length > p.durasi.length)
    throw Error("Sediakan satu bingkai per karakter");
  const jarak = angka(o["--spacing"] ?? 0, 128, 0),
    tepi = angka(o["--padding"] ?? 1, 128, 0);
  const kolom = Math.ceil(Math.sqrt(huruf.length)),
    w = p.w + 2 * tepi,
    h = p.h + 2 * tepi;
  const d = kanvasAman(kolom * w, Math.ceil(huruf.length / kolom) * h);
  const nama = (o["--name"] ?? p.nama).replace(/["\r\n]/g, "");
  const baris = [
    'info face="' + nama + '" size=' + p.h + " unicode=1",
    "common lineHeight=" +
      p.h +
      " base=" +
      p.h +
      " scaleW=" +
      d.canvas.width +
      " scaleH=" +
      d.canvas.height +
      " pages=1 packed=0",
    'page id=0 file="font.png"',
    "chars count=" + huruf.length,
  ];
  huruf.forEach((c, i) => {
    const x = (i % kolom) * w + tepi,
      y = Math.floor(i / kolom) * h + tepi;
    const sel = gambar(p, i),
      data = sel.getContext("2d").getImageData(0, 0, p.w, p.h).data;
    let awal = p.w,
      akhir = -1;
    for (let j = 0; j < p.w * p.h; j++)
      if (data[j * 4 + 3]) {
        awal = Math.min(awal, j % p.w);
        akhir = Math.max(akhir, j % p.w);
      }
    if (o["--monospace"] || akhir < 0) {
      awal = 0;
      akhir = p.w - 1;
    }
    const lebar = akhir - awal + 1;
    d.drawImage(sel, x, y);
    baris.push(
      "char id=" +
        c.codePointAt(0) +
        " x=" +
        (x + awal) +
        " y=" +
        y +
        " width=" +
        lebar +
        " height=" +
        p.h +
        " xoffset=0 yoffset=0 xadvance=" +
        (lebar + jarak) +
        " page=0 chnl=15",
    );
  });
  tambah("font.png", await biner(d.canvas));
  tambah("font.fnt", new TextEncoder().encode(baris.join("\n")));
}
export function seragam(p, o) {
  const n = angka(o["--size"] ?? Math.max(p.w, p.h));
  if (n * n * p.durasi.length > 33554432) throw Error("Terlalu banyak bingkai");
  const q = baru(p.nama, n, n),
    skala = n / Math.max(p.w, p.h);
  const w = Math.max(1, Math.round(p.w * skala)),
    h = Math.max(1, Math.round(p.h * skala));
  q.durasi = p.durasi;
  q.tag = p.tag;
  q.palet = o["--palette"]?.split(",") ?? p.palet;
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const palet = q.palet.map(rgb),
    cache = new Map();
  function cocok(c) {
    if (!c || (parseInt(c.slice(7) || "ff", 16) < 128 && !o["--no-snap-alpha"]))
      return "";
    const warna = c.slice(0, 7);
    if (!cache.has(warna)) {
      let kandidat = warna,
        min = Infinity;
      if (o["--palette"]) {
        const asal = rgb(warna);
        palet.forEach((a, i) => {
          const beda = a.reduce((s, v, j) => s + (v - asal[j]) ** 2, 0);
          if (beda < min) {
            min = beda;
            kandidat = q.palet[i].slice(0, 7);
          }
        });
      }
      cache.set(warna, kandidat);
    }
    return cache.get(warna) + (o["--no-snap-alpha"] ? c.slice(7) : "");
  }
  q.lapis[0].sel = q.durasi.map((_, i) => {
    const d = kanvasAman(n, n);
    d.drawImage(
      gambar(p, i),
      Math.floor((n - w) / 2),
      Math.floor((n - h) / 2),
      w,
      h,
    );
    return piksel(d.getImageData(0, 0, n, n).data).map(cocok);
  });
  const steps = [];
  if (o["--cleanup"])
    steps.push({ kind: "cleanup", maxIslandSize: angka(o["--cleanup"]) });
  if (o["--outline"])
    steps.push({
      kind: "outline",
      color: o["--outline"],
      mode: o["--sel-out"] ? "selOut" : "solid",
    });
  return steps.length ? jalankan(q, { steps }) : q;
}
