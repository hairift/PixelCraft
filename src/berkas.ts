import { bacaPeta } from "./dataPeta";
import { paketPeta } from "./arsipPeta";
import { paketRig } from "./arsipRig";
import { ase } from "./ase";
import type { Proyek } from "./model";
import { baca, baru, serial, lapisan, gambar, kanvas, piksel } from "./inti";
import { zipSync, unzipSync, strToU8 } from "fflate";
import { bukaPxp, tulisPxp } from "./pxp";
import { isTauri, invoke } from "@tauri-apps/api/core";

export async function unduh(nama: string, data: Uint8Array) {
  if (isTauri()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const tujuan = await save({ defaultPath: nama });
    if (!tujuan) throw Error("Dibatalkan / Cancelled");
    if (nama.endsWith(".pcraft")) {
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
  if (/\.pxp$/i.test(file.name)) return bukaPxp(new Uint8Array(data));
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
  const ext =
    format === "sheet"
      ? "png"
      : ["godot", "unity", "unreal", "aseprite-json", "rig", "map"].includes(
            format,
          )
        ? "zip"
        : format;
  return unduh(p.nama + "." + ext, await enkode(p, f, format));
}
export async function enkode(
  p: Proyek,
  f: number,
  format: string,
): Promise<Uint8Array> {
  const { w, h } = p;
  const kirim = (data: Uint8Array, _ext?: string) => data;
  if (format === "pxp") return tulisPxp(p);
  if (format === "pcraft") return strToU8(serial(p));
  if (
    format === "unity" ||
    format === "godot" ||
    format === "unreal" ||
    format === "aseprite-json"
  )
    return zipSync(await (await import("./mesin")).paketMesin(p, format));
  if (format === "rig") return paketRig(p);
  if (format === "map") {
    const data = p.lapis
      .map((l) => bacaPeta(p, l.id))
      .filter((v) => v !== undefined);
    if (!data.length) throw Error("Belum ada peta / No map");

    if (data.length === 1) return paketPeta(data[0]);
    const semua: Record<string, Uint8Array> = {};
    for (const [i, peta] of data.entries())
      for (const [file, b] of Object.entries(unzipSync(await paketPeta(peta))))
        semua["peta-" + (i + 1) + "/" + file] = b;
    return zipSync(semua);
  }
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
  return kirim(zipSync(paket, { mtime: new Date(2000, 0, 1) }), "zip");
}
