import { strToU8, zipSync } from "fflate";
import type { Proyek } from "./model";
import { dataRig, penanda } from "./dataRig";
import { biner } from "./berkas";
import { gambar, kanvas } from "./inti";

export async function paketRig(p: Proyek): Promise<Uint8Array> {
  const rig = dataRig(p),
    kolom = Math.ceil(Math.sqrt(p.durasi.length));
  const arsip: Record<string, Uint8Array> = {};
  const frames = p.durasi.map((duration, i) => ({
    frame: {
      x: (i % kolom) * p.w,
      y: Math.floor(i / kolom) * p.h,
      w: p.w,
      h: p.h,
    },
    duration,
    markers: penanda(p, i),
    order: p.meta?.["urutan" + i],
  }));
  const bySlotItem = [];
  const dasar = new Set(
    rig.slot.flatMap((s) => s.item.flatMap((a) => a.lapis)),
  );
  const daftar = [
    {
      nama: "base",
      item: [
        {
          nama: "base",
          lapis: p.lapis
            .filter((l) => l.terlihat && !dasar.has(l.id ?? l.nama))
            .map((l) => l.id ?? l.nama),
        },
      ],
    },
    ...rig.slot,
  ];
  for (const [i, s] of daftar.entries())
    for (const [j, a] of s.item.entries()) {
      const d = kanvas(kolom * p.w, Math.ceil(p.durasi.length / kolom) * p.h);
      const q = {
        ...p,
        lapis: p.lapis
          .filter((l) => a.lapis.includes(l.id ?? l.nama))
          .map((l) => ({ ...l, terlihat: true })),
      };
      const file = "slot-" + i + "-" + j + ".png";
      for (const [f, { frame }] of frames.entries())
        d.drawImage(gambar(q, f), frame.x, frame.y);
      arsip[file] = await biner(d.canvas);
      bySlotItem.push({
        slot: s.nama,
        item: a.nama,
        image: file,
        layerIds: a.lapis,
        base: i === 0,
      });
    }
  arsip["rig.json"] = strToU8(
    JSON.stringify({ frames, bySlotItem, rig, tags: p.tag }, null, 2),
  );
  return zipSync(arsip, { mtime: new Date(2000, 0, 1) });
}
