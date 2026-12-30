import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Play,
  Plus,
  Trash2,
  X,
  Download,
  Save,
  Upload,
} from "lucide-react";
import { isTauri } from "@tauri-apps/api/core";
import type { Studio, Proyek } from "./model";
import { jalankan, daftarAksi, alat, type Makro, type Langkah } from "./aksi";
import { gambar } from "./inti";
import { unduh } from "./berkas";
import "./otomasi.css";
const bawaan: Record<string, Langkah> = {
  cleanup: { kind: "cleanup", maxIslandSize: 1 },
  outline: {
    kind: "outline",
    mode: "solid",
    thickness: 1,
    connectivity: 8,
    color: "#10254c",
    inner: false,
  },
  autoTrim: { kind: "autoTrim", margin: 1 },
  generateNormals: { kind: "generateNormals", bevel: 2 },
  syncAllProfiles: { kind: "syncAllProfiles" },
  grayscale: { kind: "grayscale" },
  invert: { kind: "invert" },
  flipX: { kind: "flipX" },
  flipY: { kind: "flipY" },
};
function contoh(p: Proyek): Langkah[] {
  const x = Math.floor(p.w / 2),
    y = Math.floor(p.h / 2);
  return [
    { kind: "addLayer", name: "✦ Nami" },
    ...[
      ["#ffbf47", -1, 0, 1, 0],
      ["#ffbf47", 0, -2, 0, 2],
      ["#ffffff", 0, 0, 0, 0],
    ].map(([color, a, b, c, d]) => ({
      kind: "drawLine",
      layer: "✦ Nami",
      color,
      x0: Math.max(0, x + Number(a)),
      x1: Math.min(p.w - 1, x + Number(c)),
      y0: Math.max(0, y + Number(b)),
      y1: Math.min(p.h - 1, y + Number(d)),
    })),
  ];
}
const json = (x: unknown) => JSON.stringify(x, null, 2);
function bacaPustaka(data: unknown) {
  if (!Array.isArray(data)) return [];
  return data.flatMap((v) => {
    try {
      return daftarAksi(v);
    } catch {
      return [];
    }
  });
}
function cermin(p: Proyek, f: number) {
  return {
    nama: p.nama,
    w: p.w,
    h: p.h,
    durasi: p.durasi,
    palet: p.palet,
    lapis: p.lapis.map((l) => ({ nama: l.nama, kunci: l.kunci })),
    f,
  };
}
type Jembatan = {
  id: string;
  format: string;
  batas: number;
  jenis: string;
  ops?: Langkah[];
};
export function Otomasi({
  p,
  f,
  l,
  t,
  ubah,
  tutup,
  awal,
  sinkron,
  setF,
  setL,
}: Studio & {
  tutup: () => void;
  awal?: string;
  sinkron?: (p: Proyek) => Promise<unknown>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [lokal, simpanLokal] = useState(() => {
    try {
      return bacaPustaka(JSON.parse(localStorage.getItem("aksi") || "[]"));
    } catch {
      return [];
    }
  });
  const pustaka = useMemo(() => bacaPustaka(p.meta?.aksi), [p]);
  const pilihan = pustaka.find((a) => a.nama === awal);
  const [nama, namai] = useState(pilihan?.nama || ""),
    [teks, tulis] = useState(json(pilihan?.langkah || [bawaan.outline]));
  const [agen, mode] = useState(false),
    [pesan, status] = useState(""),
    [sibuk, tunggu] = useState(false);
  const [bingkai, pilih] = useState(f),
    [putar, langkah] = useState(0),
    [jalan, putarkan] = useState(false);
  const [paket, ulas] = useState<Makro[]>([]);
  const [jalur, sambung] = useState(""),
    [permintaan, terima] = useState<Jembatan>();
  const gambarAwal = useRef<HTMLDivElement>(null),
    gambarAkhir = useRef<HTMLDivElement>(null);
  const hasil = useMemo(() => {
    let semua: Langkah[] = [];
    try {
      const data = JSON.parse(teks);
      if (Array.isArray(data) && !data.length)
        return { semua, sesudah: p, galat: "" };
      const daftar = daftarAksi(data);
      if (daftar.length !== 1) throw Error("1");
      semua = daftar[0].langkah;
      const isi = jalan ? semua.slice(0, Math.max(1, putar)) : semua;
      const sesudah = jalankan(p, isi, f, l, () => {});
      return { semua, sesudah, galat: "" };
    } catch (e) {
      return { semua, sesudah: p, galat: String(e) };
    }
  }, [teks, p, f, l, jalan, putar]);
  const { semua, sesudah, galat } = hasil;
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    gambarAwal.current?.replaceChildren(
      gambar(p, Math.min(bingkai, p.durasi.length - 1)),
    );
    gambarAkhir.current?.replaceChildren(
      gambar(sesudah, Math.min(bingkai, sesudah.durasi.length - 1)),
    );
  }, [p, sesudah, bingkai]);
  useEffect(() => {
    if (!jalan) return;
    const id = setTimeout(() => {
      if (putar >= semua.length) putarkan(false);
      else langkah(putar + 1);
    }, 400);
    return () => clearTimeout(id);
  }, [putar, semua.length, jalan]);
  const string = (s: string) => {
    tulis(s);
    status("");
    putarkan(false);
  };
  const isi = (nilai: Langkah[]) => string(json(nilai));
  const pilihAksi = (a: Makro) => {
    isi(a.langkah);
    namai(a.nama);
    mode(false);
  };
  const simpan = (daftar: Makro[]) =>
    ubah((q) => (q.meta = { ...q.meta, aksi: daftar }));
  const tambahkan = (daftar: Makro[], baru: Makro[]) => [
    ...daftar.filter((a) => !baru.some((b) => b.nama === a.nama)),
    ...baru,
  ];
  function keLokal(daftar: Makro[]) {
    try {
      localStorage.setItem("aksi", JSON.stringify(daftar));
      simpanLokal(daftar);
      status(t("Tersimpan di perangkat", "Saved on device"));
    } catch (e) {
      status(String(e));
    }
  }
  const dapat =
    !!nama.trim() &&
    nama.trim().length <= 100 &&
    !galat &&
    semua.length > 0 &&
    semua.length <= 64;
  const aksi = { nama: nama.trim(), langkah: semua };
  async function kirim(nama: string, data: unknown) {
    try {
      await unduh(nama, new TextEncoder().encode(json(data)));
    } catch (e) {
      status(String(e));
    }
  }
  async function jawab(r: Jembatan, data: unknown) {
    const { writeFile, readFile } = await import("@tauri-apps/plugin-fs");
    const terakhir = JSON.parse(
      new TextDecoder().decode(await readFile(jalur)),
    );
    if (terakhir.id !== r.id || Date.now() > r.batas) {
      terima(undefined);
      throw Error(t("Sesi kedaluwarsa", "Session expired"));
    }
    await writeFile(
      jalur,
      new TextEncoder().encode(
        JSON.stringify({ format: "pixelcraft.link.v1", id: r.id, hasil: data }),
      ),
    );
    terima(undefined);
  }
  useEffect(() => {
    if (!jalur || permintaan) return;
    let selesai = false,
      menunggu = false;
    const id = setInterval(async () => {
      if (menunggu) return;
      menunggu = true;
      try {
        const { readFile } = await import("@tauri-apps/plugin-fs");
        const teks = new TextDecoder().decode(await readFile(jalur));
        if (selesai || teks.length > 1048576) return;
        let r: Jembatan;
        try {
          r = JSON.parse(teks);
        } catch {
          return;
        }
        if (
          r.format !== "pixelcraft.link.v1" ||
          typeof r.id !== "string" ||
          !r.jenis ||
          !Number.isFinite(r.batas) ||
          Date.now() > r.batas
        )
          return;
        if (r.jenis === "status") await jawab(r, cermin(p, f));
        if (r.jenis === "preview")
          try {
            await jawab(r, {
              png: gambar(r.ops ? jalankan(p, r.ops, f, l) : p, f)
                .toDataURL()
                .split(",")[1],
            });
          } catch (e) {
            await jawab(r, { error: String(e) });
          }
        if (r.jenis === "apply" && Array.isArray(r.ops)) {
          terima(r);
          isi(r.ops);
          mode(true);
          status(
            t(
              "Periksa perubahan sebelum menyetujui.",
              "Review edits before approval.",
            ),
          );
        }
      } catch (e) {
        status(String(e));
        sambung("");
      } finally {
        menunggu = false;
      }
    }, 500);
    return () => {
      selesai = true;
      clearInterval(id);
    };
  }, [jalur, permintaan, p, f, l]);
  async function hubungkan() {
    try {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const file = await open({
        multiple: false,
        filters: [{ name: "PixelCraft Link", extensions: ["pclink"] }],
      });
      if (typeof file === "string" && file.endsWith(".pclink")) {
        const { readFile } = await import("@tauri-apps/plugin-fs");
        const awal = JSON.parse(new TextDecoder().decode(await readFile(file)));
        if (awal.format !== "pixelcraft.link.v1")
          throw Error("PixelCraft Link");
        sambung(file);
        status("");
      }
    } catch (e) {
      status(String(e));
    }
  }
  async function terapkan() {
    tunggu(true);
    try {
      if (permintaan) {
        const { readFile } = await import("@tauri-apps/plugin-fs");
        const data = JSON.parse(
          new TextDecoder().decode(await readFile(jalur)),
        );
        if (data.id !== permintaan.id || Date.now() > permintaan.batas) {
          terima(undefined);
          throw Error(t("Sesi kedaluwarsa", "Session expired"));
        }
      }
      const salinan: Proyek[] = [];
      const baru = jalankan(p, semua, f, l, (q) => salinan.push(q));
      for (const q of salinan) {
        if (!sinkron) throw Error("Sync");
        await sinkron(q);
      }
      ubah((q) => Object.assign(q, baru));
      setF(Math.min(f, baru.durasi.length - 1));
      setL(Math.min(l, baru.lapis.length - 1));
      if (permintaan) {
        await jawab(permintaan, cermin(baru, f));
        isi([]);
        status(t("Diterima", "Accepted"));
      } else tutup();
    } catch (e) {
      status(String(e));
    } finally {
      tunggu(false);
    }
  }
  const modul = Object.keys(bawaan);
  const judulLokal: Record<string, string> = {
    maxIslandSize: t("Ukuran bintik", "Island size"),
    thickness: t("Tebal", "Thickness"),
    mode: t("Gaya", "Mode"),
    connectivity: t("Tetangga", "Connectivity"),
    color: t("Warna", "Color"),
    inner: t("Dalam", "Inside"),
    margin: t("Tepi", "Margin"),
    bevel: t("Lebar bevel", "Bevel width"),
    layer: t("Lapisan", "Layer"),
    frame: t("Bingkai", "Frame"),
  };
  const label = [
    t("Hapus bintik", "Cleanup"),
    t("Garis tepi", "Outline"),
    t("Pangkas", "Trim"),
    t("Peta normal", "Normals"),
    t("Sinkronkan", "Sync"),
    t("Skala abu", "Grayscale"),
    t("Negatif", "Invert"),
    t("Balik X", "Flip X"),
    t("Balik Y", "Flip Y"),
  ];
  function editor(a: Langkah, i: number) {
    const k = String(a.kind);
    const ubahNilai = (nama: string, v: unknown) =>
      isi(semua.map((x, j) => (j === i ? { ...x, [nama]: v } : x)));
    const geser = (j: number) => {
      const salin = semua.slice();
      salin.splice(j, 0, ...salin.splice(i, 1));
      isi(salin);
    };
    return (
      <section key={i}>
        <div className="ot-baris">
          <strong>
            {i + 1}. {label[modul.indexOf(k)] || k}
          </strong>
          <button
            disabled={!i}
            title={t("Naik", "Up")}
            onClick={() => geser(i - 1)}
          >
            <ArrowUp />
          </button>
          <button
            disabled={i === semua.length - 1}
            title={t("Turun", "Down")}
            onClick={() => geser(i + 1)}
          >
            <ArrowDown />
          </button>
          <button
            title={t("Gandakan", "Duplicate")}
            onClick={() =>
              isi([...semua.slice(0, i + 1), a, ...semua.slice(i + 1)])
            }
          >
            <Copy />
          </button>
          <button
            title={t("Hapus", "Delete")}
            onClick={() => isi(semua.filter((_, j) => j !== i))}
          >
            <Trash2 />
          </button>
        </div>
        <div className="ot-baris">
          {Object.entries(a)
            .filter(([n]) => !["kind", "op"].includes(n))
            .map(([n, v]) => (
              <label key={n}>
                {Object.hasOwn(judulLokal, n) ? judulLokal[n] : n}
                {typeof v === "boolean" ? (
                  <input
                    type="checkbox"
                    checked={v}
                    onChange={(e) => ubahNilai(n, e.target.checked)}
                  />
                ) : n === "mode" ? (
                  <select
                    value={String(v)}
                    onChange={(e) => ubahNilai(n, e.target.value)}
                  >
                    <option>selOut</option>
                    <option>solid</option>
                  </select>
                ) : n === "connectivity" ? (
                  <select
                    value={String(v)}
                    onChange={(e) => ubahNilai(n, +e.target.value)}
                  >
                    <option>4</option>
                    <option>8</option>
                  </select>
                ) : typeof v === "number" ? (
                  <input
                    type="number"
                    value={v}
                    onChange={(e) => ubahNilai(n, +e.target.value)}
                  />
                ) : typeof v === "string" ? (
                  <input
                    type={n === "color" ? "color" : "text"}
                    value={v}
                    onChange={(e) => ubahNilai(n, e.target.value)}
                  />
                ) : (
                  <button onClick={() => mode(true)}>JSON</button>
                )}
              </label>
            ))}
        </div>
      </section>
    );
  }
  return (
    <dialog
      className="otomasi"
      ref={dialog}
      onCancel={(e) => {
        if (sibuk || permintaan) e.preventDefault();
        else tutup();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header className="ot-baris">
        <strong>{t("Makro dan agen", "Macros and agent")}</strong>
        <button
          aria-pressed={!agen}
          onClick={() => mode(false)}
          disabled={!!permintaan}
        >
          {t("Langkah", "Steps")}
        </button>
        <button aria-pressed={agen} onClick={() => mode(true)}>
          {t("Agen", "Agent")} · JSON
        </button>
        <button title="Esc" onClick={tutup} disabled={sibuk || !!permintaan}>
          <X />
        </button>
      </header>
      <div className="ot-isi">
        <aside>
          <button
            onClick={() => {
              namai("");
              isi([]);
              mode(false);
            }}
            disabled={!!permintaan}
          >
            <Plus />
            {t("Makro baru", "New macro")}
          </button>
          {[
            [t("Proyek", "Project"), pustaka],
            [t("Perangkat", "Device"), lokal],
          ].map(([judul, daftar]) => (
            <div key={String(judul)}>
              <h4>{String(judul)}</h4>
              {(daftar as Makro[]).map((a, i) => (
                <div className="ot-baris" key={i}>
                  <button
                    className="ot-nama"
                    disabled={!!permintaan}
                    onClick={() => pilihAksi(a)}
                  >
                    {a.nama}
                  </button>
                  <button
                    title={t("Hapus", "Delete")}
                    onClick={() => {
                      const s = (daftar as Makro[]).filter((_, j) => j !== i);
                      if (daftar === pustaka) simpan(s);
                      else keLokal(s);
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
              {!(daftar as Makro[]).length && (
                <small>{t("Belum ada makro", "No macros yet")}</small>
              )}
            </div>
          ))}
          <h4>{t("Paket", "Packs")}</h4>
          <label>
            <Upload />
            {t("Impor JSON", "Import JSON")}
            <input
              type="file"
              accept=".json"
              disabled={!!permintaan}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                e.target.value = "";
                try {
                  if (file.size > 524288) throw Error("512 KiB");
                  const daftar = daftarAksi(JSON.parse(await file.text()));
                  ulas(daftar);
                  pilihAksi(daftar[0]);
                } catch (e) {
                  status(String(e));
                }
              }}
            />
          </label>
          {paket.length > 0 && (
            <>
              <p>{paket.map((a) => a.nama).join(", ")}</p>
              <button
                onClick={() => {
                  simpan(tambahkan(pustaka, paket));
                  ulas([]);
                }}
              >
                {t("Pasang dan timpa nama sama", "Install and replace matches")}
              </button>
              <button onClick={() => ulas([])}>{t("Batal", "Cancel")}</button>
            </>
          )}
          <button
            disabled={!pustaka.length}
            onClick={() =>
              kirim("PixelCraft.pxpack.json", {
                format: "pixelcraft.actions.v1",
                actions: pustaka.map((a) => ({
                  name: a.nama,
                  steps: a.langkah,
                })),
              })
            }
          >
            <Download />
            {t("Ekspor paket", "Export pack")}
          </button>
        </aside>
        <main>
          <div className="ot-baris">
            <input
              placeholder={t("Nama makro", "Macro name")}
              maxLength={100}
              value={nama}
              onChange={(e) => namai(e.target.value)}
            />
            <button
              title={t("Simpan di proyek", "Save in project")}
              disabled={!dapat}
              onClick={() => {
                simpan(tambahkan(pustaka, [aksi]));
                status(t("Tersimpan di proyek", "Saved in project"));
              }}
            >
              <Save />
            </button>
            <button
              title={t("Ekspor makro", "Export macro")}
              disabled={!dapat}
              onClick={() =>
                kirim("PixelCraft.pxmacro.json", {
                  name: aksi.nama,
                  steps: semua,
                })
              }
            >
              <Download />
            </button>
            <button
              disabled={!dapat}
              onClick={() => keLokal(tambahkan(lokal, [aksi]))}
            >
              {t("Simpan di perangkat", "Save on device")}
            </button>
          </div>
          {agen ? (
            <>
              <div className="ot-baris">
                <button
                  disabled={!!permintaan}
                  onClick={() => {
                    isi(contoh(p));
                    langkah(1);
                    putarkan(true);
                  }}
                >
                  <Play />
                  {t("Demo bintang", "Star demo")}
                </button>
                <button
                  onClick={() =>
                    kirim("konteks.json", { ...cermin(p, f), alat })
                  }
                >
                  {t("Konteks", "Context")}
                </button>
                {isTauri() && (
                  <button
                    disabled={!!permintaan}
                    onClick={() => (jalur ? sambung("") : hubungkan())}
                  >
                    {jalur
                      ? t("Putus MCP", "Disconnect MCP")
                      : t("Hubungkan MCP", "Connect MCP")}
                  </button>
                )}
              </div>
              <textarea
                aria-label="JSON"
                readOnly={!!permintaan}
                spellCheck={false}
                value={teks}
                onChange={(e) => string(e.target.value)}
              />
              <small>
                {t(
                  "Gunakan larik operasi. Lokasi dimulai dari 0. MCP desktop aktif saat dialog terbuka.",
                  "Use an operation array. Coordinates start at 0. Desktop MCP is active while this dialog is open.",
                )}
              </small>
              <details>
                <summary>
                  {t("Operasi tersedia", "Available operations")}
                </summary>
                {alat.join(", ")}
              </details>
            </>
          ) : (
            <>
              <div className="ot-baris">
                {modul.map((k, i) => (
                  <button key={k} onClick={() => isi([...semua, bawaan[k]])}>
                    + {label[i]}
                  </button>
                ))}
              </div>
              {semua.map(editor)}
            </>
          )}
        </main>
        <aside>
          <div className="ot-baris">
            <label>
              {t("Bingkai", "Frame")} {bingkai + 1}
              <input
                type="range"
                min={0}
                max={Math.max(p.durasi.length, sesudah.durasi.length) - 1}
                value={bingkai}
                onChange={(e) => pilih(+e.target.value)}
              />
            </label>
          </div>
          <h4>
            {t("Sebelum", "Before")} · {p.w} × {p.h}
          </h4>
          <div className="ot-gambar" ref={gambarAwal} />
          <h4>
            {t("Sesudah", "After")} · {sesudah.w} × {sesudah.h}
          </h4>
          <div className="ot-gambar" ref={gambarAkhir} />
        </aside>
      </div>
      <footer className="ot-baris">
        <output>
          {pesan ||
            galat ||
            t("Terapkan sebagai satu perubahan.", "Apply as one edit.")}
        </output>
        {permintaan && (
          <button
            onClick={() =>
              jawab(permintaan, { error: "Declined" }).catch((e) =>
                status(String(e)),
              )
            }
          >
            {t("Tolak", "Decline")}
          </button>
        )}
        <button
          disabled={!semua.length || !!galat}
          onClick={() => {
            langkah(1);
            putarkan(!jalan);
          }}
        >
          {jalan ? t("Henti", "Stop") : t("Putar", "Play")}{" "}
          {jalan ? putar + "/" : ""}
          {semua.length}
        </button>
        <button
          className="ot-terapkan"
          disabled={!!galat || sibuk || jalan || !semua.length}
          onClick={terapkan}
        >
          {sibuk ? "…" : t("Terapkan", "Apply")}
        </button>
      </footer>
    </dialog>
  );
}
