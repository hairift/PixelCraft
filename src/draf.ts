import type { Proyek } from "./model";

export type Draf = { id: string; waktu: number; p: Proyek };
const siap = new Promise<IDBDatabase>((selesai, gagal) => {
  const permintaan = indexedDB.open("pixelcraft", 1);
  permintaan.onupgradeneeded = () => {
    const tabel = permintaan.result.createObjectStore("draf", {
      keyPath: "id",
    });
    tabel.createIndex("waktu", "waktu");
  };
  permintaan.onerror = () => gagal(permintaan.error);
  permintaan.onsuccess = () => selesai(permintaan.result);
});

export async function catat(id: string, p: Proyek) {
  const db = await siap;
  await new Promise<void>((selesai, gagal) => {
    const transaksi = db.transaction("draf", "readwrite");
    transaksi.objectStore("draf").put({ id, p, waktu: Date.now() });
    transaksi.oncomplete = () => selesai();
    transaksi.onabort = () => gagal(transaksi.error);
  });
}

export async function hapusDraf(id: string) {
  const db = await siap;
  await new Promise<void>((selesai, gagal) => {
    const transaksi = db.transaction("draf", "readwrite");
    transaksi.objectStore("draf").delete(id);
    transaksi.oncomplete = () => selesai();
    transaksi.onabort = () => gagal(transaksi.error);
  });
}

export async function daftar(): Promise<Draf[]> {
  const db = await siap;
  return new Promise((selesai, gagal) => {
    const permintaan = db
      .transaction("draf")
      .objectStore("draf")
      .index("waktu")
      .getAll();
    permintaan.onerror = () => gagal(permintaan.error);
    permintaan.onsuccess = () => selesai(permintaan.result.reverse());
  });
}
