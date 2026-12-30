import { gambar, kanvas, lapisan, piksel } from "./inti";
import type { Proyek } from "./model";
import { bacaMaterial, terangi, type Mesin } from "./cahaya";
import { biner } from "./berkas";
import { strToU8, zipSync } from "fflate";

export function dasar(p: Proyek, f: number) {
  return gambar(p, f).getContext("2d")!.getImageData(0, 0, p.w, p.h).data;
}
export function lukisData(a: Uint8ClampedArray, w: number, h: number) {
  const c = kanvas(w, h);
  const d = c.createImageData(w, h);
  d.data.set(a);
  c.putImageData(d, 0, 0);
  return c.canvas;
}
export function petaMaterial(p: Proyek, f: number, mesin: Mesin = "biasa") {
  const { w, h } = p;
  const data = terangi(dasar(p, f), w, h, bacaMaterial(p), f, mesin);
  return {
    n: lukisData(data.n, w, h),
    s: lukisData(data.s, w, h),
    e: lukisData(data.e, w, h),
    orm: lukisData(data.orm, w, h),
    bakar: lukisData(data.bakar, w, h),
  };
}
export function proyekBakar(p: Proyek) {
  const lapis = lapisan("PBR", p.w, p.h, p.durasi.length);
  return { ...p, lapis: [lapis], meta: undefined };
}
export function bakarBingkai(p: Proyek, q: Proyek, f: number) {
  q.lapis[0].sel[f] = piksel(
    terangi(dasar(p, f), p.w, p.h, bacaMaterial(p), f).bakar,
  );
}

function sumberGodot() {
  return strToU8(`[gd_resource type="ORMMaterial3D" load_steps=5 format=3]

[ext_resource type="Texture2D" path="albedo.png" id="1"]
[ext_resource type="Texture2D" path="normal.png" id="2"]
[ext_resource type="Texture2D" path="orm.png" id="3"]
[ext_resource type="Texture2D" path="emisi.png" id="4"]

[resource]
texture_filter = 0
albedo_texture = ExtResource("1")
normal_enabled = true
normal_texture = ExtResource("2")
orm_texture = ExtResource("3")
emission_enabled = true
emission_texture = ExtResource("4")
emission = Color(1, 1, 1, 1)
`);
}

// Unity mengikat tekstur menurut GUID. Bentuk GUID tetap selama nama proyek sama.
async function guid(nama: string) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode("pixelcraft/" + nama),
  );
  return Array.from(new Uint8Array(hash).slice(0, 16), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}
async function unity(
  p: Proyek,
  paket: Record<string, Uint8Array>,
  orm: HTMLCanvasElement,
) {
  const { w, h } = p;
  const c = orm.getContext("2d")!.getImageData(0, 0, w, h).data;
  const mask = c.slice();
  for (let i = 0; i < c.length; i += 4) {
    mask[i] = c[i + 2];
    mask[i + 1] = c[i];
    mask[i + 2] = 0;
    mask[i + 3] = 255 - c[i + 1];
  }
  paket["metal.png"] = await biner(lukisData(mask, w, h));
  let properti = "";
  for (const [nama, kunci] of [
    ["albedo", "_BaseMap"],
    ["normal", "_BumpMap"],
    ["metal", "_MetallicGlossMap"],
    ["metal", "_OcclusionMap"],
    ["emisi", "_EmissionMap"],
  ]) {
    const id = await guid(p.nama + "/" + nama);
    properti += `    - ${kunci}:
        m_Texture: {fileID: 2800000, guid: ${id}, type: 3}
        m_Scale: {x: 1, y: 1}
        m_Offset: {x: 0, y: 0}
`;
    paket[nama + ".png.meta"] = strToU8(`fileFormatVersion: 2
guid: ${id}
TextureImporter:
  serializedVersion: 12
  mipmaps:
    enableMipMap: 0
    sRGBTexture: ${nama === "metal" || nama === "normal" ? 0 : 1}
  textureSettings:
    serializedVersion: 2
    filterMode: 0
  textureType: ${nama === "normal" ? 1 : 0}
  textureCompression: 0
`);
  }
  paket["PixelCraft.mat"] = strToU8(`%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!21 &2100000
Material:
  serializedVersion: 8
  m_Name: PixelCraft
  m_Shader: {fileID: 4800000, guid: 933532a4fcc9baf4fa0491de14d08ed7, type: 3}
  m_ValidKeywords:
  - _NORMALMAP
  - _EMISSION
  - _METALLICSPECGLOSSMAP
  - _OCCLUSIONMAP
  m_SavedProperties:
    serializedVersion: 3
    m_TexEnvs:
${properti}    m_Floats:
    - _Smoothness: 1
    - _Metallic: 1
    - _BumpScale: 1
    - _OcclusionStrength: 1
    m_Colors:
    - _BaseColor: {r: 1, g: 1, b: 1, a: 1}
    - _EmissionColor: {r: 1, g: 1, b: 1, a: 1}
`);
}
export async function paketMaterial(p: Proyek, f: number, mesin: Mesin) {
  const peta = petaMaterial(p, f, mesin);
  const paket: Record<string, Uint8Array> = {
    "albedo.png": await biner(gambar(p, f)),
    "normal.png": await biner(peta.n),
    "orm.png": await biner(peta.orm),
    "emisi.png": await biner(peta.e),
  };
  if (mesin === "godot") paket["PixelCraft.tres"] = sumberGodot();
  if (mesin === "unity") await unity(p, paket, peta.orm);
  return zipSync(paket, { level: 1 });
}
