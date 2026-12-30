import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  Brush,
  Eraser,
  FlipHorizontal,
  FlipVertical,
  Grid2X2,
  PaintBucket,
  Pencil,
  Redo2,
  RotateCw,
  Undo2,
  WandSparkles,
  X,
} from "lucide-react";
import type { Studio } from "./model";
import { gambar, kanvas, lapisan, piksel } from "./inti";
import { unduh } from "./berkas";
import {
  bacaPeta,
  cap,
  ekstrak,
  perbarui,
  pola,
  raster,
  salinPeta,
  type PetaData,
  type KuasUbin,
} from "./dataPeta";
import { tulisPiksel, paketPeta } from "./arsipPeta";
import "./bengkel.css";

const ukuran = (w: number, h: number) =>
  [16, 12, 8, 6, 4, 3, 2, 1].find((n) => !(w % n) && !(h % n))!;
function Mini({ w, h, s }: { w: number; h: number; s: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    tulisPiksel(ref.current!.getContext("2d")!, s, w, h);
  }, [s, w, h]);
  return <canvas width={w} height={h} ref={ref} />;
}
export function Peta({
  p,
  f,
  l,
  ubah,
  setL,
  t,
  tutup,
  warna,
}: Studio & { tutup: () => void }) {
  const modal = useRef<HTMLDialogElement>(null),
    kanan = useRef<HTMLCanvasElement>(null);
  const awal = bacaPeta(p, p.lapis[l].id);
  const [pesan, lapor] = useState("");
  const [peta, pasang] = useState<PetaData>(() => {
    if (awal) return awal;
    let n = ukuran(p.w, p.h);
    if ((p.w * p.h) / n / n > 262144) n = 0;
    return ekstrak(p.lapis[l].sel[f], p.w, p.h, n || p.w, n || p.h);
  });
  const [w, lebar] = useState(peta.w),
    [h, tinggi] = useState(peta.h);
  const [pilih, pilihUbin] = useState(0),
    [mulai, tampilkan] = useState(0);
  const [kuas, alat] = useState<KuasUbin["jenis"]>("cap"),
    [putar, putaran] = useState(0);
  const [kisi, lihat] = useState(true),
    [ulang, beriUlang] = useState(false),
    [zoom, perbesar] = useState(0);
  const [tinta, warnai] = useState(warna.slice(0, 7)),
    [sumber, bacaDari] = useState("lapis"),
    [aturan, atur] = useState(0);
  const [nama, judul] = useState(
    awal ? p.lapis[l].nama : t("Peta ubin", "Tilemap"),
  );
  const [lalu, mundur] = useState<PetaData[]>([]),
    [depan, maju] = useState<PetaData[]>([]);
  const [sibuk, tunggu] = useState(false);
  const sapuan = useRef<{
    x: number;
    y: number;
    peta: PetaData;
    awal: PetaData;
    hapus: boolean;
  } | null>(null);
  const asalBerkas = useRef<HTMLInputElement>(null);
  const jumlah = ulang ? 3 : 1;
  useEffect(() => {
    modal.current?.showModal();
  }, []);
  function ubahPeta(q: PetaData, sebelum = peta) {
    const batas = Math.max(
      1,
      Math.min(40, Math.floor(1800000 / peta.isi.length)),
    );
    mundur([...lalu, sebelum].slice(-batas));
    maju([]);
    terima(q);
  }
  function terima(q: PetaData) {
    pasang(q);
    lebar(q.w);
    tinggi(q.h);
    if (pilih >= q.ubin.length) {
      pilihUbin(0);
      tampilkan(0);
    }
    if (q.w !== q.h) putaran(putar & 14);
    lapor("");
  }
  function ubahAturan(fn: (q: PetaData) => void) {
    const q = salinPeta(peta);
    fn(q);
    perbarui(q);
    ubahPeta(q);
  }
  function buat() {
    try {
      const s =
        sumber === "lapis"
          ? p.lapis[l].sel[f]
          : piksel(
              gambar(p, f).getContext("2d")!.getImageData(0, 0, p.w, p.h).data,
            );
      ubahPeta(ekstrak(s, p.w, p.h, w, h));
      putaran(0);
      tampilkan(0);
      pilihUbin(0);
    } catch (e) {
      lapor(String(e));
    }
  }
  async function impor(file?: File) {
    if (!file) return;
    try {
      const im = await createImageBitmap(file);
      if (im.width * im.height > 4194304) {
        im.close();
        throw Error("4 MP");
      }
      const d = kanvas(im.width, im.height);
      d.drawImage(im, 0, 0);
      im.close();
      const s = piksel(
        d.getImageData(0, 0, d.canvas.width, d.canvas.height).data,
      );
      const luar = ekstrak(s, d.canvas.width, d.canvas.height, peta.w, peta.h);
      const q = salinPeta(peta);
      if (q.ubin.length + luar.ubin.length > 262144) throw Error("262144");
      pilihUbin(q.ubin.length);
      tampilkan(Math.floor(q.ubin.length / 96) * 96);
      q.ubin.push(...luar.ubin);
      ubahPeta(q);
    } catch (e) {
      lapor(String(e));
    }
  }
  useEffect(() => {
    const layar = kanan.current!,
      kotak = layar.parentElement!;
    const r = kanvas(p.w, p.h);
    tulisPiksel(r, raster(peta), p.w, p.h);
    function lukis() {
      const skala =
        zoom ||
        Math.min(
          (kotak.clientWidth - 28) / (p.w * jumlah),
          (kotak.clientHeight - 28) / (p.h * jumlah),
        );
      const W = Math.max(1, Math.round(skala * p.w)),
        H = Math.max(1, Math.round(skala * p.h));
      layar.width = W * jumlah;
      layar.height = H * jumlah;
      const c = layar.getContext("2d")!;
      c.imageSmoothingEnabled = false;
      for (let y = 0; y < jumlah; y++)
        for (let x = 0; x < jumlah; x++) {
          const pusat = !ulang || (x === 1 && y === 1);
          c.globalAlpha = pusat ? 1 : 0.55;
          c.drawImage(r.canvas, x * W, y * H, W, H);
          if (kisi && W / peta.kolom > 4 && H / peta.baris > 4) {
            c.fillStyle = "#9eafcf73";
            for (let i = 1; i < peta.kolom; i++)
              c.fillRect(x * W + Math.round((i * W) / peta.kolom), y * H, 1, H);
            for (let i = 1; i < peta.baris; i++)
              c.fillRect(x * W, y * H + Math.round((i * H) / peta.baris), W, 1);
          }
          if (pusat) {
            c.strokeStyle = "#54aeff";
            c.strokeRect(x * W + 0.5, y * H + 0.5, W - 1, H - 1);
          }
        }
    }
    lukis();
    const observer = new ResizeObserver(lukis);
    observer.observe(kotak);
    return () => observer.disconnect();
  }, [peta, kisi, ulang, zoom, p.w, p.h, jumlah]);
  function sapu(e: PointerEvent<HTMLCanvasElement>, baru = false) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) * p.w * jumlah) / r.width),
      y = Math.floor(((e.clientY - r.top) * p.h * jumlah) / r.height);
    if (x < 0 || y < 0 || x >= p.w * jumlah || y >= p.h * jumlah) return;
    if (baru) {
      e.currentTarget.setPointerCapture(e.pointerId);
      sapuan.current = {
        x,
        y,
        peta: salinPeta(peta),
        awal: peta,
        hapus: e.button === 2,
      };
    }
    const d = sapuan.current;
    if (!d || (!baru && kuas === "isi")) return;
    const langkah = Math.max(1, Math.abs(x - d.x), Math.abs(y - d.y));
    const q = salinPeta(d.peta);
    for (let i = 1; i <= langkah; i++)
      cap(
        q,
        Math.round(d.x + ((x - d.x) * i) / langkah),
        Math.round(d.y + ((y - d.y) * i) / langkah),
        { jenis: d.hapus ? "hapus" : kuas, ubin: pilih, putar, warna: tinta },
      );
    d.peta = q;
    d.x = x;
    d.y = y;
    pasang(q);
  }
  function selesai() {
    const d = sapuan.current;
    if (d) {
      ubahPeta(d.peta, d.awal);
      sapuan.current = null;
    }
  }
  function simpan(ganti: boolean) {
    const id = ganti ? p.lapis[l].id! : crypto.randomUUID();
    const citra = raster(peta);
    ubah((q) => {
      const a = ganti ? q.lapis[l] : lapisan(nama, q.w, q.h, 1);
      a.nama = nama;
      a.id = id;
      a.sel = q.durasi.map(() => citra);
      if (!ganti) q.lapis.push(a);
      q.meta = { ...q.meta, peta: { ...(q.meta?.peta as object), [id]: peta } };
    });
    if (!ganti) setL(p.lapis.length);
    tutup();
  }
  const opsi = [
    ["cap", Brush, t("Cap ubin", "Tile brush")],
    ["otomatis", WandSparkles, t("Ubin otomatis", "Auto-tile")],
    ["isi", PaintBucket, t("Isi", "Fill")],
    ["hapus", Eraser, t("Hapus ubin", "Erase tile")],
    ["piksel", Pencil, t("Piksel bersama", "Shared pixels")],
    ["karet", Eraser, t("Hapus piksel bersama", "Erase shared pixels")],
  ] as const;
  const namaAlat = opsi.find((v) => v[0] === kuas)![2];
  return (
    <dialog
      className="pc-bengkel"
      ref={modal}
      onCancel={tutup}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <Grid2X2 size={19} />
        <b>{t("Peta ubin", "Tilemap")}</b>
        <input
          aria-label={t("Nama lapisan", "Layer name")}
          value={nama}
          onChange={(e) => judul(e.target.value)}
        />
        <small>
          {peta.kolom} × {peta.baris} · {peta.w} × {peta.h} px
        </small>
        <button title={t("Batal", "Cancel")} onClick={tutup}>
          <X />
        </button>
      </header>
      <div className="bkl-isi">
        <div className="bkl-kiri">
          <nav>
            {opsi.map(([kode, Ikon, label]) => (
              <button
                key={kode}
                title={label}
                aria-label={label}
                aria-pressed={kode === kuas}
                onClick={() => alat(kode)}
              >
                <Ikon />
              </button>
            ))}
            <input
              type="color"
              value={tinta}
              title={t("Warna piksel", "Pixel color")}
              onChange={(e) => warnai(e.target.value)}
            />
            <div className="bkl-spasi" />
            <button
              title={t("Putar", "Rotate")}
              onClick={() =>
                putaran(
                  (putar & 12) | ((putar + (peta.w === peta.h ? 1 : 2)) & 3),
                )
              }
            >
              <RotateCw />
              {(putar & 3) * 90}°
            </button>
            <button
              title={t("Balik horizontal", "Flip horizontal")}
              aria-pressed={!!(putar & 4)}
              onClick={() => putaran(putar ^ 4)}
            >
              <FlipHorizontal />
            </button>
            <button
              title={t("Balik vertikal", "Flip vertical")}
              aria-pressed={!!(putar & 8)}
              onClick={() => putaran(putar ^ 8)}
            >
              <FlipVertical />
            </button>
            <button
              title={t("Urungkan", "Undo")}
              disabled={!lalu.length}
              onClick={() => {
                maju([...depan, peta]);
                terima(lalu.at(-1)!);
                mundur(lalu.slice(0, -1));
              }}
            >
              <Undo2 />
            </button>
            <button
              title={t("Ulangi", "Redo")}
              disabled={!depan.length}
              onClick={() => {
                mundur([...lalu, peta]);
                terima(depan.at(-1)!);
                maju(depan.slice(0, -1));
              }}
            >
              <Redo2 />
            </button>
          </nav>
          <div className="bkl-panggung">
            <canvas
              ref={kanan}
              onPointerDown={(e) => sapu(e, true)}
              onContextMenu={(e) => e.preventDefault()}
              onPointerMove={(e) => sapu(e)}
              onPointerUp={selesai}
              onLostPointerCapture={selesai}
            />
          </div>
          <nav>
            <strong>{namaAlat}</strong>
            <div className="bkl-spasi" />
            <label>
              <input
                type="checkbox"
                checked={kisi}
                onChange={() => lihat(!kisi)}
              />
              {t("Kisi", "Grid")}
            </label>
            <label>
              <input
                type="checkbox"
                checked={ulang}
                onChange={() => {
                  beriUlang(!ulang);
                  perbesar(0);
                }}
              />
              {t("Ulang 3×3", "Repeat 3×3")}
            </label>
            <select
              aria-label="Zoom"
              style={{ maxWidth: 110 }}
              value={zoom}
              onChange={(e) => perbesar(+e.target.value)}
            >
              <option value={0}>{t("Paskan", "Fit")}</option>
              {[1, 2, 4, 8, 12, 16]
                .filter((a) => Math.max(p.w, p.h) * a * jumlah <= 4096)
                .map((a) => (
                  <option value={a} key={a}>
                    {a * 100}%
                  </option>
                ))}
            </select>
          </nav>
        </div>
        <div className="bkl-kanan">
          <div className="bkl-baris">
            <b>{t("Pustaka ubin", "Tileset")}</b>
            <span className="bkl-spasi" />
            <small>
              #{pilih + 1} / {peta.ubin.length}
            </small>
            <button onClick={() => asalBerkas.current?.click()}>+ PNG</button>
            <input
              hidden
              ref={asalBerkas}
              type="file"
              accept="image/png"
              onChange={(e) => {
                void impor(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
          <div className="bkl-daftar bkl-ubin">
            {peta.ubin.slice(mulai, mulai + 96).map((s, i) => (
              <button
                key={mulai + i}
                title={"#" + (i + mulai + 1)}
                aria-pressed={pilih === i + mulai}
                onClick={() => pilihUbin(i + mulai)}
              >
                <Mini w={peta.w} h={peta.h} s={s} />
              </button>
            ))}
          </div>
          {peta.ubin.length > 96 && (
            <div className="bkl-baris">
              <button disabled={!mulai} onClick={() => tampilkan(mulai - 96)}>
                ←
              </button>
              {1 + mulai / 96} / {Math.ceil(peta.ubin.length / 96)}
              <button
                disabled={mulai + 96 >= peta.ubin.length}
                onClick={() => tampilkan(mulai + 96)}
              >
                →
              </button>
            </div>
          )}
          <hr />
          <h3>{t("Aturan otomatis", "Auto-tile rules")}</h3>
          <label>
            <input
              type="checkbox"
              checked={peta.ulang}
              onChange={() => ubahAturan((q) => (q.ulang = !q.ulang))}
            />
            {t("Sambungkan kedua tepi", "Wrap neighbors")}
          </label>
          <label>
            <input
              type="checkbox"
              checked={peta.sudut}
              onChange={() => {
                atur(0);
                ubahAturan((q) => (q.sudut = !q.sudut));
              }}
            />
            {t("Periksa sudut", "Check corners")} · 47
          </label>
          <div className="bkl-baris">
            <select
              aria-label={t("Pola", "Pattern")}
              value={aturan}
              onChange={(e) => atur(+e.target.value)}
            >
              {pola.slice(0, peta.sudut ? 47 : 16).map((n) => (
                <option value={n} key={n}>
                  {n} ·{" "}
                  {["↑", "→", "↓", "←", "↗", "↘", "↙", "↖"]
                    .filter((_, i) => n & (1 << i))
                    .join(" ") || "•"}{" "}
                  → {peta.aturan[n] === -1 ? "—" : "#" + (peta.aturan[n] + 1)}
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                ubahAturan((q) => (q.aturan[aturan] = pilih));
                alat("otomatis");
              }}
            >
              {t("Pasang", "Assign")} #{pilih + 1}
            </button>
          </div>
          <button
            onClick={() => {
              ubahAturan((q) =>
                pola
                  .slice(0, q.sudut ? 47 : 16)
                  .forEach(
                    (n, i) =>
                      (q.aturan[n] =
                        pilih + i < q.ubin.length ? pilih + i : -1),
                  ),
              );
              alat("otomatis");
            }}
          >
            {t("Urut dari pilihan", "Sequence from selection")}
          </button>
          <hr />
          <h3>
            {t("Ekstrak ulang dari bingkai", "Reslice frame")} {f + 1}
          </h3>
          <label>
            <select value={sumber} onChange={(e) => bacaDari(e.target.value)}>
              <option value="lapis">{p.lapis[l].nama}</option>
              <option value="gabung">
                {t("Lapisan terlihat", "Visible layers")}
              </option>
            </select>
          </label>
          <div className="bkl-baris">
            <input
              aria-label="W"
              min="1"
              type="number"
              value={w}
              onChange={(e) => lebar(+e.target.value)}
            />{" "}
            ×{" "}
            <input
              aria-label="H"
              min="1"
              type="number"
              value={h}
              onChange={(e) => tinggi(+e.target.value)}
            />
            <button onClick={buat}>{t("Ekstrak", "Extract")}</button>
          </div>
          <p>
            {t(
              "Unduhan memuat Tiled, Godot dan JSON. Ubin persegi juga menyertakan LDtk.",
              "Download includes Tiled, Godot and JSON. Square tiles include LDtk too.",
            )}
          </p>
        </div>
      </div>
      <footer>
        <span role={pesan ? "alert" : "status"}>
          {pesan ||
            t(
              "Peta statis berlaku untuk seluruh bingkai. Klik kanan untuk menghapus.",
              "Static map covers all frames. Right-click to erase.",
            )}
        </span>
        <div className="bkl-spasi" />
        <button
          disabled={sibuk}
          onClick={async () => {
            tunggu(true);
            try {
              await unduh(p.nama + "-map.zip", await paketPeta(peta));
            } catch (e) {
              lapor(String(e));
            } finally {
              tunggu(false);
            }
          }}
        >
          {sibuk ? "…" : "ZIP"}
        </button>
        <button
          disabled={!nama.trim()}
          className={awal ? "" : "bkl-utama"}
          onClick={() => simpan(false)}
        >
          {t("Lapisan baru", "New layer")}
        </button>
        {awal && (
          <button
            className="bkl-utama"
            disabled={p.lapis[l].kunci || !nama.trim()}
            onClick={() => simpan(true)}
          >
            {t("Perbarui peta", "Update map")}
          </button>
        )}
      </footer>
    </dialog>
  );
}
