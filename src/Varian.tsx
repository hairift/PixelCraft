import { useState } from "react";
import type { Proyek, Studio } from "./model";
import { kanvas } from "./inti";
import { biner, unduh } from "./berkas";

type Varian = { nama: string; warna: string[] };

function bacaVarian(p: Proyek): Varian[] {
  const isi = p.meta?.varianPalet;
  if (!Array.isArray(isi)) return [];
  return isi.filter(
    (v) =>
      typeof v?.nama === "string" &&
      Array.isArray(v.warna) &&
      v.warna.every(
        (c: unknown) =>
          typeof c === "string" && /^#[a-f\d]{6}([a-f\d]{2})?$/i.test(c),
      ),
  );
}

// Pemetaan satu kali per sel mencegah warna bertukar dua kali pada sel tertaut.
function petakan(q: Proyek, warna: string[]) {
  const tabel = new Map(q.palet.map((c, i) => [c.toLowerCase(), warna[i]]));
  const selesai = new Set<string[]>();
  for (const lapis of q.lapis) {
    if (lapis.kunci) continue;
    for (const sel of lapis.sel) {
      if (selesai.has(sel)) continue;
      selesai.add(sel);
      sel.forEach((c, i) => {
        if (c) sel[i] = tabel.get(c.toLowerCase()) ?? c;
      });
    }
  }
  q.palet = [...warna];
}

export function DaftarVarian({ p, t, ubah }: Pick<Studio, "p" | "t" | "ubah">) {
  const [nama, namai] = useState("");
  const [warna, pilih] = useState(p.palet);
  const [pesan, beriPesan] = useState("");
  const daftar = bacaVarian(p);
  const simpan = (nilai: Varian[]) =>
    ubah((q) => {
      q.meta = { ...q.meta, varianPalet: nilai };
    });
  const ekspor = async () => {
    const palet = [
      p.palet,
      ...daftar.map((v) => v.warna).filter((v) => v.length === p.palet.length),
    ];
    const konteks = kanvas(p.palet.length, palet.length);
    palet.forEach((baris, y) =>
      baris.forEach((c, x) => {
        konteks.fillStyle = c;
        konteks.fillRect(x, y, 1, 1);
      }),
    );
    try {
      await unduh(p.nama + "-LUT.png", await biner(konteks.canvas));
      beriPesan("");
    } catch (e) {
      beriPesan(String(e));
    }
  };
  return (
    <>
      <small>
        {t(
          "Pilih kotak untuk mengubah warna. Pemetaan mengikuti urutan palet dan melewati lapisan terkunci.",
          "Pick a swatch to edit. Remapping follows palette order and skips locked layers.",
        )}
      </small>
      <div className="insp-swatches">
        {warna.map((c, i) => (
          <input
            key={i}
            type="color"
            aria-label={c}
            title={c}
            style={{ width: "100%", padding: 0 }}
            value={c.slice(0, 7)}
            onChange={(e) =>
              pilih(warna.map((v, j) => (j === i ? e.target.value : v)))
            }
          />
        ))}
      </div>
      <label>
        <input
          placeholder={t("Nama varian", "Variant name")}
          value={nama}
          onChange={(e) => namai(e.target.value)}
        />
        <button
          disabled={!nama.trim()}
          onClick={() => {
            simpan([...daftar, { nama: nama.trim(), warna }]);
            namai("");
          }}
        >
          {t("Simpan", "Save")}
        </button>
      </label>
      {daftar.map((v, i) => (
        <label key={i}>
          <button
            disabled={v.warna.length !== p.palet.length}
            onClick={() => pilih(v.warna)}
          >
            {v.nama} ({v.warna.length})
          </button>
          <button onClick={() => simpan(daftar.filter((_, j) => j !== i))}>
            {t("Hapus", "Delete")}
          </button>
        </label>
      ))}
      <button onClick={() => ubah((q) => petakan(q, warna))}>
        {t("Petakan ulang semua bingkai", "Remap all frames")}
      </button>
      <small>
        {t(
          "PNG berisi palet aktif diikuti varian dengan jumlah warna yang sama.",
          "PNG contains the current palette followed by variants of the same length.",
        )}
      </small>
      <button onClick={ekspor}>LUT · PNG</button>
      {pesan && <output>{pesan}</output>}
    </>
  );
}
