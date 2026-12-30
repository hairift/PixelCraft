import { useEffect, useRef, useState } from "react";
import type { Studio, Proyek } from "./model";
import { gambar, lapisan, piksel, serial, baca } from "./inti";
import { bahan, potongAtlas, ubin } from "./lab";
import { biner, unduh, ekspor } from "./berkas";
import { strToU8, zipSync } from "fflate";
import "./lab.css";
import { lintasan, periksaKaki } from "./gerak";

type Anotasi = {
  jenis: string;
  nama: string;
  x: number;
  y: number;
  w: number;
  h: number;
  sudut: number;
};
type Busana = Record<string, string[]>;
export function Lanjutan(s: Studio) {
  const [aktif, setAktif] = useState(false);
  useEffect(() => {
    const tampil = () => setAktif(true);
    window.addEventListener("lanjutan", tampil);
    return () => window.removeEventListener("lanjutan", tampil);
  }, []);
  return aktif ? <Lab {...s} tutup={() => setAktif(false)} /> : null;
}

function Lab({
  p,
  f,
  l,
  t,
  ubah,
  setF,
  setL,
  tutup,
}: Studio & { tutup: () => void }) {
  const [tab, pilih] = useState(0),
    [jenis, ganti] = useState("Light"),
    [cahaya, sinar] = useState(60);
  const [w, lebar] = useState(Math.min(16, p.w)),
    [h, tinggi] = useState(Math.min(16, p.h));
  const [nama, beriNama] = useState(p.nama + " " + (f + 1)),
    [isi, tulis] = useState(""),
    [pesan, status] = useState("");
  const [tanda, atur] = useState<Anotasi>({
    jenis: "Pivot",
    nama: "A",
    x: 0,
    y: 0,
    w: 8,
    h: 8,
    sudut: 0,
  });
  const [versi, simpan] = useState(
    () =>
      JSON.parse(localStorage.getItem("koleksi") || "{}") as Record<
        string,
        string
      >,
  );
  const [acuan, banding] = useState<Proyek>(),
    [awal, dari] = useState(1),
    [akhir, sampai] = useState(p.durasi.length);
  const [format, keluaran] = useState("gif"),
    [arah, urut] = useState("→");
  const [dx, geserX] = useState(8),
    [dy, geserY] = useState(0);
  const [busur, tekuk] = useState(0),
    [susulan, ayun] = useState(0);
  const [jejak, beriJejak] = useState(false),
    [laju, melaju] = useState(0);
  const layar = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const busana = (p.meta?.busana || {}) as Busana;
  const kunci = "tanda" + f;
  const tandaAktif = (p.meta?.[kunci] || []) as Anotasi[];
  const sumber = gambar(p, f),
    olahan = bahan(p, f, jenis, cahaya);
  const warna = piksel(
    sumber.getContext("2d")!.getImageData(0, 0, p.w, p.h).data,
  );
  const statistik = new Map<string, number>();
  for (const v of warna) if (v) statistik.set(v, (statistik.get(v) || 0) + 1);
  const daftar = [
    t("Cahaya", "Lighting"),
    t("Warna", "Color"),
    "Atlas",
    t("Penanda", "Markers"),
    t("Kostum", "Outfits"),
    t("Pustaka", "Library"),
    t("Klip", "Clips"),
    t("Gerak", "Motion"),
  ];
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    const c = layar.current!.getContext("2d")!;
    c.clearRect(0, 0, p.w, p.h);
    c.drawImage(tab === 0 ? olahan : sumber, 0, 0);
    if (tab === 5 && acuan) {
      c.save();
      c.beginPath();
      c.rect(0, 0, (p.w * cahaya) / 100, p.h);
      c.clip();
      c.clearRect(0, 0, p.w, p.h);
      c.drawImage(gambar(acuan, Math.min(f, acuan.durasi.length - 1)), 0, 0);
      c.restore();
    }
    c.strokeStyle = "#ffce55";
    if (tab === 2 && w >= 1 && h >= 1) {
      for (let x = 0; x < p.w; x += w)
        ((c.fillStyle = "#ffee7777"), c.fillRect(x, 0, 1, p.h));
      for (let y = 0; y < p.h; y += h) c.fillRect(0, y, p.w, 1);
    }
    if (tab === 3)
      for (const a of [...tandaAktif, tanda]) {
        c.strokeStyle = a === tanda ? "#fdf169" : "#ff4772";
        c.strokeRect(
          a.x + 0.5,
          a.y + 0.5,
          ...((a.jenis === "Pivot" || a.jenis === "Socket"
            ? [1, 1]
            : [a.w, a.h]) as [number, number]),
        );
      }
    if (tab === 1 && isi) {
      c.fillStyle = "#000b";
      warna.forEach((v, i) => {
        if (v !== isi) c.fillRect(i % p.w, Math.floor(i / p.w), 1, 1);
      });
    }
  });
  async function jalankan(fn: () => unknown) {
    try {
      await fn();
      status(t("Berhasil", "Done"));
    } catch (e) {
      status(String(e));
    }
  }
  function koleksi(data: Record<string, string>) {
    localStorage.setItem("koleksi", JSON.stringify(data));
    simpan(data);
  }
  function pasang(q: Proyek) {
    ubah((d) => {
      Object.assign(d, { meta: {}, tag: [] }, q);
    });
    setF(0);
    setL(0);
    tutup();
  }
  const penggeser = (
    <input
      aria-label="%"
      type="range"
      value={cahaya}
      onChange={(e) => sinar(+e.target.value)}
    />
  );
  return (
    <dialog
      className="lab"
      ref={dialog}
      onCancel={tutup}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <strong>PixelCraft Lab</strong>
        <button onClick={tutup}>×</button>
      </header>
      <nav>
        {daftar.map((x, i) => (
          <button
            key={i}
            aria-pressed={tab === i}
            onClick={() => {
              pilih(i);
              status("");
            }}
          >
            {x}
          </button>
        ))}
      </nav>
      <div className="lab-isi">
        <section>
          <canvas
            ref={layar}
            width={p.w}
            height={p.h}
            style={{ aspectRatio: p.w + "/" + p.h }}
            onPointerDown={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const x = Math.floor(((e.clientX - r.left) * p.w) / r.width),
                y = Math.floor(((e.clientY - r.top) * p.h) / r.height);
              if (tab === 3) atur({ ...tanda, x, y });
              if (tab === 1) tulis(warna[y * p.w + x]);
            }}
          />
          <p>
            {p.nama} · {p.w} × {p.h} · {f + 1}/{p.durasi.length}
          </p>
        </section>
        <aside>
          {tab === 0 && (
            <>
              <select value={jenis} onChange={(e) => ganti(e.target.value)}>
                {[
                  "Light",
                  "Normal",
                  "Specular",
                  "Emission",
                  "Grayscale",
                  "Deuteranopia",
                ].map((v) => (
                  <option key={v} value={v}>
                    {v === "Light"
                      ? t("Pencahayaan", "Lighting")
                      : v === "Grayscale"
                        ? t("Skala abu-abu", "Grayscale")
                        : v}
                  </option>
                ))}
              </select>
              {jenis === "Light" && (
                <label>
                  {t("Posisi lampu", "Light position")} {cahaya}%{penggeser}
                </label>
              )}
              <button
                onClick={() =>
                  jalankan(async () =>
                    unduh(p.nama + "_" + jenis + ".png", await biner(olahan)),
                  )
                }
              >
                PNG
              </button>
              <button
                onClick={() => {
                  ubah((d) => {
                    const l = lapisan(jenis, p.w, p.h, p.durasi.length);
                    l.sel[f] = piksel(
                      olahan.getContext("2d")!.getImageData(0, 0, p.w, p.h)
                        .data,
                    );
                    d.lapis.push(l);
                  });
                  setL(p.lapis.length);
                  tutup();
                }}
              >
                {t("Jadikan lapisan", "Add layer")}
              </button>
            </>
          )}
          {tab === 1 && (
            <>
              <p>
                {statistik.size}{" "}
                {t("warna • pilih untuk melacak", "colors • select to locate")}
              </p>
              <button onClick={() => tulis("")}>{t("Semua", "All")}</button>
              <button
                onClick={() =>
                  ubah((d) => {
                    d.palet = [...statistik]
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 32)
                      .map(([v]) => v.slice(0, 7));
                  })
                }
              >
                {t("Ambil palet", "Extract palette")}
              </button>
              {[...statistik]
                .sort((a, b) => b[1] - a[1])
                .slice(0, 128)
                .map(([v, n]) => (
                  <button key={v} onClick={() => tulis(v)}>
                    <i style={{ background: v }} /> {v} × {n}
                  </button>
                ))}
            </>
          )}
          {tab === 2 && (
            <>
              <p>
                {t(
                  "Ukuran ubin. Tepi tidak utuh diabaikan.",
                  "Tile size. Partial edges are omitted.",
                )}
              </p>
              <input
                type="number"
                min={1}
                value={w}
                onChange={(e) => lebar(+e.target.value)}
              />{" "}
              ×{" "}
              <input
                type="number"
                min={1}
                value={h}
                onChange={(e) => tinggi(+e.target.value)}
              />
              <button
                onClick={() =>
                  jalankan(() => {
                    const q = structuredClone(p);
                    potongAtlas(q, f, w, h);
                    pasang(q);
                  })
                }
              >
                {t(
                  "Ganti proyek dengan irisan bingkai",
                  "Replace project with sliced frames",
                )}
              </button>
              <button
                onClick={() =>
                  jalankan(async () => {
                    const { atlas, ...data } = ubin(p, f, w, h);
                    await unduh(
                      p.nama + "-tiles.zip",
                      zipSync({
                        "tiles.png": await biner(atlas),
                        "map.json": strToU8(JSON.stringify(data)),
                      }),
                    );
                  })
                }
              >
                {t("Ekstrak ubin unik", "Extract unique tiles")} ZIP
              </button>
            </>
          )}
          {tab === 3 && (
            <>
              <p>
                {t(
                  "Klik gambar untuk mengatur titik.",
                  "Click the image to set position.",
                )}
              </p>
              <select
                value={tanda.jenis}
                onChange={(e) => atur({ ...tanda, jenis: e.target.value })}
              >
                {[
                  "Pivot",
                  "Hitbox",
                  "Hurtbox",
                  "Socket",
                  "9-slice",
                  "Event",
                ].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              <input
                value={tanda.nama}
                onChange={(e) => atur({ ...tanda, nama: e.target.value })}
              />
              {(["x", "y", "w", "h", "sudut"] as const).map((k) => (
                <label key={k}>
                  {k === "sudut" ? "°" : k}
                  <input
                    type="number"
                    value={tanda[k]}
                    onChange={(e) => atur({ ...tanda, [k]: +e.target.value })}
                  />
                </label>
              ))}
              <button
                onClick={() =>
                  ubah((d) => {
                    d.meta = { ...d.meta, [kunci]: [...tandaAktif, tanda] };
                  })
                }
              >
                + {t("Tambahkan", "Add")}
              </button>
              {tandaAktif.map((a, i) => (
                <button
                  key={i}
                  onClick={() =>
                    ubah((d) => {
                      d.meta = {
                        ...d.meta,
                        [kunci]: tandaAktif.filter((_, j) => i !== j),
                      };
                    })
                  }
                >
                  {a.jenis} {a.nama} ×
                </button>
              ))}
            </>
          )}
          {(tab === 4 || tab === 5) && (
            <input value={nama} onChange={(e) => beriNama(e.target.value)} />
          )}
          {tab === 4 && (
            <>
              <button
                disabled={!nama}
                onClick={() =>
                  ubah((d) => {
                    d.meta = {
                      ...d.meta,
                      busana: {
                        ...busana,
                        [nama]: p.lapis
                          .filter((l) => l.terlihat)
                          .map((l) => l.nama),
                      },
                    };
                  })
                }
              >
                {t(
                  "Simpan kombinasi lapisan aktif",
                  "Save visible layer combination",
                )}
              </button>
              {Object.entries(busana).map(([k, v]) => (
                <button
                  key={k}
                  onClick={() =>
                    ubah((d) =>
                      d.lapis.forEach((l) => (l.terlihat = v.includes(l.nama))),
                    )
                  }
                >
                  {k}
                </button>
              ))}
            </>
          )}
          {tab === 5 && (
            <>
              <button
                disabled={!nama}
                onClick={() =>
                  jalankan(() => koleksi({ ...versi, [nama]: serial(p) }))
                }
              >
                {t("Arsip lokal", "Local snapshot")}
              </button>
              {acuan && penggeser}
              {Object.keys(versi).map((k) => (
                <div key={k}>
                  <b>{k}</b>
                  <br />
                  <button onClick={() => banding(baca(versi[k]))}>
                    {t("Bandingkan", "Compare")}
                  </button>
                  <button onClick={() => pasang(baca(versi[k]))}>
                    {t("Pulihkan", "Restore")}
                  </button>
                  <button
                    onClick={() => {
                      const data = { ...versi };
                      delete data[k];
                      koleksi(data);
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </>
          )}
          {(tab === 6 || tab === 7) && (
            <>
              <input
                type="number"
                min={1}
                value={awal}
                onChange={(e) => dari(+e.target.value)}
              />{" "}
              –{" "}
              <input
                type="number"
                min={1}
                value={akhir}
                onChange={(e) => sampai(+e.target.value)}
              />
              {tab === 7 ? (
                <>
                  <p>
                    {p.lapis[l].nama} ·{" "}
                    {t(
                      "Gambar awal akan menggantikan sel berikutnya dalam rentang ini.",
                      "The starting image replaces subsequent cells in this range.",
                    )}
                  </p>
                  <label>
                    ΔX
                    <input
                      type="number"
                      value={dx}
                      onChange={(e) => geserX(+e.target.value)}
                    />
                  </label>
                  <label>
                    ΔY
                    <input
                      type="number"
                      value={dy}
                      onChange={(e) => geserY(+e.target.value)}
                    />
                  </label>
                  <label>
                    {t("Busur", "Arc")}
                    <input
                      type="number"
                      value={busur}
                      onChange={(e) => tekuk(+e.target.value)}
                    />
                  </label>
                  <label>
                    {t("Ayunan", "Sway")}
                    <input
                      type="number"
                      value={susulan}
                      onChange={(e) => ayun(+e.target.value)}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={jejak}
                      onChange={(e) => beriJejak(e.target.checked)}
                    />
                    {t("Jejak", "Trail")}
                  </label>
                  <button
                    disabled={
                      p.lapis[l].kunci ||
                      awal < 1 ||
                      akhir > p.durasi.length ||
                      akhir <= awal ||
                      !Number.isInteger(awal) ||
                      !Number.isInteger(akhir)
                    }
                    onClick={() => {
                      ubah((q) =>
                        lintasan(
                          q,
                          l,
                          awal - 1,
                          akhir - 1,
                          { x: dx, y: dy },
                          busur,
                          susulan,
                          jejak,
                        ),
                      );
                      setF(akhir - 1);
                      tutup();
                    }}
                  >
                    {t("Terapkan lintasan", "Apply path")}
                  </button>
                  <p>
                    {t(
                      "Ukur selip kaki pada Socket bernama sama di dua bingkai berurutan.",
                      "Measure foot slip across consecutive frames using the same Socket name.",
                    )}
                  </p>
                  <input
                    value={tanda.nama}
                    onChange={(e) => atur({ ...tanda, nama: e.target.value })}
                  />
                  <label>
                    px/s
                    <input
                      type="number"
                      value={laju}
                      onChange={(e) => melaju(+e.target.value)}
                    />
                  </label>
                  {periksaKaki(p, tanda.nama, awal - 1, akhir - 1, laju).map(
                    (a) => (
                      <button key={a.f} onClick={() => setF(a.f)}>
                        #{a.f + 1} · {a.jarak.toFixed(2)} px
                      </button>
                    ),
                  )}
                </>
              ) : (
                <>
                  <select value={arah} onChange={(e) => urut(e.target.value)}>
                    {["→", "←", "↔"].map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                  <select
                    value={format}
                    onChange={(e) => keluaran(e.target.value)}
                  >
                    {["gif", "apng", "webp", "sheet"].map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                  <button
                    disabled={
                      awal < 1 || akhir > p.durasi.length || akhir < awal
                    }
                    onClick={() =>
                      jalankan(async () => {
                        const q = structuredClone(p);
                        let urutan = p.durasi
                          .map((_, i) => i)
                          .slice(awal - 1, akhir);
                        if (arah === "←") urutan.reverse();
                        if (arah === "↔")
                          urutan = urutan.concat(urutan.slice(1, -1).reverse());
                        q.durasi = urutan.map((i) => p.durasi[i]);
                        q.lapis.forEach(
                          (l) => (l.sel = urutan.map((i) => l.sel[i])),
                        );
                        await ekspor(q, 0, format);
                      })
                    }
                  >
                    {t("Ekspor klip", "Export clip")}
                  </button>
                </>
              )}
            </>
          )}
          <p role="status">{pesan}</p>
        </aside>
      </div>
    </dialog>
  );
}
