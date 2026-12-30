import { bacaVarian } from "./palet";
import type { Proyek } from "./model";
import { kanvas, gambar } from "./inti";
import { petaMaterial } from "./petaMaterial";
import { penanda, dataRig } from "./dataRig";
import { strToU8 } from "fflate";
import { biner } from "./berkas";
import gd from "../plugins/Godot/PemutarPixelCraft.gd?raw";
import cs from "../plugins/Unity/PemutarPixelCraft.cs?raw";
import editor from "../plugins/Unity/Editor/ImporPixelCraft.cs?raw";

export function klip(p: Proyek) {
  const hasil = [
    { name: "default", indices: p.durasi.map((_, i) => i), loop: true },
  ];
  for (const a of p.tag ?? []) {
    let indices = hasil[0].indices.slice(Math.max(0, a.mulai), a.akhir + 1);
    if (!indices.length) continue;
    if (a.arah === "balik") indices.reverse();
    if (a.arah === "pantul")
      indices = indices.concat(indices.slice(1, -1).reverse());
    let name = a.nama || "klip";
    while (hasil.some((k) => k.name === name)) name += "_";
    hasil.push({ name, indices, loop: a.ulang ?? true });
  }
  return hasil;
}
const adegan = `[gd_scene load_steps=7 format=3]

[ext_resource type="Script" path="PemutarPixelCraft.gd" id="1"]
[ext_resource type="Texture2D" path="atlas.png" id="2"]
[ext_resource type="JSON" path="atlas.json" id="3"]
[ext_resource type="Texture2D" path="normal.png" id="4"]
[ext_resource type="Texture2D" path="spekular.png" id="5"]
[ext_resource type="Texture2D" path="emisi.png" id="6"]

[node name="PixelCraft" type="AnimatedSprite2D"]
script = ExtResource("1")
tekstur = ExtResource("2")
data = ExtResource("3")
normal = ExtResource("4")
spekular = ExtResource("5")
emisi = ExtResource("6")
`;
export async function paketMesin(
  p: Proyek,
  mesin: "unity" | "godot" | "unreal" | "aseprite-json",
  opsi: {
    trim?: boolean;
    dedup?: boolean;
    ekstra?: number;
    susunan?: string;
  } = {},
) {
  const { w, h } = p,
    tepi = opsi.ekstra ?? 0;
  const daftar = ["atlas", "normal", "spekular", "emisi", "orm"];
  const sumber: HTMLCanvasElement[][] = [],
    unik = new Map<string, number>();
  const lokasi = p.durasi.map((_, f) => {
    const { n, s, e, orm } = petaMaterial(
      p,
      f,
      mesin === "aseprite-json" ? "biasa" : mesin,
    );
    const c = [gambar(p, f), n, s, e, orm];
    if (opsi.dedup) {
      const id = c.map((a) => a.toDataURL()).join("|");
      if (unik.has(id)) return unik.get(id)!;
      unik.set(id, sumber.length);
    }
    sumber.push(c);
    return sumber.length - 1;
  });
  const kolom = Math.ceil(Math.sqrt(sumber.length)),
    baris = Math.ceil(sumber.length / kolom);
  // Potong batas global agar pivot dan titik kontak setiap bingkai tetap selaras.
  let kiri = 0,
    atas = 0,
    lebar = w,
    tinggi = h;
  if (opsi.trim) {
    let x0 = w,
      y0 = h,
      x1 = -1,
      y1 = -1;
    for (const [c] of sumber) {
      const data = c.getContext("2d")!.getImageData(0, 0, w, h).data;
      for (let i = 0; i < w * h; i++)
        if (data[4 * i + 3]) {
          const x = i % w,
            y = Math.floor(i / w);
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
    }
    if (x1 >= 0) {
      kiri = x0;
      atas = y0;
      lebar = x1 - x0 + 1;
      tinggi = y1 - y0 + 1;
    }
  }
  const cw = lebar + 2 * tepi,
    ch = tinggi + 2 * tepi;
  if (
    cw * kolom > 16384 ||
    ch * baris > 16384 ||
    cw * ch * kolom * baris > 16777216
  )
    throw Error("Atlas terlalu besar / Atlas too large");
  const peta = daftar.map(() => kanvas(cw * kolom, ch * baris));
  sumber.forEach((maps, i) =>
    maps.forEach((c, j) => {
      const x = (i % kolom) * cw + tepi,
        y = Math.floor(i / kolom) * ch + tepi,
        k = peta[j];
      k.imageSmoothingEnabled = false;
      k.drawImage(c, kiri, atas, lebar, tinggi, x, y, lebar, tinggi);
      if (tepi) {
        for (const [asal, tujuan] of [
          [kiri, x - tepi],
          [kiri + lebar - 1, x + lebar],
        ])
          k.drawImage(c, asal, atas, 1, tinggi, tujuan, y, tepi, tinggi);
        for (const [asal, tujuan] of [
          [y, y - tepi],
          [y + tinggi - 1, y + tinggi],
        ])
          k.drawImage(
            k.canvas,
            x - tepi,
            asal,
            cw,
            1,
            x - tepi,
            tujuan,
            cw,
            tepi,
          );
      }
    }),
  );
  const frames = p.durasi.map((duration, f) => {
    const i = lokasi[f],
      x = (i % kolom) * cw + tepi,
      y = Math.floor(i / kolom) * ch + tepi;
    const markers = penanda(p, f).map((a) => ({
      ...a,
      x: a.x - kiri,
      y: a.y - atas,
    }));
    if (opsi.trim && !markers.some((a) => a.jenis === "Pivot"))
      markers.push({
        jenis: "Pivot",
        nama: "Pivot",
        x: w / 2 - kiri,
        y: h / 2 - atas,
        w: 1,
        h: 1,
        sudut: 0,
      });
    return {
      duration,
      frame: { x, y, w: lebar, h: tinggi },
      markers,
      asal: { kiri, atas, w, h },
    };
  });
  const hasil: Record<string, Uint8Array> = {
    "atlas.json": strToU8(
      JSON.stringify({ frames, clips: klip(p), rig: dataRig(p) }, null, 2),
    ),
  };
  for (let i = 0; i < daftar.length; i++)
    hasil[daftar[i] + ".png"] = await biner(peta[i].canvas);
  const varian = bacaVarian(p).filter((a) => a.warna.length === p.palet.length);
  if (varian.length && p.palet.length) {
    const lut = kanvas(p.palet.length, varian.length + 1);
    [p.palet, ...varian.map((a) => a.warna)].forEach((baris, y) =>
      baris.forEach((warna, x) => {
        lut.fillStyle = warna;
        lut.fillRect(x, y, 1, 1);
      }),
    );
    hasil["lut.png"] = await biner(lut.canvas);
    hasil["lut.json"] = strToU8(
      JSON.stringify({ baris: ["asal", ...varian.map((a) => a.nama)] }),
    );
  }
  if (mesin === "unreal" || mesin === "aseprite-json") {
    const daftar = frames.map(({ duration, frame }, i) => ({
      filename: "sprite_" + String(i).padStart(4, "0"),
      frame,
      rotated: false,
      trimmed: lebar !== w || tinggi !== h,
      spriteSourceSize: { x: kiri, y: atas, w: lebar, h: tinggi },
      sourceSize: { w, h },
      duration,
    }));
    const hash = Object.fromEntries(
      daftar.map(({ filename, ...isi }) => [filename, isi]),
    );
    const frameTags =
      p.tag?.map((t) => ({
        name: t.nama,
        from: t.mulai,
        to: t.akhir,
        direction:
          t.arah === "pantul"
            ? "pingpong"
            : t.arah === "balik"
              ? "reverse"
              : "forward",
      })) ?? [];
    const meta = {
      app: "PixelCraft",
      version: "0.2.0",
      format: "RGBA8888",
      image: "atlas.png",
      size: { w: peta[0].canvas.width, h: peta[0].canvas.height },
      scale: "1",
      frameTags,
    };
    hasil[mesin === "unreal" ? "atlas.paper2dsprites" : "aseprite.json"] =
      strToU8(
        JSON.stringify(
          {
            frames:
              mesin === "unreal" || opsi.susunan === "array" ? daftar : hash,
            meta,
          },
          null,
          2,
        ),
      );
    return hasil;
  }
  if (mesin === "godot") {
    const bagian = frames.map(
      ({ frame: r }, i) =>
        '[sub_resource type="AtlasTexture" id="potong' +
        i +
        '"]\natlas = ExtResource("1")\nregion = Rect2(' +
        [r.x, r.y, r.w, r.h].join(", ") +
        ")",
    );
    const animasi = klip(p).map((a) => {
      const urutan = a.indices
        .map(
          (i) =>
            '{"duration": ' +
            frames[i].duration / 100 +
            ', "texture": SubResource("potong' +
            i +
            '")}',
        )
        .join(", ");
      return (
        '{"frames": [' +
        urutan +
        '], "loop": ' +
        a.loop +
        ', "name": &' +
        JSON.stringify(a.name) +
        ', "speed": 10.0}'
      );
    });
    hasil["PixelCraft.tres"] = strToU8(
      [
        '[gd_resource type="SpriteFrames" load_steps=' +
          (frames.length + 2) +
          " format=3]",
        '[ext_resource type="Texture2D" path="atlas.png" id="1"]',
        ...bagian,
        "[resource]\nanimations = [" + animasi.join(", ") + "]",
      ].join("\n\n"),
    );

    hasil["PemutarPixelCraft.gd"] = strToU8(gd);
    hasil["PixelCraft.tscn"] = strToU8(adegan);
  } else {
    hasil["PemutarPixelCraft.cs"] = strToU8(cs);
    hasil["Editor/ImporPixelCraft.cs"] = strToU8(editor);
    hasil["pixelcraft.txt"] = strToU8("PixelCraft 1");
  }
  return hasil;
}
