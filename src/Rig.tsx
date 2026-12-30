import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Boxes,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pause,
  Play,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { Studio, Proyek } from "./model";
import { gambar } from "./inti";
import { unduh } from "./berkas";
import { periksaKaki } from "./gerak";
import { paketRig } from "./arsipRig";
import {
  antarTanda,
  dataRig,
  gunakan,
  letakkan,
  lintasanBebas,
  penanda,
  tandaBaru,
  terapkanKostum,
  type DataRig,
  type Penanda,
} from "./dataRig";
import "./bengkel.css";

const jenis = ["Pivot", "Socket", "Hitbox", "Hurtbox", "9-slice", "Event"];
const kotak = (a: Penanda) =>
  ["Hitbox", "Hurtbox", "9-slice"].includes(a.jenis);
const pusat = (p: Proyek) => ({
  x: Math.floor(p.w / 2),
  y: Math.floor(p.h / 2),
});
const identitas = (p: Proyek) => {
  const dilihat = new Set<string>();
  return {
    ...p,
    lapis: p.lapis.map((l) => {
      const id = l.id && !dilihat.has(l.id) ? l.id : crypto.randomUUID();
      dilihat.add(id);
      return { ...l, id };
    }),
  };
};

export function Rig({
  p,
  f,
  l,
  t,
  tutup,
  ubah,
  setF,
}: Studio & { tutup: () => void }) {
  const [q, sunting] = useState<Proyek>(() => identitas(p));
  const [tab, pilih] = useState(0),
    [frame, lompat] = useState(f),
    [putar, main] = useState(false);
  const [pesan, lapor] = useState(""),
    [sibuk, tunggu] = useState(false);
  const [indeks, aktifkan] = useState(-1),
    [awal, dari] = useState(1),
    [akhir, sampai] = useState(p.durasi.length);
  const [calon, isi] = useState<Penanda>({
    ...tandaBaru("Socket", "A", 0, 0),
    ...pusat(p),
  });
  const [jalur, telusuri] = useState<{ x: number; y: number }[]>([]),
    [ayun, goyang] = useState(0),
    [smear, jejak] = useState(2);
  const [slot, bagian] = useState(0),
    [nama, namai] = useState(""),
    [item, barang] = useState(""),
    [kostum, beriNama] = useState("");
  const [lapis, centang] = useState<string[]>([q.lapis[l].id!]);
  const [kaki, tapak] = useState(["", ""]),
    [laju, kecepatan] = useState(0);
  const modal = useRef<HTMLDialogElement>(null),
    layar = useRef<HTMLCanvasElement>(null);
  const seret = useRef<{
    x: number;
    y: number;
    asal: Penanda;
    buat: boolean;
  } | null>(null);
  const tanda = penanda(q, frame),
    nilai = tanda[indeks] ?? calon;
  const rig = dataRig(q),
    a = rig.slot[slot];
  const kode = "urutan" + frame;
  const daftarUrut = q.meta?.[kode];
  const urutan = Array.isArray(daftarUrut) ? (daftarUrut as string[]) : [];
  const susun = q.lapis
    .map((l) => l.id!)
    .sort(
      (a, b) =>
        (urutan.includes(a) ? urutan.indexOf(a) : Infinity) -
        (urutan.includes(b) ? urutan.indexOf(b) : Infinity),
    );
  const namaSoket = Array.from(
    new Set(
      q.durasi.flatMap((_, i) =>
        penanda(q, i)
          .filter((a) => a.jenis === "Socket")
          .map((a) => a.nama),
      ),
    ),
  );
  const rentang =
    Number.isInteger(awal) &&
    Number.isInteger(akhir) &&
    awal > 0 &&
    akhir <= p.durasi.length &&
    awal < akhir;
  const aturRig = (fn: (r: DataRig) => void) => {
    const r = structuredClone(rig);
    fn(r);
    sunting(gunakan(q, r));
    lapor("");
  };
  function ke(i: number) {
    lompat(i);
    aktifkan(-1);
    main(false);
    lapor("");
  }
  function ganti(v: Penanda[]) {
    sunting({ ...q, meta: { ...q.meta, ["tanda" + frame]: v } });
  }
  function ubahNilai(v: Partial<Penanda>) {
    if (indeks === -1) isi({ ...calon, ...v });
    else ganti(tanda.map((a, i) => (i === indeks ? { ...a, ...v } : a)));
  }
  function tambah(a: Penanda) {
    if (!a.nama.trim()) return;
    const daftar = letakkan(tanda, a);
    ganti(daftar);
    aktifkan(daftar.indexOf(a));
  }
  function ubahUrutan(i: number, j: number) {
    const baru = susun.slice();
    [baru[i], baru[j]] = [baru[j], baru[i]];
    sunting({ ...q, meta: { ...q.meta, [kode]: baru } });
  }
  function koordinat(e: PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(
        0,
        Math.min(p.w - 1, Math.floor(((e.clientX - r.left) * p.w) / r.width)),
      ),
      y: Math.max(
        0,
        Math.min(p.h - 1, Math.floor(((e.clientY - r.top) * p.h) / r.height)),
      ),
    };
  }
  function mulai(e: PointerEvent<HTMLCanvasElement>) {
    if (putar || tab === 1) return;
    const b = koordinat(e);
    if (tab === 2) {
      telusuri([...jalur, b]);
      return;
    }
    if (tab !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    seret.current = { ...b, asal: nilai, buat: indeks < 0 };
    if (indeks < 0) tambah({ ...nilai, ...b });
    else ubahNilai(b);
  }
  function gerak(e: PointerEvent<HTMLCanvasElement>) {
    const s = seret.current;
    if (!s) return;
    const b = koordinat(e);
    if (kotak(s.asal) && s.buat)
      ubahNilai({
        x: Math.min(s.x, b.x),
        y: Math.min(s.y, b.y),
        w: Math.abs(s.x - b.x) + 1,
        h: Math.abs(s.y - b.y) + 1,
      });
    else ubahNilai(b);
  }
  useEffect(() => {
    modal.current?.showModal();
  }, []);
  useEffect(() => {
    if (!putar) return;
    const waktu = setTimeout(
      () => lompat((frame + 1) % p.durasi.length),
      p.durasi[frame],
    );
    return () => clearTimeout(waktu);
  }, [frame, putar, p]);
  useEffect(() => {
    const c = layar.current!,
      wadah = c.parentElement!,
      sumber = gambar(q, frame);
    function lukis() {
      const skala = Math.min(
        (wadah.clientWidth - 28) / q.w,
        (wadah.clientHeight - 28) / q.h,
      );
      c.width = Math.max(1, Math.round(skala * q.w));
      c.height = Math.max(1, Math.round(skala * q.h));
      const d = c.getContext("2d")!;
      d.imageSmoothingEnabled = false;
      d.drawImage(sumber, 0, 0, c.width, c.height);
      d.lineWidth = 1.6;
      d.font = "bold 12px sans-serif";
      function garis(x: number, y: number, u: number, v: number) {
        d.beginPath();
        d.moveTo(x, y);
        d.lineTo(u, v);
        d.stroke();
      }
      if (tab === 2) {
        d.strokeStyle = "#fff";
        d.fillStyle = "#ffc645";
        jalur.forEach(({ x, y }, i) => {
          const u = (x + 0.5) * skala,
            v = (y + 0.5) * skala;
          if (i)
            garis(
              (jalur[i - 1].x + 0.5) * skala,
              (jalur[i - 1].y + 0.5) * skala,
              u,
              v,
            );
          d.beginPath();
          d.arc(u, v, 4, 0, Math.PI * 2);
          d.fill();
          d.stroke();
        });
      }
      if (tab === 0 || tab === 4)
        tanda.forEach((b, i) => {
          const x = b.x * skala,
            y = b.y * skala,
            w = b.w * skala,
            h = b.h * skala;
          d.strokeStyle =
            i === indeks
              ? "#fff380"
              : (
                  {
                    Socket: "#70ffdc",
                    Hitbox: "#ff7169",
                    Hurtbox: "#ffb2ff",
                    Pivot: "#62d8ff",
                  } as Record<string, string>
                )[b.jenis] || "#fff";
          if (kotak(b)) {
            d.strokeRect(x, y, w, h);
            if (b.jenis === "9-slice") {
              d.setLineDash([3, 3]);
              for (const u of [x, x + w]) garis(u, 0, u, c.height);
              for (const v of [y, y + h]) garis(0, v, c.width, v);
              d.setLineDash([]);
            }
          } else {
            const u = x + skala / 2,
              v = y + skala / 2;
            garis(u - 6, v, u + 6, v);
            garis(u, v - 6, u, v + 6);
            if (b.jenis === "Socket")
              garis(
                u,
                v,
                u + 26 * Math.cos((b.sudut * Math.PI) / 180),
                v + 26 * Math.sin((b.sudut * Math.PI) / 180),
              );
          }
          const lebar = d.measureText(b.nama).width + 8,
            u = Math.min(x, c.width - lebar),
            v = Math.max(0, y - 20);
          d.fillStyle = "#081327d9";
          d.fillRect(u, v, lebar, 16);
          d.fillStyle = d.strokeStyle;
          d.fillText(b.nama, u + 4, v + 12);
        });
    }
    lukis();
    const observer = new ResizeObserver(lukis);
    observer.observe(wadah);
    return () => observer.disconnect();
  }, [q, frame, tab, indeks, jalur]);
  const rangka = (
    <div className="bkl-baris">
      <label>
        {t("Dari", "From")}
        <input
          type="number"
          min={1}
          max={q.durasi.length}
          value={awal}
          onChange={(e) => dari(+e.target.value)}
        />
      </label>
      <label>
        {t("Sampai", "To")}
        <input
          type="number"
          min={1}
          max={q.durasi.length}
          value={akhir}
          onChange={(e) => sampai(+e.target.value)}
        />
      </label>
    </div>
  );
  return (
    <dialog
      className="pc-bengkel"
      ref={modal}
      onCancel={tutup}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <Boxes size={19} />
        <b>{t("Rig karakter", "Character rig")}</b>
        {[
          t("Penanda", "Markers"),
          t("Kostum", "Outfits"),
          t("Lintasan", "Path"),
          t("Urutan", "Order"),
          t("Kontak kaki", "Foot contact"),
        ].map((s, i) => (
          <button
            key={s}
            aria-pressed={tab === i}
            onClick={() => {
              pilih(i);
              lapor("");
              main(false);
            }}
          >
            {s}
          </button>
        ))}
        <small>
          {p.w} × {p.h}
        </small>
        <button onClick={tutup} title={t("Batal", "Cancel")}>
          <X />
        </button>
      </header>
      <div className="bkl-isi">
        <div className="bkl-kiri">
          <div className="bkl-panggung">
            <canvas
              ref={layar}
              onPointerDown={mulai}
              onPointerMove={gerak}
              onLostPointerCapture={() => (seret.current = null)}
            />
          </div>
          <nav>
            <button
              title={t("Sebelumnya", "Previous")}
              onClick={() =>
                ke((frame + q.durasi.length - 1) % q.durasi.length)
              }
            >
              <ChevronLeft />
            </button>
            <button
              title={t("Putar atau jeda", "Play or pause")}
              onClick={() => {
                aktifkan(-1);
                main(!putar);
              }}
            >
              {putar ? <Pause /> : <Play />}
            </button>
            <button
              title={t("Berikutnya", "Next")}
              onClick={() => ke((frame + 1) % q.durasi.length)}
            >
              <ChevronRight />
            </button>
            <input
              type="range"
              min={0}
              max={q.durasi.length - 1}
              aria-label={t("Bingkai", "Frame")}
              value={frame}
              onChange={(e) => ke(+e.target.value)}
            />
            <strong>
              #{frame + 1} / {q.durasi.length}
            </strong>{" "}
            · {q.durasi[frame]} ms
          </nav>
        </div>
        <div className="bkl-kanan">
          {tab === 0 && (
            <>
              <div className="bkl-baris">
                <b>
                  {t("Penanda", "Markers")} · {tanda.length}
                </b>
                <div className="bkl-spasi" />
                <button
                  onClick={() => {
                    aktifkan(-1);
                    isi({ ...nilai, nama: "P" + (tanda.length + 1) });
                  }}
                >
                  <Plus />
                  {t("Baru", "New")}
                </button>
              </div>
              {!!tanda.length && (
                <div className="bkl-daftar">
                  {tanda.map((v, i) => (
                    <button
                      key={i}
                      aria-pressed={indeks === i}
                      onClick={() => aktifkan(i)}
                    >
                      {v.jenis} · {v.nama}{" "}
                      <small>
                        {v.x}, {v.y}
                      </small>
                    </button>
                  ))}
                </div>
              )}
              <div className="bkl-baris">
                <select
                  aria-label={t("Jenis", "Type")}
                  value={nilai.jenis}
                  onChange={(e) => ubahNilai({ jenis: e.target.value })}
                >
                  {jenis.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
                <input
                  aria-label={t("Nama", "Name")}
                  value={nilai.nama}
                  onChange={(e) => ubahNilai({ nama: e.target.value })}
                />
              </div>
              <div className="bkl-baris">
                {(["x", "y", "w", "h", "sudut"] as const)
                  .filter(
                    (k) =>
                      k === "x" ||
                      k === "y" ||
                      (kotak(nilai) && k !== "sudut") ||
                      (k === "sudut" && nilai.jenis === "Socket"),
                  )
                  .map((k) => (
                    <label key={k}>
                      {k === "sudut" ? "°" : k.toUpperCase()}
                      <input
                        type="number"
                        value={nilai[k]}
                        onChange={(e) =>
                          ubahNilai({
                            [k]: Math.max(
                              k === "w" || k === "h" ? 1 : -65535,
                              Math.round(+e.target.value),
                            ),
                          })
                        }
                      />
                    </label>
                  ))}
              </div>
              {nilai.jenis === "Event" && (
                <label>
                  {t("Muatan", "Payload")}
                  <input
                    value={nilai.nilai ?? ""}
                    onChange={(e) => ubahNilai({ nilai: e.target.value })}
                  />
                </label>
              )}
              {indeks < 0 ? (
                <>
                  <p>
                    {t(
                      "Klik gambar untuk membuat titik. Seret untuk menentukan kotak atau area tengah 9-slice.",
                      "Click to create a point. Drag a box or the central 9-slice region.",
                    )}
                  </p>
                  <button
                    className="bkl-utama"
                    disabled={!nilai.nama.trim()}
                    onClick={() => tambah(nilai)}
                  >
                    {t("Tambahkan", "Add")}
                  </button>
                </>
              ) : (
                <>
                  <div className="bkl-baris">
                    <button
                      onClick={() => {
                        ganti(tanda.filter((_, i) => i !== indeks));
                        aktifkan(-1);
                      }}
                    >
                      <Trash2 />
                      {t("Hapus", "Delete")}
                    </button>
                    <button
                      disabled={frame + 1 >= q.durasi.length}
                      onClick={() => {
                        sunting({
                          ...q,
                          meta: {
                            ...q.meta,
                            ["tanda" + (frame + 1)]: letakkan(
                              penanda(q, frame + 1),
                              { ...nilai },
                            ),
                          },
                        });
                        ke(frame + 1);
                      }}
                    >
                      <Copy />
                      {t("Ke berikutnya", "Copy to next")}
                    </button>
                  </div>
                  <hr />
                  {rangka}
                  <button
                    disabled={!rentang}
                    onClick={() => {
                      const ujung = penanda(q, akhir - 1).find(
                        (a) => a.jenis === nilai.jenis && a.nama === nilai.nama,
                      );
                      sunting(
                        antarTanda(
                          q,
                          awal - 1,
                          akhir - 1,
                          nilai,
                          ujung || nilai,
                        ),
                      );
                      lapor(t("Penanda diterapkan", "Markers applied"));
                    }}
                  >
                    {t(
                      "Interpolasi ke penanda akhir",
                      "Interpolate to end marker",
                    )}
                  </button>
                  <p>
                    {t(
                      "Jika nama dan jenis tidak ada di akhir rentang, titik yang sama disalin ke setiap bingkai.",
                      "Without a matching name and type at the end, the same position is copied across the range.",
                    )}
                  </p>
                </>
              )}
            </>
          )}
          {tab === 1 && (
            <>
              <b>{t("Slot perlengkapan", "Equipment slots")}</b>
              <div className="bkl-baris">
                <input
                  placeholder={t("Nama slot", "Slot name")}
                  value={nama}
                  onChange={(e) => namai(e.target.value)}
                />
                <button
                  title={t("Tambah slot", "Add slot")}
                  disabled={
                    !nama.trim() || rig.slot.some((s) => s.nama === nama.trim())
                  }
                  onClick={() => {
                    aturRig((r) => {
                      r.slot.push({ nama: nama.trim(), item: [], aktif: "" });
                      r.kostum.forEach((k) => k.pilihan.push(""));
                    });
                    bagian(rig.slot.length);
                    namai("");
                  }}
                >
                  <Plus />
                </button>
              </div>
              {rig.slot.map((s, i) => (
                <div key={s.nama} className="bkl-baris">
                  <button aria-pressed={slot === i} onClick={() => bagian(i)}>
                    {s.nama}
                  </button>
                  <select
                    value={s.aktif}
                    aria-label={s.nama}
                    onChange={(e) =>
                      aturRig((r) => {
                        r.slot[i].aktif = e.target.value;
                      })
                    }
                  >
                    <option value="">{t("Lepas", "None")}</option>
                    {s.item.map((b) => (
                      <option key={b.nama}>{b.nama}</option>
                    ))}
                  </select>
                  <button
                    title={t("Hapus slot", "Remove slot")}
                    onClick={() => {
                      aturRig((r) => {
                        r.slot.splice(i, 1);
                        r.kostum.forEach((k) => k.pilihan.splice(i, 1));
                      });
                      bagian(0);
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
              <hr />
              {a && (
                <>
                  <h3>
                    {t("Item baru untuk", "New item for")} {a.nama}
                  </h3>
                  <div className="bkl-baris">
                    <input
                      value={item}
                      placeholder={t("Nama item", "Item name")}
                      onChange={(e) => barang(e.target.value)}
                    />
                    <button
                      title={t("Tambah item", "Add item")}
                      disabled={
                        !item.trim() ||
                        a.item.some((v) => v.nama === item.trim()) ||
                        !lapis.length
                      }
                      onClick={() => {
                        aturRig((r) => {
                          r.slot[slot].item.push({ nama: item.trim(), lapis });
                          r.slot[slot].aktif = item.trim();
                        });
                        barang("");
                        centang([]);
                      }}
                    >
                      <Plus />
                    </button>
                  </div>
                  <div className="bkl-daftar">
                    {Array.from(
                      new Set(q.lapis.map((l) => l.grup).filter(Boolean)),
                    ).map((g) => (
                      <button
                        key={g}
                        onClick={() => {
                          centang(
                            q.lapis
                              .filter((l) => l.grup === g)
                              .map((l) => l.id!),
                          );
                          barang(g!);
                        }}
                      >
                        {t("Grup", "Group")} · {g}
                      </button>
                    ))}
                    {q.lapis.map((l) => (
                      <label key={l.id}>
                        <input
                          type="checkbox"
                          checked={lapis.includes(l.id!)}
                          onChange={() =>
                            centang(
                              lapis.includes(l.id!)
                                ? lapis.filter((id) => id !== l.id)
                                : [...lapis, l.id!],
                            )
                          }
                        />
                        {l.nama}
                      </label>
                    ))}
                  </div>
                  {a.aktif && (
                    <button
                      onClick={() =>
                        aturRig((r) => {
                          r.slot[slot].item = a.item.filter(
                            (it) => it.nama !== a.aktif,
                          );
                          r.slot[slot].aktif = "";
                          r.kostum.forEach((k) => {
                            if (k.pilihan[slot] === a.aktif)
                              k.pilihan[slot] = "";
                          });
                        })
                      }
                    >
                      <Trash2 />
                      {t("Hapus item", "Delete item")} · {a.aktif}
                    </button>
                  )}
                  <hr />
                  <h3>{t("Kombinasi kostum", "Outfit presets")}</h3>
                  <div className="bkl-baris">
                    <input
                      value={kostum}
                      placeholder={t("Nama kostum", "Outfit name")}
                      onChange={(e) => beriNama(e.target.value)}
                    />
                    <button
                      title={t("Rekam kostum", "Save outfit")}
                      disabled={!kostum.trim()}
                      onClick={() => {
                        aturRig((r) => {
                          r.kostum = r.kostum.filter(
                            (k) => k.nama !== kostum.trim(),
                          );
                          r.kostum.push({
                            nama: kostum.trim(),
                            pilihan: r.slot.map((s) => s.aktif),
                          });
                        });
                        beriNama("");
                      }}
                    >
                      <Plus />
                    </button>
                  </div>
                  {rig.kostum.map((k) => (
                    <div className="bkl-baris" key={k.nama}>
                      <button
                        onClick={() =>
                          sunting(gunakan(q, terapkanKostum(rig, k)))
                        }
                      >
                        {k.nama}
                      </button>
                      <button
                        title={t("Hapus kostum", "Delete outfit")}
                        onClick={() =>
                          aturRig((r) => {
                            r.kostum = r.kostum.filter(
                              (v) => v.nama !== k.nama,
                            );
                          })
                        }
                      >
                        <Trash2 />
                      </button>
                    </div>
                  ))}
                </>
              )}
            </>
          )}
          {tab === 2 && (
            <>
              <h3>
                {t("Lintasan lapisan", "Layer path")} · {q.lapis[l].nama}
              </h3>
              <p>
                {t(
                  "Klik untuk menyusun jalur relatif. Titik pertama menjadi acuan. Sel setelah awal rentang diganti.",
                  "Click to lay out a relative path. First point sets the origin. Subsequent cells in the range will be replaced.",
                )}
              </p>
              {rangka}
              <label>
                {t("Ayunan", "Sway")}
                <input
                  type="number"
                  value={ayun}
                  onChange={(e) => goyang(+e.target.value)}
                />{" "}
                px
              </label>
              <label>
                {t("Salinan jejak", "Smear copies")}
                <input
                  type="number"
                  value={smear}
                  onChange={(e) =>
                    jejak(
                      Math.min(24, Math.max(0, Math.floor(+e.target.value))),
                    )
                  }
                />
              </label>
              <div className="bkl-baris">
                <button
                  disabled={!jalur.length}
                  onClick={() => telusuri(jalur.slice(0, -1))}
                >
                  {t("Urungkan titik", "Undo point")}
                </button>
                <button
                  disabled={jalur.length < 2 || !rentang || q.lapis[l].kunci}
                  onClick={() => {
                    sunting(
                      lintasanBebas(
                        q,
                        l,
                        awal - 1,
                        akhir - 1,
                        jalur,
                        ayun,
                        smear,
                      ),
                    );
                    ke(awal - 1);
                    main(true);
                  }}
                >
                  {t("Buat gerak", "Create motion")}
                </button>
              </div>
            </>
          )}
          {tab === 3 && (
            <>
              <h3>
                {t("Urutan dari dasar ke atas", "Bottom to top")} · #{frame + 1}
              </h3>
              {susun.map((id, i) => (
                <div key={id} className="bkl-baris">
                  {q.lapis.find((l) => l.id === id)?.nama}
                  <div className="bkl-spasi" />
                  <button
                    title={t("Ke awal", "Earlier")}
                    disabled={!i}
                    onClick={() => ubahUrutan(i, i - 1)}
                  >
                    <ArrowUp />
                  </button>
                  <button
                    title={t("Ke akhir", "Later")}
                    disabled={i === susun.length - 1}
                    onClick={() => ubahUrutan(i, i + 1)}
                  >
                    <ArrowDown />
                  </button>
                </div>
              ))}
              <button
                onClick={() =>
                  sunting({ ...q, meta: { ...q.meta, [kode]: undefined } })
                }
              >
                {t("Urutan bawaan", "Default order")}
              </button>
            </>
          )}
          {tab === 4 && (
            <>
              <h3>{t("Rentang kontak", "Contact range")}</h3>
              {rangka}
              <label>
                {t("Kecepatan", "Speed")}
                <input
                  type="number"
                  value={laju}
                  onChange={(e) => kecepatan(+e.target.value)}
                />
                px/s
              </label>
              {!namaSoket.length && (
                <p>
                  {t(
                    "Tambahkan Socket bernama sama pada dua bingkai berurutan.",
                    "Add a matching Socket to consecutive frames.",
                  )}
                </p>
              )}
              {kaki.map((nama, i) => (
                <div key={i}>
                  <label>
                    {t("Kaki", "Foot")} {i + 1}
                    <select
                      aria-label={"Socket " + (i + 1)}
                      value={nama}
                      onChange={(e) =>
                        tapak(
                          kaki.map((s, j) => (i === j ? e.target.value : s)),
                        )
                      }
                    >
                      <option value="">—</option>
                      {namaSoket.map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  {nama && rentang && (
                    <div className="bkl-daftar">
                      {periksaKaki(q, nama, awal - 1, akhir - 1, laju).map(
                        (a) => (
                          <button key={a.f} onClick={() => ke(a.f)}>
                            #{a.f + 1} · {a.jarak.toFixed(2)} px
                          </button>
                        ),
                      )}
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
      <footer>
        <span role={pesan ? "alert" : "status"}>
          {pesan ||
            t(
              "Terapkan untuk menyimpan semua perubahan rig.",
              "Apply to keep all rig changes.",
            )}
        </span>
        <div className="bkl-spasi" />
        <button
          disabled={sibuk}
          onClick={async () => {
            tunggu(true);
            try {
              await unduh(q.nama + "-rig.zip", await paketRig(q));
            } catch (e) {
              lapor(String(e));
            } finally {
              tunggu(false);
            }
          }}
        >
          {sibuk ? "…" : "ZIP · bySlotItem"}
        </button>
        <button
          className="bkl-utama"
          onClick={() => {
            ubah((d) => Object.assign(d, q));
            setF(frame);
            tutup();
          }}
        >
          {t("Terapkan", "Apply")}
        </button>
      </footer>
    </dialog>
  );
}
