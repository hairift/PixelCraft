import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  Copy,
  Eye,
  EyeOff,
  Layers,
  Link2,
  Lock,
  LockOpen,
  MoreHorizontal,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  Settings2,
  SquareStack,
  Star,
  Tag,
  Trash2,
  Unlink,
  X,
  Grid2X2,
  Film,
  type LucideIcon,
} from "lucide-react";
import type { Studio, Proyek, Lapis } from "./model";
import { gambar, piksel } from "./inti";
import { DaftarVarian } from "./Varian";
import { paletAktif, paletAsal } from "./palet";
import { bacaAudio, imporAudio, waktuAudio } from "./audio";
import "./panel.css";

type TombolProps = {
  ikon: LucideIcon;
  nama: string;
  klik: () => void;
  aktif?: boolean;
  mati?: boolean;
};
function Aksi({ ikon: Ikon, nama, klik, aktif, mati }: TombolProps) {
  return (
    <button
      type="button"
      className="insp-aksi"
      title={nama}
      aria-label={nama}
      disabled={mati}
      aria-pressed={aktif}
      onClick={klik}
    >
      <Ikon size={16} />
    </button>
  );
}

function Kotak({
  judul,
  tutup,
  children,
}: {
  judul: string;
  tutup: () => void;
  children: ReactNode;
}) {
  const elemen = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    elemen.current?.showModal();
  }, []);
  return (
    <dialog
      className="insp-panel insp-kotak"
      ref={elemen}
      onCancel={tutup}
      onClick={(e) => {
        if (e.target === elemen.current) tutup();
      }}
    >
      <div>
        <div className="insp-baris">
          <b>{judul}</b>
          <Aksi nama="Esc" ikon={X} klik={tutup} />
        </div>
        {children}
      </div>
    </dialog>
  );
}

// Render hanya pratinjau yang terlihat, termasuk saat durasi animasi sangat panjang.
function Mini({ p, f, l }: { p: Proyek; f: number; l?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const kanvas = ref.current!;
    const pantau = new IntersectionObserver(([entri]) => {
      if (!entri.isIntersecting) return;
      const skala = 96 / Math.max(p.w, p.h);
      kanvas.width = Math.max(1, Math.round(p.w * skala));
      kanvas.height = Math.max(1, Math.round(p.h * skala));
      const konteks = kanvas.getContext("2d")!;
      konteks.imageSmoothingEnabled = false;
      const sumber =
        l === undefined
          ? p
          : {
              ...p,
              lapis: [
                {
                  ...p.lapis[l],
                  terlihat: true,
                  opasitas: 1,
                  mode: "source-over" as const,
                  klip: false,
                },
              ],
            };
      konteks.drawImage(gambar(sumber, f), 0, 0, kanvas.width, kanvas.height);
      pantau.disconnect();
    });
    pantau.observe(kanvas);
    return () => pantau.disconnect();
  }, [p, l, f]);
  return <canvas ref={ref} />;
}

const batas = (x: number) => Math.max(0, Math.min(1, x));
const rgb = (warna: string) =>
  [1, 3, 5].map((i) => parseInt(warna.slice(i, i + 2), 16) / 255);
