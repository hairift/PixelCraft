import { isTauri, invoke } from "@tauri-apps/api/core";
import type { Proyek } from "./model";
import { enkode } from "./berkas";
import { strToU8, strFromU8, unzipSync } from "fflate";

export type Profil = { nama: string; format: string; otomatis: boolean };
type Folder = string | FileSystemDirectoryHandle;
const tujuan = new Map<string, Folder>();
const kunci = (id: string, nama: string) => JSON.stringify([id, nama]);
export function profil(p: Proyek): Profil[] {
  return Array.isArray(p.meta?.profil)
    ? p.meta.profil.filter(
        (a) =>
          typeof a?.nama === "string" &&
          /^[\w-]+$/.test(a.nama) &&
          [
            "godot",
            "unity",
            "unreal",
            "aseprite-json",
            "rig",
            "map",
            "sheet",
            "png",
            "gif",
            "apng",
            "webp",
            "zip",
            "pxp",
          ].includes(a.format),
      )
    : [];
}
export function lokasiFolder(id: string, nama: string) {
  const dir = tujuan.get(kunci(id, nama));
  return typeof dir === "string" ? dir : (dir?.name ?? "");
}
export function lepasFolder(id: string, nama: string) {
  tujuan.delete(kunci(id, nama));
}
export async function pilihFolder(id: string, nama: string) {
  let dir: Folder;
  if (isTauri()) {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const path = await open({
      directory: true,
      recursive: true,
      multiple: false,
    });
    if (!path) throw Error("Batal / Cancelled");
    dir = path;
  } else {
    if (!("showDirectoryPicker" in window))
      throw Error("Gunakan desktop atau Chromium / Use desktop or Chromium");
    dir = await (
      window as unknown as {
        showDirectoryPicker: (o: {
          mode: string;
        }) => Promise<FileSystemDirectoryHandle>;
      }
    ).showDirectoryPicker({ mode: "readwrite" });
  }
  tujuan.set(kunci(id, nama), dir);
  return typeof dir === "string" ? dir : dir.name;
}

export async function keluaran(p: Proyek, a: Profil) {
  const data = await enkode(p, 0, a.format);
  if (
    ["godot", "unity", "unreal", "aseprite-json", "map", "rig"].includes(
      a.format,
    )
  )
    return unzipSync(data);
  return { [a.nama + "." + (a.format === "sheet" ? "png" : a.format)]: data };
}

function bagian(alamat: string) {
  const list = alamat.split("/");
  if (list.some((s) => !s || s === "." || s === ".." || /[\\:\x00]/.test(s)))
    throw Error("Jalur tidak valid / Invalid path");
  return list;
}
async function akses(
  dir: Folder,
  alamat: string,
  isi?: Uint8Array,
): Promise<Uint8Array | undefined> {
  const list = bagian(alamat);
  if (typeof dir === "string") {
    if (isi)
      return invoke("simpan_aset", {
        folder: dir,
        bagian: list,
        data: Array.from(isi),
      });
    const hasil = await invoke<number[] | null>("baca_aset", {
      folder: dir,
      bagian: list,
    });
    return hasil ? new Uint8Array(hasil) : undefined;
  }
  let folder = dir;
  try {
    for (const nama of list.slice(0, -1))
      folder = await folder.getDirectoryHandle(nama, { create: !!isi });
    const file = await folder.getFileHandle(list.at(-1)!, { create: !!isi });
    if (!isi) return new Uint8Array(await (await file.getFile()).arrayBuffer());
    const aliran = await file.createWritable();
    await aliran.write(new Uint8Array(isi));
    await aliran.close();
  } catch (e) {
    if (!isi && (e as Error).name === "NotFoundError") return;
    throw e;
  }
}
export async function sidik(data: Uint8Array) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(data))),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
}

// Lokasi tujuan harus dipilih pengguna pada tab ini, jangan percayai jalur dari proyek impor.
export async function perbaruiFolder(
  dir: Folder,
  nama: string,
  berkas: Record<string, Uint8Array>,
) {
  const manifest = nama + ".pixelcraft.json";
  const lama = await akses(dir, manifest);
  const catatan: Record<string, string> = lama
    ? JSON.parse(strFromU8(lama))
    : {};
  const ganti: string[] = [];
  for (const [file, data] of Object.entries(berkas)) {
    const disk = await akses(dir, file),
      sebelum = disk ? await sidik(disk) : null,
      baru = await sidik(data);
    if (sebelum !== baru) {
      if (sebelum && catatan[file] !== sebelum)
        throw Error("Konflik berkas / Conflict: " + file);
      ganti.push(file);
    }
    catatan[file] = baru;
  }
  for (const file of ganti) await akses(dir, file, berkas[file]);
  if (ganti.length || !lama)
    await akses(dir, manifest, strToU8(JSON.stringify(catatan)));
  return ganti;
}
export async function sinkronkan(
  p: Proyek,
  id: string,
  hanyaOtomatis: boolean,
  nama?: string,
) {
  const aktif = profil(p).filter(
    (a) => (!nama || a.nama === nama) && (!hanyaOtomatis || a.otomatis),
  );
  if (!aktif.length && !hanyaOtomatis)
    throw Error("Profil belum tersedia / No profiles");
  const selesai: string[] = [],
    gagal: string[] = [];
  for (const a of aktif) {
    try {
      const dir = tujuan.get(kunci(id, a.nama));
      if (!dir)
        throw Error("Pilih folder pada tab ini / Select a folder in this tab");
      selesai.push(
        ...(await perbaruiFolder(dir, a.nama, await keluaran(p, a))),
      );
    } catch (e) {
      gagal.push(a.nama + " — " + String(e));
    }
  }
  if (gagal.length) throw Error(gagal.join("\n"));
  return selesai;
}
