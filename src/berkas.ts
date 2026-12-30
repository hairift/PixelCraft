import type { Proyek } from "./model";
import { baca, baru, serial, lapisan, gambar, kanvas, piksel } from "./inti";
import { zipSync, strToU8, unzlibSync } from "fflate";
import { isTauri } from "@tauri-apps/api/core";

export async function unduh(nama: string, data: Uint8Array) {
  if (isTauri()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const tujuan = await save({ defaultPath: nama });
    if (!tujuan) throw Error("Dibatalkan / Cancelled");
    if (nama.endsWith(".pcraft")) {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("tulis_proyek", {
        tujuan,
        isi: new TextDecoder().decode(data),
      });
      return;
    }
    const { writeFile } = await import("@tauri-apps/plugin-fs");
    await writeFile(tujuan, data);
  } else {
    const a = document.createElement("a");
    a.download = nama;
    a.href = URL.createObjectURL(new Blob([new Uint8Array(data)]));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
}
export async function simpan(p: Proyek) {
  await unduh(p.nama + ".pcraft", strToU8(serial(p)));
}

function cek(w: number, h: number, n: number) {
  if (w * h * n > 16777216 || !w || !h || !n || n > 4096)
    throw Error("Ukuran melebihi batas / Too large");
}
export async function buka(file: File) {
  const nama = file.name.replace(/\.[^.]+$/, "");
  if (file.size > 128 * 1024 * 1024) throw Error("Batas 128 MiB");
  if (/\.(pcraft|json)$/i.test(file.name)) return baca(await file.text());
  const data = await file.arrayBuffer();
  if (/\.ase(prite)?$/i.test(file.name)) return ase(data, nama);
  if (/\.psd$/i.test(file.name)) {
    const { readPsd } = await import("ag-psd");
    const psd = readPsd(data, { skipThumbnail: true });
    const p = baru(nama, psd.width, psd.height);
    const daftar = psd.children?.filter((l) => l.canvas) ?? [];
    if (!daftar.length && psd.canvas) daftar.push({ canvas: psd.canvas });
    if (!daftar.length) throw Error("PSD");
    p.lapis = daftar.map((d) => {
      const l = lapisan(d.name || nama, p.w, p.h, 1),
        c = kanvas(p.w, p.h);
      c.drawImage(d.canvas!, d.left ?? 0, d.top ?? 0);
      l.sel[0] = piksel(c.getImageData(0, 0, p.w, p.h).data);
      l.terlihat = !d.hidden;
      l.opasitas = d.opacity ?? 1;
      return l;
    });
    return p;
  }
  if (/\.gif$/i.test(file.name)) {
    const { parseGIF, decompressFrames } = await import("gifuct-js");
    const gif = parseGIF(data),
      { width: w, height: h } = gif.lsd;
    cek(w, h, gif.frames.length);
    const p = baru(nama, w, h),
      c = kanvas(w, h),
      bingkai = decompressFrames(gif, true);
    if (!bingkai.length) throw Error("GIF");
    p.durasi = bingkai.map((b) => b.delay || 100);
    p.lapis[0].sel = bingkai.map((b) => {
      const { left, top, width, height } = b.dims;
      const awal = c.getImageData(0, 0, w, h),
        d = kanvas(width, height);
      d.putImageData(
        new ImageData(new Uint8ClampedArray(b.patch), width, height),
        0,
        0,
      );
      c.drawImage(d.canvas, left, top);
      const s = piksel(c.getImageData(0, 0, w, h).data);
      if (b.disposalType === 2) c.clearRect(left, top, width, height);
      if (b.disposalType === 3) c.putImageData(awal, 0, 0);
      return s;
    });
    return p;
  }
  const im = await createImageBitmap(file),
    p = baru(nama, im.width, im.height),
    c = kanvas(p.w, p.h);
  c.drawImage(im, 0, 0);
  im.close();
  p.lapis[0].sel[0] = piksel(c.getImageData(0, 0, p.w, p.h).data);
  return p;
}

// Baca potongan lapisan, sel mentah, terkompresi dan tertaut Aseprite RGBA.
function ase(data: ArrayBuffer, nama: string) {
  const v = new DataView(data),
    u = (i: number) => v.getUint16(i, true),
    besar = (i: number) => v.getUint32(i, true);
  if (u(4) !== 0xa5e0 || u(12) !== 32) throw Error("Aseprite RGBA 32-bit");
  const n = u(6),
    w = u(8),
    h = u(10);
  cek(w, h, n);
  const p = baru(nama, w, h);
  p.lapis = [];
  p.durasi = [];
  let a = 128;
  for (let f = 0; f < n; f++) {
    const ujung = a + besar(a);
    if (u(a + 4) !== 0xf1fa || ujung > data.byteLength) throw Error("ASE");
    p.durasi.push(u(a + 8) || 100);
    let b = a + 16;
    while (b < ujung) {
      const akhir = b + besar(b),
        jenis = u(b + 4),
        i = b + 6;
      if (akhir > ujung || akhir <= i) throw Error("ASE");
      if (jenis === 0x2004) {
        cek(w, h, n * (p.lapis.length + 1));
        const l = lapisan(
          new TextDecoder().decode(new Uint8Array(data, i + 18, u(i + 16))),
          w,
          h,
          n,
        );
        l.terlihat = !!(u(i) & 1);
        l.opasitas = v.getUint8(i + 12) / 255;
        p.lapis.push(l);
      } else if (jenis === 0x2005) {
        const l = p.lapis[u(i)],
          x = v.getInt16(i + 2, true),
          y = v.getInt16(i + 4, true),
          tipe = u(i + 7);
        if (tipe === 1 && u(i + 16) < f) l.sel[f] = l.sel[u(i + 16)];
        if (tipe === 0 || tipe === 2) {
          const cw = u(i + 16),
            ch = u(i + 18);
          cek(cw, ch, 1);
          const mentah = new Uint8Array(data, i + 20, akhir - i - 20);
          const s = piksel(
            tipe === 2
              ? unzlibSync(mentah, { out: new Uint8Array(cw * ch * 4) })
              : mentah,
          );
          s.forEach((nilai, j) => {
            const kol = x + (j % cw),
              bar = y + Math.floor(j / cw);
            if (kol >= 0 && kol < w && bar >= 0 && bar < h)
              l.sel[f][bar * w + kol] = nilai;
          });
        }
      }
      b = akhir;
    }
    a = ujung;
  }
  if (!p.lapis.length) throw Error("ASE");
  return p;
}
export async function biner(c: HTMLCanvasElement, tipe = "image/png") {
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, tipe, 1));
  if (!blob || blob.type !== tipe) throw Error(tipe);
  return new Uint8Array(await blob.arrayBuffer());
}
function gabung(...blok: Uint8Array[]) {
  const hasil = new Uint8Array(blok.reduce((n, b) => n + b.length, 0));
  let i = 0;
  for (const b of blok) {
    hasil.set(b, i);
    i += b.length;
  }
  return hasil;
}
function angka(n: number, k = 4) {
  return Uint8Array.from({ length: k }, (_, i) => n >>> (8 * i));
}
function blok(nama: string, data: Uint8Array) {
  return gabung(
    strToU8(nama),
    angka(data.length),
    data,
    new Uint8Array(data.length % 2),
  );
}
async function webp(p: Proyek, semua: HTMLCanvasElement[]) {
  const daftar = [
    blok("VP8X", gabung(angka(18), angka(p.w - 1, 3), angka(p.h - 1, 3))),
    blok("ANIM", angka(0, 6)),
  ];
  for (const [i, c] of semua.entries()) {
    const data = await biner(c, "image/webp");
    const isi = [];
    for (let j = 12; j < data.length;) {
      const n = new DataView(data.buffer).getUint32(j + 4, true),
        akhir = j + 8 + n + (n % 2);
      if (
        ["ALPH", "VP8 ", "VP8L"].includes(
          new TextDecoder().decode(data.slice(j, j + 4)),
        )
      )
        isi.push(data.slice(j, akhir));
      j = akhir;
    }
    daftar.push(
      blok(
        "ANMF",
        gabung(
          angka(0, 6),
          angka(p.w - 1, 3),
          angka(p.h - 1, 3),
          angka(p.durasi[i], 3),
          angka(2, 1),
          ...isi,
        ),
      ),
    );
  }
  return blok("RIFF", gabung(strToU8("WEBP"), ...daftar));
}
export async function ekspor(p: Proyek, f: number, format: string) {
  const { w, h, nama } = p;
  const kirim = (data: Uint8Array, ext = format) =>
    unduh(nama + "." + ext, data);
  if (format === "json") return kirim(strToU8(serial(p)));
  if (format === "png") return kirim(await biner(gambar(p, f)));
  if (format === "svg") {
    const url = gambar(p, f).toDataURL();
    return kirim(
      strToU8(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><image style="image-rendering:pixelated" width="${w}" height="${h}" href="${url}"/></svg>`,
      ),
    );
  }
  const semua = p.durasi.map((_, i) => gambar(p, i));
  if (format === "webp") return kirim(await webp(p, semua));
  const rgba = () =>
    semua.map((c) => c.getContext("2d")!.getImageData(0, 0, w, h).data);
  if (format === "apng") {
    const { default: png } = await import("upng-js");
    return kirim(
      new Uint8Array(
        png.encode(
          rgba().map((d) => d.buffer),
          w,
          h,
          0,
          p.durasi,
        ),
      ),
    );
  }
  if (format === "gif") {
    const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
    const gif = GIFEncoder();
    rgba().forEach((d, i) => {
      const palette = quantize(d, 256, {
        format: "rgba4444",
        oneBitAlpha: true,
      });
      const indeks = palette.findIndex((v: number[]) => !v[3]);
      gif.writeFrame(applyPalette(d, palette, "rgba4444"), w, h, {
        palette,
        delay: p.durasi[i],
        transparent: indeks >= 0,
        transparentIndex: Math.max(0, indeks),
        dispose: 2,
      });
    });
    gif.finish();
    return kirim(gif.bytes());
  }
  const kolom = Math.ceil(Math.sqrt(semua.length)),
    atlas = kanvas(w * kolom, h * Math.ceil(semua.length / kolom));
  const frames = semua.map((c, i) => {
    const x = (i % kolom) * w,
      y = Math.floor(i / kolom) * h;
    atlas.drawImage(c, x, y);
    return {
      filename: String(i),
      frame: { x, y, w, h },
      duration: p.durasi[i],
    };
  });
  if (format === "sheet") return kirim(await biner(atlas.canvas), "png");
  const paket: Record<string, Uint8Array> = {
    "atlas.png": await biner(atlas.canvas),
    "atlas.json": strToU8(
      JSON.stringify(
        {
          frames,
          meta: { image: "atlas.png", frameTags: p.tag, custom: p.meta },
        },
        null,
        2,
      ),
    ),
  };
  for (const [i, c] of semua.entries())
    paket["png/" + String(i).padStart(4, "0") + ".png"] = await biner(c);
  return kirim(zipSync(paket), "zip");
}
