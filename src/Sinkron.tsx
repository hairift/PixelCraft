import { useEffect, useRef, useState } from "react";
import {
  FolderOpen,
  FolderSync,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import type { Studio } from "./model";
import {
  profil,
  lokasiFolder,
  lepasFolder,
  pilihFolder,
  sinkronkan,
} from "./sinkronisasi";
import "./bengkel.css";

const format = [
  "godot",
  "unity",
  "unreal",
  "aseprite-json",
  "map",
  "rig",
  "sheet",
  "png",
  "apng",
  "gif",
  "webp",
  "zip",
  "pxp",
];

export function Sinkron({
  p,
  t,
  id,
  ubah,
  tutup,
}: Studio & { id: string; tutup: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const daftar = profil(p);
  const [nama, namai] = useState(""),
    [jenis, pilih] = useState("godot"),
    [otomatis, ikuti] = useState(false);
  const [folder, lokasi] = useState<Record<string, string>>(() =>
    Object.fromEntries(daftar.map((a) => [a.nama, lokasiFolder(id, a.nama)])),
  );
  const [riwayat, lapor] = useState<string[]>([]),
    [sibuk, tunggu] = useState(false);
  useEffect(() => {
    modal.current?.showModal();
  }, []);
  const valid =
    /^[a-z\d_-]+$/i.test(nama) &&
    !daftar.some((d) => d.nama.toLowerCase() === nama.toLowerCase());
  const simpan = (nilai: typeof daftar) =>
    ubah((q) => {
      q.meta = { ...q.meta, profil: nilai };
    });
  async function kerjakan(fn: () => Promise<string[]>) {
    tunggu(true);
    try {
      const hasil = await fn();
      lapor(hasil.length ? hasil : [t("Tidak ada perubahan.", "No changes.")]);
    } catch (e) {
      lapor([String(e)]);
    } finally {
      tunggu(false);
    }
  }
  return (
    <dialog
      className="pc-bengkel"
      style={{ maxWidth: 850, height: "min(620px,91vh)" }}
      ref={modal}
      onCancel={(e) => {
        if (sibuk) e.preventDefault();
        else tutup();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <FolderSync />
        <b>{t("Profil sinkronisasi", "Sync profiles")}</b>
        <small>{p.nama}</small>
        <button title={t("Tutup", "Close")} disabled={sibuk} onClick={tutup}>
          <X />
        </button>
      </header>
      <div className="bkl-kanan">
        <p>
          {t(
            "Desktop Tauri atau Chromium dengan izin folder diperlukan. Pilih folder khusus keluaran untuk tiap profil. Berkas hasil ekspor dapat ditimpa. Lokasi tetap di perangkat.",
            "Use Tauri desktop or Chromium with folder access. Choose a dedicated output folder for each profile. Exports may overwrite existing files. Locations stay on this device.",
          )}
        </p>
        <div className="bkl-baris">
          <input
            value={nama}
            maxLength={48}
            disabled={sibuk}
            placeholder={t("Nama profil", "Profile name")}
            onChange={(e) => namai(e.target.value)}
          />
          <select
            aria-label={t("Format baru", "New format")}
            value={jenis}
            disabled={sibuk}
            onChange={(e) => pilih(e.target.value)}
          >
            {format.map((x) => (
              <option key={x} value={x}>
                {x.toUpperCase()}
              </option>
            ))}
          </select>
          <label>
            <input
              type="checkbox"
              checked={otomatis}
              disabled={sibuk}
              onChange={() => ikuti(!otomatis)}
            />
            {t("Saat menyimpan", "On save")}
          </label>
          <button
            className="bkl-utama"
            disabled={sibuk || !valid}
            onClick={() => {
              simpan([...daftar, { nama, format: jenis, otomatis }]);
              namai("");
            }}
          >
            <Plus />
            {t("Tambah", "Add")}
          </button>
        </div>
        {nama && !valid && (
          <p role="alert">
            {t(
              "Gunakan nama unik dengan huruf Latin, angka, - atau _.",
              "Use a unique name with Latin letters, numbers, - or _.",
            )}
          </p>
        )}
        <hr />
        {!daftar.length && (
          <p>
            {t(
              "Buat profil, pilih folder, lalu jalankan ekspor pertama.",
              "Add a profile, select a folder, then run your first export.",
            )}
          </p>
        )}
        {daftar.map((d, i) => (
          <section key={d.nama}>
            <div className="bkl-baris">
              <strong style={{ flex: 1, overflowWrap: "anywhere" }}>
                {d.nama}
              </strong>
              <select
                aria-label={"Format " + d.nama}
                value={d.format}
                disabled={sibuk}
                onChange={(e) =>
                  simpan(
                    daftar.map((v, j) =>
                      i === j ? { ...v, format: e.target.value } : v,
                    ),
                  )
                }
              >
                {format.map((x) => (
                  <option key={x} value={x}>
                    {x.toUpperCase()}
                  </option>
                ))}
              </select>
              <label>
                <input
                  type="checkbox"
                  checked={d.otomatis}
                  disabled={sibuk}
                  onChange={() =>
                    simpan(
                      daftar.map((v, j) =>
                        i === j ? { ...v, otomatis: !v.otomatis } : v,
                      ),
                    )
                  }
                />
                {t("Saat menyimpan", "On save")}
              </label>
              <button
                disabled={sibuk}
                onClick={() =>
                  kerjakan(async () => {
                    const alamat = await pilihFolder(id, d.nama);
                    lokasi({ ...folder, [d.nama]: alamat });
                    return [alamat];
                  })
                }
              >
                <FolderOpen />
                {t("Pilih folder", "Choose folder")}
              </button>
              <button
                disabled={sibuk}
                onClick={() => kerjakan(() => sinkronkan(p, id, false, d.nama))}
              >
                <RefreshCw />
                {t("Ekspor", "Export")}
              </button>
              <button
                title={t("Hapus profil", "Delete profile")}
                disabled={sibuk}
                onClick={() => {
                  lepasFolder(id, d.nama);
                  lokasi({ ...folder, [d.nama]: "" });
                  simpan(daftar.filter((_, j) => i !== j));
                }}
              >
                <Trash2 />
              </button>
            </div>
            <small>{folder[d.nama]}</small>
          </section>
        ))}
        <hr />
        <div
          role="status"
          style={{ userSelect: "text", overflowWrap: "anywhere" }}
        >
          {sibuk
            ? t("Memproses…", "Processing…")
            : riwayat.map((s, i) => <p key={i}>{s}</p>)}
        </div>
      </div>
      <footer>
        <span>
          {t(
            "Simpan proyek untuk mempertahankan profil.",
            "Save your project to keep these profiles.",
          )}
        </span>
        <div className="bkl-spasi" />
        <button
          className="bkl-utama"
          disabled={sibuk || !daftar.length}
          onClick={() => kerjakan(() => sinkronkan(p, id, false))}
        >
          <RefreshCw />
          {t("Sinkronkan semua", "Sync all")}
        </button>
      </footer>
    </dialog>
  );
}
