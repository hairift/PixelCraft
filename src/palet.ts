import type { Proyek } from "./model";
export type Varian = { nama: string; warna: string[] };
export function bacaVarian(p: Proyek): Varian[] {
  const nilai = p.meta?.varianPalet;
  return Array.isArray(nilai)
    ? nilai.filter(
        (v) =>
          typeof v?.nama === "string" &&
          v.nama.length &&
          Array.isArray(v.warna) &&
          v.warna.every(
            (c: unknown) =>
              typeof c === "string" && /^#[a-f\d]{6}([a-f\d]{2})?$/i.test(c),
          ),
      )
    : [];
}
export function paletAktif(p: Proyek): (c: string) => string {
  const v = bacaVarian(p).find(
    (v) => v.nama === p.meta?.varianAktif && v.warna.length === p.palet.length,
  );
  if (!v) return (c) => c;
  const tabel = new Map(p.palet.map((c, i) => [c.toLowerCase(), v.warna[i]]));
  return (c) => tabel.get(c.toLowerCase()) ?? c;
}
export function paletAsal(p: Proyek): Proyek {
  return { ...p, meta: { ...p.meta, varianAktif: undefined } };
}