const heksa = (nilai: number[]) =>
  "#" +
  nilai
    .map((v) =>
      Math.round(batas(v) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
function hsv(warna: string) {
  const [r, g, b] = rgb(warna);
  const v = Math.max(r, g, b),
    d = v - Math.min(r, g, b);
  const h = !d
    ? 0
    : v === r
      ? (g - b) / d
      : v === g
        ? 2 + (b - r) / d
        : 4 + (r - g) / d;
  return [((h + 6) % 6) / 6, v ? d / v : 0, v];
}
function dariHSV(h: number, s: number, v: number) {
  return heksa(
    [5, 3, 1].map((n) => {
      const k = (n + 6 * h) % 6;
      return v * (1 - s * batas(Math.min(k, 4 - k)));
    }),
  );
}
const preset = {
  Laguna:
    "0c1637 123775 1254b3 1889ed 25b6fa 33dfde 83f8e8 e7ffff 532665 93368d da3e82 ff6b73 ff9854 ffcd57 fff5b6 ffffff",
  Sakura: "311d42 703965 ad4b78 e76c87 f998b0 ffc0c0 ffd9c5 fffbe8",
  "Pocket 4": "122c31 347460 91bd53 dfff89",
};
function Palet({ p, t, ubah, warna, setWarna, kedua, setKedua }: Studio) {
  const tampilan = paletAktif(p);
  const [mode, pilih] = useState("palet");
  const [riwayat, ingat] = useState<string[]>([]);
  const [sudut, geser] = useState(0);
  const [varian, lihatVarian] = useState(false);
  const [edit, buka] = useState(false);
  const [favorit, simpan] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("insp-favorit") || "[]");
    } catch {
      return [];
    }
  });
  const [rona, s, v] = hsv(warna),
    h = s ? rona : sudut;
  useEffect(() => {
    if (s) geser(rona);
    const id = setTimeout(
      () =>
        ingat((lama) =>
          [warna, ...lama.filter((c) => c !== warna)].slice(0, 12),
        ),
      200,
    );
    return () => clearTimeout(id);
  }, [warna, s, rona]);
  const gesek = (e: PointerEvent<HTMLDivElement>, pita: boolean) => {
    if (!e.buttons) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    const x = batas((e.clientX - r.left) / r.width),
      y = batas((e.clientY - r.top) / r.height);
    if (pita) geser(x);
    setWarna(pita ? dariHSV(x, s, v) : dariHSV(h, x, 1 - y));
  };
  const opsi: Record<string, string> = {
    palet:
      typeof p.meta?.varianAktif === "string" && p.meta.varianAktif
        ? p.meta.varianAktif
        : t("Palet proyek", "Project palette"),
    favorit: t("Favorit", "Favorites"),
    riwayat: t("Terakhir", "Recent"),
    campur: t("Dua warna", "Blend"),
    rona: t("Tangga rona", "Hue shift"),
    ...Object.fromEntries(Object.keys(preset).map((n) => [n, n])),
  };
  const daftar =
    mode === "palet"
      ? p.palet
      : mode === "favorit"
        ? favorit
        : mode === "riwayat"
          ? riwayat
          : mode === "rona"
            ? Array.from({ length: 9 }, (_, i) =>
                dariHSV(
                  (1 + h + (i - 4) * 0.025) % 1,
                  batas(s + (4 - i) * 0.07),
                  batas(v + (i - 4) * 0.125),
                ),
              )
            : mode === "campur"
              ? Array.from({ length: 8 }, (_, i) =>
                  heksa(
                    rgb(warna).map((c, j) => c + ((rgb(kedua)[j] - c) * i) / 7),
                  ),
                )
              : preset[mode as keyof typeof preset]
                  .split(" ")
                  .map((c) => "#" + c);
  function tukar() {
    setWarna(kedua);
    setKedua(warna);
  }
  function bintang() {
    const hasil = favorit.includes(warna)
      ? favorit.filter((c) => c !== warna)
      : [warna, ...favorit];
    simpan(hasil);
    localStorage.setItem("insp-favorit", JSON.stringify(hasil));
  }
  const tambah = () =>
    ubah((q) => {
      q.palet = Array.from(
        new Set([...q.palet, ...(mode === "palet" ? [warna] : daftar)]),
      );
    });
  return (
    <section className="insp-warna">
      <div className="insp-baris">
        <Palette size={16} />
        <b>{t("Warna", "Color")}</b>
        <Aksi
          nama={t("Favorit", "Favorite")}
          ikon={Star}
          aktif={favorit.includes(warna)}
          klik={bintang}
        />
        <Aksi nama="RGB / HSV" ikon={Settings2} klik={() => buka(true)} />
      </div>
      <div className="insp-baris insp-kode">
        <button
          className="insp-tumpuk"
          title={t("Tukar warna", "Swap colors") + " (X)"}
          onClick={tukar}
        >
          <span style={{ background: kedua }} />
          <span style={{ background: warna }} />
        </button>
        <Aksi
          ikon={ArrowLeftRight}
          nama={t("Tukar", "Swap") + " (X)"}
          klik={tukar}
        />
        <input
          key={warna}
          aria-label="Hex"
          defaultValue={warna.toUpperCase()}
          maxLength={9}
          onBlur={(e) => {
            const kode = e.currentTarget.value.trim().replace(/^#/, "");
            if (/^[\da-f]{6}([\da-f]{2})?$/i.test(kode))
              setWarna("#" + kode.toLowerCase());
            else e.currentTarget.value = warna.toUpperCase();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <Aksi
          nama={t("Tambah warna", "Add color")}
          ikon={Plus}
          klik={() =>
            ubah((q) => {
              if (!q.palet.includes(warna)) q.palet.push(warna);
            })
          }
        />
      </div>
      <div
        className="insp-sv"
        style={{ backgroundColor: dariHSV(h, 1, 1) }}
        onPointerDown={(e) => gesek(e, false)}
        onPointerMove={(e) => gesek(e, false)}
      >
        <i style={{ left: s * 100 + "%", top: (1 - v) * 100 + "%" }} />
      </div>
      <div
        className="insp-rona"
        onPointerDown={(e) => gesek(e, true)}
        onPointerMove={(e) => gesek(e, true)}
      >
        <i style={{ left: h * 100 + "%", top: "50%" }} />
      </div>
      <div className="insp-baris">
        <select
          aria-label={t("Palet", "Palette")}
          value={mode}
          onChange={(e) => pilih(e.target.value)}
        >
          {Object.entries(opsi).map(([k, nama]) => (
            <option key={k} value={k}>
              {nama}
            </option>
          ))}
        </select>
        <small>{daftar.length}</small>
        <Aksi
          nama={t("Varian palet dan LUT", "Palette variants and LUT")}
          ikon={MoreHorizontal}
          klik={() => lihatVarian(true)}
        />
        {mode === "palet" ? (
          <Aksi
            ikon={Trash2}
            nama={t("Hapus warna aktif", "Remove current color")}
            mati={!daftar.includes(warna) || daftar.length < 2}
            klik={() =>
              ubah((q) => {
                q.palet = q.palet.filter((c) => c !== warna);
              })
            }
          />
        ) : (
          <Aksi
            ikon={CirclePlus}
            nama={t("Tambahkan ke palet", "Add to palette")}
            klik={tambah}
          />
        )}
      </div>
      <div className="insp-swatches">
        {daftar.map((c, i) => (
          <button
            key={i}
            title={
              c +
              " · " +
              t("Klik kanan untuk warna kedua", "Right-click for secondary")
            }
            aria-pressed={warna.toLowerCase() === c.toLowerCase()}
            style={{ background: mode === "palet" ? tampilan(c) : c }}
            onClick={() => setWarna(c)}
            onContextMenu={(e) => {
              e.preventDefault();
              setKedua(c);
            }}
          />
        ))}
        {!daftar.length && <small>☆</small>}
      </div>
      {varian && (
        <Kotak
          judul={t("Varian palet", "Palette variants")}
          tutup={() => lihatVarian(false)}
        >
          <DaftarVarian p={p} t={t} ubah={ubah} />
        </Kotak>
      )}
      {edit && (
        <Kotak judul="RGB / HSV" tutup={() => buka(false)}>
          <div className="insp-sampel" style={{ background: warna }}>
            {warna}
          </div>
          {[...rgb(warna), h, s, v].map((x, i) => {
            const maks = i < 3 ? 255 : i === 3 ? 360 : 100;
            return (
              <label key={i}>
                {"RGBHSV"[i]}
                <input
                  type="range"
                  value={Math.round(x * maks)}
                  max={maks}
                  onChange={(e) => {
                    const data = i < 3 ? rgb(warna) : [h, s, v];
                    data[i % 3] = +e.target.value / maks;
                    if (i === 3) geser(data[0]);
                    setWarna(
                      i < 3 ? heksa(data) : dariHSV(data[0], data[1], data[2]),
                    );
                  }}
                />
                <output>{Math.round(x * maks)}</output>
              </label>
            );
          })}
          <button
            onClick={() => {
              ubah((q) => {
                for (const lapis of q.lapis)
                  if (!lapis.kunci)
                    for (const sel of lapis.sel)
                      sel.forEach((c, i) => {
                        if (c === kedua) sel[i] = warna;
                      });
              });
              buka(false);
            }}
          >
            {t(
              "Ganti warna kedua di semua bingkai",
              "Replace secondary color in all frames",
            )}
          </button>
        </Kotak>
      )}
    </section>
  );
}

const campuran: GlobalCompositeOperation[] = [
  "source-over",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "color-burn",
  "hard-light",
  "soft-light",
  "difference",
  "exclusion",
  "hue",
  "saturation",
  "color",
  "luminosity",
  "lighter",
];
const kosong = (q: Proyek): string[] => Array(q.w * q.h).fill("");
function ratakan(q: Proyek, l: number) {
  const bawah = q.lapis[l - 1];
  bawah.sel = q.durasi.map((_, f) => {
    const c = gambar(
      { ...paletAsal(q), lapis: q.lapis.slice(l - 1, l + 1) },
      f,
    ).getContext("2d")!;
    return piksel(c.getImageData(0, 0, q.w, q.h).data);
  });
  Object.assign(bawah, {
    mode: "source-over",
    opasitas: 1,
    garis: undefined,
    klip: false,
  });
  q.lapis.splice(l, 1);
}
export function Inspektur(studio: Studio) {
  const { p, f, l, setL, ubah, t, warna } = studio;
  const [edit, buka] = useState(false);
  const aktif = p.lapis[l];
  const atur = (data: Partial<Lapis>) =>
    ubah((q) => Object.assign(q.lapis[l], data));
  function tambah(salin: boolean) {
    ubah((q) => {
      const baru: Lapis = salin
        ? {
            ...structuredClone(aktif),
            id: crypto.randomUUID(),
            nama: aktif.nama + " +",
            kunci: false,
          }
        : {
            nama: t("Lapisan ", "Layer ") + (p.lapis.length + 1),
            terlihat: true,
            kunci: false,
            mode: "source-over",
            opasitas: 1,
            sel: q.durasi.map(() => kosong(q)),
          };
      q.lapis.splice(l + 1, 0, baru);
    });
    setL(l + 1);
  }
  function geser(i: number) {
    ubah((q) => {
      q.lapis.splice(i, 0, ...q.lapis.splice(l, 1));
    });
    setL(i);
  }
  return (
    <aside className="insp-panel insp-inspektur">
      <Palet {...studio} />
      <section className="insp-lapis">
        <div className="insp-baris">
          <Layers size={16} />
          <b>{t("Lapisan", "Layers")}</b>
          <Aksi
            ikon={Plus}
            nama={t("Lapisan baru", "New layer")}
            klik={() => tambah(false)}
          />
          <Aksi
            ikon={Copy}
            nama={t("Salin lapisan", "Duplicate layer")}
            klik={() => tambah(true)}
          />
          <Aksi
            ikon={Trash2}
            nama={t("Hapus lapisan", "Delete layer")}
            mati={aktif.kunci || p.lapis.length === 1}
            klik={() => {
              ubah((q) => {
                q.lapis.splice(l, 1);
              });
              setL(Math.max(0, l - 1));
            }}
          />
        </div>
        <div className="insp-baris">
          <select
            value={aktif.mode}
            aria-label={t("Campuran", "Blend mode")}
            onChange={(e) =>
              atur({ mode: e.target.value as GlobalCompositeOperation })
            }
          >
            {campuran.map((c) => (
              <option key={c} value={c}>
                {c === "source-over" ? "Normal" : c.replace("-", " ")}
              </option>
            ))}
          </select>
          <input
            type="range"
            aria-label={t("Opasitas", "Opacity")}
            min={0}
            max={100}
            value={Math.round(aktif.opasitas * 100)}
            onChange={(e) => atur({ opasitas: +e.target.value / 100 })}
          />
          <output>{Math.round(aktif.opasitas * 100)}%</output>
        </div>
        <div className="insp-daftar">
          {p.lapis
            .map((lap, i) => (
              <div
                key={i}
                className={"insp-item" + (i === l ? " insp-pilih" : "")}
              >
                <Aksi
                  ikon={lap.terlihat ? Eye : EyeOff}
                  nama={t("Visibilitas", "Visibility") + " " + lap.nama}
                  klik={() =>
                    ubah((q) => {
                      q.lapis[i].terlihat = !lap.terlihat;
                    })
                  }
                />
                <button
                  className="insp-nama"
                  title={lap.nama}
                  onClick={() => setL(i)}
                  onDoubleClick={() => buka(true)}
                >
                  <Mini p={p} f={f} l={i} />
                  <span>
                    {lap.grup && (
                      <small>
                        {lap.grup}
                        <br />
                      </small>
                    )}
                    {lap.klip ? "↳ " : ""}
                    {lap.nama}
                  </span>
                </button>
                <Aksi
                  ikon={lap.kunci ? Lock : LockOpen}
                  nama={t("Kunci", "Lock") + " " + lap.nama}
                  aktif={lap.kunci}
                  klik={() =>
                    ubah((q) => {
                      q.lapis[i].kunci = !lap.kunci;
                    })
                  }
                />
              </div>
            ))
            .reverse()}
        </div>
        <div className="insp-baris insp-kaki">
          <Aksi
            ikon={ArrowUp}
            nama={t("Naik", "Up")}
            mati={l === p.lapis.length - 1}
            klik={() => geser(l + 1)}
          />
          <Aksi
            ikon={ArrowDown}
            nama={t("Turun", "Down")}
            mati={l === 0}
            klik={() => geser(l - 1)}
          />
          <button onClick={() => buka(true)}>
            <Settings2 size={14} />
            {t("Properti", "Properties")}
          </button>
        </div>
      </section>
      {edit && (
        <Kotak
          judul={t("Properti lapisan", "Layer properties")}
          tutup={() => buka(false)}
        >
          <label>
            {t("Nama", "Name")}
            <input
              key={l}
              defaultValue={aktif.nama}
              onBlur={(e) =>
                atur({ nama: e.target.value.trim() || aktif.nama })
              }
            />
          </label>
          <label>
            {t("Grup", "Group")}
            <input
              defaultValue={aktif.grup}
              list="insp-grup"
              onBlur={(e) => atur({ grup: e.target.value.trim() })}
            />
          </label>
          <datalist id="insp-grup">
            {Array.from(
              new Set(p.lapis.map((a) => a.grup).filter(Boolean)),
            ).map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
          {aktif.grup && (
            <button
              onClick={() =>
                ubah((q) => {
                  for (const a of q.lapis)
                    if (a.grup === aktif.grup) a.terlihat = !aktif.terlihat;
                })
              }
            >
              {t("Tampilkan/sembunyikan grup", "Toggle group")}
            </button>
          )}
          <label>
            {t("Kunci alfa", "Alpha lock")}
            <input
              type="checkbox"
              checked={!!aktif.alfa}
              onChange={() => atur({ alfa: !aktif.alfa })}
            />
          </label>
          <label>
            {t("Klip ke lapisan bawah", "Clip to lower layer")}
            <input
              type="checkbox"
              disabled={!l && !aktif.klip}
              checked={!!aktif.klip}
              onChange={() => atur({ klip: !aktif.klip })}
            />
          </label>
          <label>
            {t("Garis tepi", "Live outline")}
            <input
              type="color"
              value={(aktif.garis || warna).slice(0, 7)}
              onChange={(e) => atur({ garis: e.target.value })}
            />
            <input
              type="checkbox"
              checked={!!aktif.garis}
              onChange={() => atur({ garis: aktif.garis ? undefined : warna })}
            />
          </label>
          <button
            disabled={
              !l ||
              aktif.kunci ||
              !aktif.terlihat ||
              p.lapis[l - 1].kunci ||
              !p.lapis[l - 1].terlihat
            }
            onClick={() => {
              ubah((q) => ratakan(q, l));
              setL(l - 1);
              buka(false);
            }}
          >
            {t("Gabungkan ke bawah", "Merge down")}
          </button>
        </Kotak>
      )}
    </aside>
  );
}

// Perbarui tag bersama susunan bingkai. Indeks awal dan akhir inklusif.
import { geserMaterial } from "./cahaya";
function sisip(q: Proyek, f: number, jenis: string, durasi: number) {
  geserMaterial(q, f, jenis === "baru" ? "baru" : "salin");
  if (q.meta) {
    for (let i = q.durasi.length - 1; i > f; i--) {
      q.meta["tanda" + (i + 1)] = q.meta["tanda" + i];
      q.meta["urutan" + (i + 1)] = q.meta["urutan" + i];
    }
    q.meta["tanda" + (f + 1)] =
      jenis === "baru" ? [] : structuredClone(q.meta["tanda" + f]);
    q.meta["urutan" + (f + 1)] =
      jenis === "baru" ? undefined : structuredClone(q.meta["urutan" + f]);
  }
  q.durasi.splice(f + 1, 0, durasi);
  for (const a of q.lapis) {
    const asal = a.sel[f];
    a.sel.splice(
      f + 1,
      0,
      jenis === "baru" ? kosong(q) : jenis === "taut" ? asal : [...asal],
    );
  }
  for (const tag of q.tag || []) {
    if (tag.mulai > f) tag.mulai++;
    if (tag.akhir > f) tag.akhir++;
  }
}
function hapus(q: Proyek, f: number) {
  geserMaterial(q, f, "hapus");
  if (q.meta) {
    for (let i = f; i < q.durasi.length - 1; i++) {
      q.meta["tanda" + i] = q.meta["tanda" + (i + 1)];
      q.meta["urutan" + i] = q.meta["urutan" + (i + 1)];
    }
    delete q.meta["tanda" + (q.durasi.length - 1)];
    delete q.meta["urutan" + (q.durasi.length - 1)];
  }
  q.durasi.splice(f, 1);
  for (const a of q.lapis) a.sel.splice(f, 1);
  q.tag = q.tag?.filter((tag) => !(tag.mulai === f && tag.akhir === f));
  for (const tag of q.tag || []) {
    if (tag.mulai > f) tag.mulai--;
    if (tag.akhir >= f) tag.akhir--;
  }
}

export function Linimasa({
  p,
  l,
  f,
  t,
  setF,
  setL,
  putar,
  setPutar,
  ubah,
  bawang,
  setBawang,
}: Studio) {
  const [matriks, aturMatriks] = useState(false);
  const [dialog, buka] = useState("");
  const [awal, pilih] = useState<number[]>([]);
  const [fps, aturFps] = useState(10);
  const [cepat, laju] = useState(1);
  const [arah, aturArah] = useState("maju");
  const [ulang, aturUlang] = useState(true);
  const [judul, nama] = useState("");
  const musik = bacaAudio(p.meta?.audio);
  const [pesanAudio, beriPesanAudio] = useState("");
  const [memuat, aturMemuat] = useState(false);
  const suara = useRef<HTMLAudioElement>(null);
  const wadah = useRef<HTMLDivElement>(null);
  const mundur = useRef(false);
  const banyak = p.durasi.length;
  const pilihAwal = Math.min(awal[0] ?? f, banyak - 1),
    pilihAkhir = Math.min(awal[1] ?? f, banyak - 1);
  const mulai = awal.length ? pilihAwal : 0,
    akhir = awal.length ? pilihAkhir : banyak - 1;
  const pertama = Math.min(awal[2] ?? l, p.lapis.length - 1),
    terakhir = Math.min(awal[3] ?? l, p.lapis.length - 1);
  const lap = p.lapis[l],
    taut = lap.sel.some((s, i) => i !== f && s === lap.sel[f]);
  const tutup = () => buka("");
  function tambah(jenis: string) {
    setPutar(false);
    pilih([]);
    ubah((q) => sisip(q, f, jenis, Math.round(1000 / fps)));
    setF(f + 1);
  }
  function kosongkan() {
    ubah((q) => {
      for (const a of q.lapis.slice(pertama, terakhir + 1))
        if (!a.kunci) {
          for (let i = pilihAwal; i <= pilihAkhir; i++) a.sel[i] = kosong(q);
        }
    });
  }
  function ke(i: number, j = l, rentang = false) {
    setPutar(false);
    if (rentang)
      pilih([Math.min(f, i), Math.max(f, i), Math.min(l, j), Math.max(l, j)]);
    else {
      pilih([]);
      setF(i);
      setL(j);
    }
  }
  useEffect(() => {
    const trek = suara.current!;
    if (!musik) {
      trek.pause();
      return;
    }
    const waktu = waktuAudio(p.durasi, f, musik.offset);
    trek.volume = musik.volume;
    trek.playbackRate = cepat;
    if (!putar || waktu < 0 || waktu >= trek.duration) trek.pause();
    if (!putar || Math.abs(trek.currentTime - waktu) > 0.06 || f === mulai)
      trek.currentTime = Math.max(0, waktu);
    function main() {
      if (trek.paused)
        void trek.play().catch((e) => {
          if (e.name !== "AbortError") beriPesanAudio(e.message);
        });
    }
    if (!putar || waktu >= trek.duration) return;
    if (waktu >= 0) {
      main();
      return;
    }
    if (-waktu * 1000 < p.durasi[f]) {
      const id = setTimeout(main, (-waktu * 1000) / cepat);
      return () => clearTimeout(id);
    }
  }, [
    musik?.data,
    musik?.offset,
    musik?.volume,
    p.durasi,
    putar,
    f,
    cepat,
    mulai,
  ]);
  useEffect(() => {
    const aktif = wadah.current?.querySelector(".insp-sekarang");
    aktif?.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (!putar) return;
    const id = setTimeout(() => {
      if (akhir === mulai) {
        setPutar(false);
        return;
      }
      const balik = arah === "balik" || (arah === "pantul" && mundur.current);
      let tujuan = f + (balik ? -1 : 1);
      if (tujuan > akhir || tujuan < mulai) {
        if (!ulang && (arah !== "pantul" || balik)) {
          setPutar(false);
          return;
        }
        if (arah === "pantul") {
          mundur.current = !balik;
          tujuan = balik ? mulai + 1 : akhir - 1;
        } else tujuan = balik ? akhir : mulai;
      }
      setF(tujuan);
    }, p.durasi[f] / cepat);
    return () => clearTimeout(id);
  }, [
    putar,
    f,
    l,
    mulai,
    akhir,
    p.durasi,
    cepat,
    arah,
    ulang,
    setF,
    setPutar,
    matriks,
  ]);
  const sel = (i: number, j?: number) => {
    const aktif = i === f && (j === undefined || j === l);
    const dipilih =
      i >= pilihAwal &&
      i <= pilihAkhir &&
      (j === undefined || (j >= pertama && j <= terakhir));
    return (
      <button
        key={i}
        className={
          "insp-sel" +
          (aktif ? " insp-sekarang" : dipilih ? " insp-rentang" : "")
        }
        title={t(
          "Shift + klik untuk memilih rentang. Klik ganda untuk durasi",
          "Shift + click to select a range. Double click to retime",
        )}
        onClick={(e) => ke(i, j, e.shiftKey)}
        onDoubleClick={() => buka("waktu")}
      >
        {j === undefined && <span>{String(i + 1).padStart(2, "0")}</span>}
        <Mini p={p} f={i} l={j} />
        {j === undefined && <small>{p.durasi[i]} ms</small>}
      </button>
    );
  };
  return (
    <section className="insp-panel insp-lini">
      <audio ref={suara} src={musik?.data} preload="auto" />
      <div className="insp-baris insp-kontrol">
        <Aksi
          nama={t("Ganti tampilan", "Toggle layout")}
          ikon={matriks ? Film : Grid2X2}
          klik={() => aturMatriks(!matriks)}
        />
        <b>{t("Linimasa", "Timeline")}</b>
        <Aksi
          ikon={ChevronLeft}
          nama={t("Sebelumnya", "Previous")}
          klik={() => ke((f + banyak - 1) % banyak)}
        />
        <Aksi
          ikon={putar ? Pause : Play}
          nama={putar ? t("Jeda", "Pause") : t("Putar", "Play")}
          aktif
          klik={() => {
            if (!putar) {
              mundur.current = false;
              if (arah === "balik" && f === mulai) setF(akhir);
            }
            setPutar(!putar);
          }}
        />
        <Aksi
          ikon={ChevronRight}
          nama={t("Berikutnya", "Next")}
          klik={() => ke((f + 1) % banyak)}
        />
        <button className="insp-fps" onClick={() => buka("waktu")}>
          {fps} FPS
        </button>
        <Aksi
          ikon={SquareStack}
          nama={t("Bayang bingkai", "Onion skin")}
          aktif={bawang}
          klik={() => setBawang(!bawang)}
        />
        <Aksi
          ikon={Tag}
          nama={t("Tag animasi", "Animation tags")}
          aktif={!!awal.length}
          klik={() => buka("tag")}
        />
        <i />
        <Aksi
          ikon={Plus}
          nama={t("Bingkai kosong", "Blank frame")}
          klik={() => tambah("baru")}
        />
        <Aksi
          ikon={Copy}
          nama={t("Salin bingkai", "Duplicate frame")}
          klik={() => tambah("salin")}
        />
        <Aksi
          ikon={taut ? Unlink : Link2}
          nama={
            taut
              ? t("Putus tautan sel", "Unlink cel")
              : t("Bingkai tertaut", "Linked frame")
          }
          mati={taut && lap.kunci}
          klik={() =>
            taut
              ? ubah((q) => {
                  q.lapis[l].sel[f] = [...lap.sel[f]];
                })
              : tambah("taut")
          }
        />
        <Aksi
          ikon={Trash2}
          nama={t("Hapus bingkai", "Delete frame")}
          mati={banyak === 1}
          klik={() => {
            pilih([]);
            setPutar(false);
            ubah((q) => hapus(q, f));
            setF(Math.max(0, f - 1));
          }}
        />
        <Aksi
          ikon={MoreHorizontal}
          nama={t("Audio dan sel", "Audio and cels")}
          klik={() => buka("audio")}
        />
      </div>
      <div
        ref={wadah}
        className="insp-strip"
        onKeyDown={(e) => {
          if (matriks && e.key === "Delete") {
            e.stopPropagation();
            kosongkan();
          }
        }}
      >
        {matriks ? (
          <div className="insp-matriks">
            <div>
              <strong>#</strong>
              {p.durasi.map((_, i) => (
                <small key={i}>{i + 1}</small>
              ))}
            </div>
            {p.lapis
              .map((a, j) => (
                <div key={j}>
                  <strong>{a.nama}</strong>
                  {p.durasi.map((_, i) => sel(i, j))}
                </div>
              ))
              .reverse()}
          </div>
        ) : (
          <>
            {p.durasi.map((_, i) => sel(i))}
            <button
              className="insp-tambah"
              title={t("Bingkai kosong", "Blank frame")}
              onClick={() => tambah("baru")}
            >
              <Plus size={20} />
            </button>
          </>
        )}
      </div>
      {dialog === "waktu" && (
        <Kotak
          judul={t("Durasi dan kecepatan", "Timing and speed")}
          tutup={tutup}
        >
          <label>
            {t("FPS bingkai baru", "New frames FPS")}
            <input
              type="number"
              min={1}
              max={100}
              value={fps}
              onChange={(e) =>
                aturFps(Math.max(1, Math.min(+e.target.value, 100)))
              }
            />
          </label>
          <label>
            {t("Kecepatan pratinjau", "Preview speed")}
            <select value={cepat} onChange={(e) => laju(+e.target.value)}>
              {[0.25, 0.5, 1, 1.5, 2, 4].map((x) => (
                <option key={x} value={x}>
                  {x}×
                </option>
              ))}
            </select>
          </label>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const semua = data.get("cakupan") === "semua";
              ubah((q) => {
                q.durasi.fill(
                  Number(data.get("ms")),
                  semua ? 0 : pilihAwal,
                  semua ? banyak : pilihAkhir + 1,
                );
              });
              tutup();
            }}
          >
            <label>
              {t("Durasi (ms)", "Duration (ms)")}
              <input
                name="ms"
                type="number"
                required
                min={10}
                max={60000}
                defaultValue={p.durasi[f]}
              />
            </label>
            <select name="cakupan">
              <option value="pilih">
                {t("Pilihan", "Selected")} {pilihAwal + 1}–{pilihAkhir + 1}
              </option>
              <option value="semua">{t("Semua bingkai", "All frames")}</option>
            </select>
            <button>{t("Terapkan", "Apply")}</button>
          </form>
        </Kotak>
      )}
      {dialog === "tag" && (
        <Kotak
          judul={t("Tag dan pemutaran", "Tags and playback")}
          tutup={tutup}
        >
          <small>
            {t(
              "Shift + klik bingkai untuk memilih rentang",
              "Shift + click a frame to select a range",
            )}
          </small>
          <label>
            {mulai + 1}–{akhir + 1}
            <select value={arah} onChange={(e) => aturArah(e.target.value)}>
              <option value="maju">{t("Maju", "Forward")}</option>
              <option value="balik">{t("Mundur", "Reverse")}</option>
              <option value="pantul">Ping-pong</option>
            </select>
          </label>
          <label>
            {t("Ulangi", "Loop")}
            <input
              type="checkbox"
              checked={ulang}
              onChange={() => aturUlang(!ulang)}
            />
          </label>
          <label>
            <input
              placeholder={t("Nama tag", "Tag name")}
              value={judul}
              onChange={(e) => nama(e.target.value)}
            />
            <button
              disabled={!judul.trim()}
              onClick={() => {
                ubah((q) => {
                  (q.tag ??= []).push({
                    nama: judul.trim(),
                    ulang,
                    mulai,
                    akhir,
                    arah,
                  });
                });
                nama("");
              }}
            >
              {t("Tambah", "Add")}
            </button>
          </label>
          {p.tag?.map((a, i) => (
            <label key={i}>
              <button
                onClick={() => {
                  aturArah(a.arah);
                  aturUlang(a.ulang ?? true);
                  pilih([a.mulai, a.akhir, 0, p.lapis.length - 1]);
                  setF(a.arah === "balik" ? a.akhir : a.mulai);
                  mundur.current = false;
                  setPutar(true);
                  tutup();
                }}
              >
                {a.nama} · {a.mulai + 1}–{a.akhir + 1}
              </button>
              <Aksi
                ikon={Trash2}
                nama={t("Hapus tag", "Delete tag")}
                klik={() =>
                  ubah((q) => {
                    q.tag?.splice(i, 1);
                  })
                }
              />
            </label>
          ))}
          <button
            onClick={() => {
              pilih([]);
              aturArah("maju");
              tutup();
            }}
          >
            {t("Atur ulang rentang", "Reset range")}
          </button>
        </Kotak>
      )}
      {dialog === "audio" && (
        <Kotak judul={t("Audio dan sel", "Audio and cels")} tutup={tutup}>
          <label>
            <Music size={16} />
            {t("Audio proyek", "Project audio")}
            <input
              type="file"
              accept="audio/*,.wav,.ogg,.mp3,.flac,.m4a,.aac,.opus,.aiff,.webm"
              disabled={memuat}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                e.target.value = "";
                setPutar(false);
                aturMemuat(true);
                beriPesanAudio("");
                try {
                  const data = await imporAudio(file);
                  ubah((q) => (q.meta = { ...q.meta, audio: data }));
                } catch (err) {
                  beriPesanAudio(
                    t(
                      "Audio tidak didukung atau terlalu besar. ",
                      "Unsupported audio or file too large. ",
                    ) + String(err),
                  );
                } finally {
                  aturMemuat(false);
                }
              }}
            />
          </label>
          <small>
            {memuat
              ? t("Membaca…", "Loading…")
              : t(
                  "Tersimpan di proyek · maks. 32 MiB",
                  "Embedded in project · max. 32 MiB",
                )}
          </small>
          {pesanAudio && <output>{pesanAudio}</output>}
          {musik && (
            <>
              <label>
                {t("Mulai (ms)", "Offset (ms)")}
                <input
                  type="number"
                  key={musik.offset}
                  defaultValue={musik.offset}
                  onBlur={(e) => {
                    const offset = Number(e.target.value);
                    if (Number.isFinite(offset) && offset !== musik.offset)
                      ubah(
                        (q) =>
                          (q.meta = { ...q.meta, audio: { ...musik, offset } }),
                      );
                  }}
                />
              </label>
              <label>
                Volume
                <input
                  type="range"
                  min={0}
                  max={1}
                  step=".05"
                  value={musik.volume}
                  onChange={(e) => {
                    const volume = +e.target.value;
                    ubah(
                      (q) =>
                        (q.meta = { ...q.meta, audio: { ...musik, volume } }),
                    );
                  }}
                />
              </label>
              <label>
                {t("Bingkai", "Frame")} {f + 1}
                <input
                  type="range"
                  min={0}
                  max={banyak - 1}
                  value={f}
                  onChange={(e) => ke(+e.target.value)}
                />
              </label>
              <button onClick={() => setPutar(!putar)}>
                {putar
                  ? t("Jeda", "Pause")
                  : t("Dengar animasi", "Play animation")}
              </button>
              <button
                onClick={() => {
                  suara.current?.pause();
                  ubah((q) => {
                    if (q.meta) delete q.meta.audio;
                  });
                }}
              >
                {t("Lepas", "Remove")} {musik.nama}
              </button>
            </>
          )}
          <button
            onClick={() => {
              kosongkan();
              tutup();
            }}
          >
            {t("Kosongkan sel terpilih", "Clear selected cels")} ·{" "}
            {pilihAwal + 1}–{pilihAkhir + 1}
          </button>
          <button
            disabled={lap.kunci || !f}
            onClick={() => {
              ubah((q) => {
                const tujuan = q.lapis[l].sel[f],
                  asal = lap.sel[f - 1];
                asal.forEach((c, i) => {
                  if (c && !tujuan[i]) tujuan[i] = c.slice(0, 7) + "80";
                });
              });
              tutup();
            }}
          >
            {t("Beri jejak bingkai sebelumnya", "Add previous frame trail")}
          </button>
        </Kotak>
      )}
    </section>
  );
}
