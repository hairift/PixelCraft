import { useState, useRef, useEffect, useMemo, type PointerEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Plus,
  Minus,
  Eraser,
  Brush,
  Sun,
  RotateCcw,
  RotateCw,
  Download,
  X,
  Play,
  Pause,
  Box,
  Layers,
  Save,
} from "lucide-react";
import { strToU8, zipSync } from "fflate";
import type { Studio, Proyek } from "./model";
import { gambar, lapisan, piksel } from "./inti";
import { biner, enkode, unduh } from "./berkas";
import {
  arahWarna,
  bacaArah,
  bacaMaterial,
  cerminNormal,
  heksa,
  kanalMaterial,
  lampuBaru,
  materialAwal,
  normalBingkai,
  terangi,
  type Kanal,
  type MaterialPBR,
  type Mesin,
} from "./cahaya";
import {
  dasar,
  lukisData,
  paketMaterial,
  petaMaterial,
  proyekBakar,
  bakarBingkai,
} from "./petaMaterial";
import {
  bacaGlb,
  kubus,
  potongUV,
  proyeksi,
  tulisGlb,
  type Segitiga,
} from "./geometri";
import "./material.css";

type Target = "dasar" | Kanal;
type Tampilan = "asli" | "kanal" | "lapis" | "hasil";
type Pilihan = "lampu" | "kuas" | "model" | "ekspor";
type Draf = { m: MaterialPBR; warna: Record<number, string[]> };

const ukuranModel = 420;
const tahapan = () => new Promise((ok) => setTimeout(ok, 0));
const batas = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
function rentang(
  nama: string,
  n: number,
  set: (angka: number) => void,
  min = 0,
  max = 1,
  step = 0.01,
) {
  return (
    <label className="mt-skala">
      {nama}
      <input
        type="range"
        aria-label={nama}
        min={min}
        max={max}
        step={step}
        value={n}
        onChange={(e) => set(+e.target.value)}
      />
      <output>{+n.toFixed(2)}</output>
    </label>
  );
}
function tombol(nama: string, aktif: boolean, set: (nilai: boolean) => void) {
  return (
    <label className="mt-ceklis">
      <input
        type="checkbox"
        checked={aktif}
        onChange={(e) => set(e.target.checked)}
      />
      {nama}
    </label>
  );
}
function rodaNormal(g: HTMLCanvasElement | null, balik: boolean) {
  if (!g) return;
  const c = g.getContext("2d")!,
    d = c.createImageData(86, 86);
  for (let i = 0; i < 86 * 86; i++) {
    const x = ((i % 86) - 42.5) / 43,
      y = (42.5 - Math.floor(i / 86)) / 43,
      z = 1 - x * x - y * y;
    if (z >= 0)
      d.data.set(
        [
          128 + 127 * x,
          128 + 127 * y * (balik ? -1 : 1),
          128 + 127 * Math.sqrt(z),
          255,
        ],
        i * 4,
      );
  }
  c.putImageData(d, 0, 0);
}

export function Material({
  p,
  f,
  l,
  ubah,
  t,
  tutup,
  setF,
  setPutar,
}: Studio & { tutup: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null),
    layar = useRef<HTMLCanvasElement>(null),
    wadah = useRef<HTMLDivElement>(null);
  const [tab, pilihTab] = useState<Pilihan>("lampu"),
    [lihat, pandang] = useState<Tampilan>("hasil");
  const [draf, sunting] = useState<Draf>(() => ({
    m: bacaMaterial(p),
    warna: {},
  }));
  const { m } = draf;
  const riwayat = useRef<Draf[]>([]),
    depan = useRef<Draf[]>([]);
  const [bingkai, pilih] = useState(f),
    [putar, main] = useState(false);
  const [pesan, status] = useState(""),
    [sibuk, tunggu] = useState(false),
    batal = useRef(false);
  const [lampu, aktif] = useState(0),
    sorot = m.lampu[lampu];
  const [kanal, sasar] = useState<Target>("normal"),
    [alat, aturAlat] = useState("arah");
  const [diameter, ukuran] = useState(1),
    [hapus, hapusCat] = useState(false);
  const [cat, pilihCat] = useState("#ffc451"),
    [nilai, aturNilai] = useState(0.75),
    [licin, aturLicin] = useState(0.58);
  const [arah, aturArah] = useState([0.4, 0.25]);
  const [simX, cerminX] = useState(false),
    [simY, cerminY] = useState(false);
  const [model, gantiModel] = useState<Segitiga[]>(() => kubus()),
    [primitif, tandai] = useState(true);
  const [orbit, putarModel] = useState([-0.62, 0.48]),
    [aksi, tujuan] = useState("orbit");
  const [tekstur, tunjuk] = useState(-1),
    [tile, aturTile] = useState([p.w, p.h, 0]);
  const [mesin, pilihMesin] = useState<Mesin>("biasa"),
    [format, tipe] = useState("png");
  const [semua, aturSemua] = useState(false),
    [isiKosong, aturIsi] = useState(true);
  const [konfirmasi, peringatkan] = useState(false);
  const [mode3d, gantiDimensi] = useState(false);
  const kontrol = useRef<{
    x: number;
    y: number;
    o: number[];
    awal: Draf;
    akhir: number;
    lampu?: number;
  } | null>(null);

  const namaK: Record<Target, string> = {
    dasar: t("Warna dasar", "Base color"),
    normal: "Normal",
    spekular: t("Spekular", "Specular"),
    emisi: t("Emisi", "Emission"),
    tinggi: t("Tinggi", "Height"),
    logam: t("Logam", "Metallic"),
    kasar: t("Kekasaran", "Roughness"),
    oklusi: t("Oklusi", "Occlusion"),
  };
  const tabulasi: [Pilihan, string][] = [
    ["lampu", t("Cahaya", "Lights")],
    ["kuas", t("Lukis", "Paint")],
    ["model", "3D"],
    ["ekspor", t("Ekspor", "Export")],
  ];
  const judul: Tampilan[] = ["asli", "kanal", "lapis", "hasil"];
  const ubahan = riwayat.current.length > 0;
  useEffect(() => {
    if (lampu >= m.lampu.length) aktif(0);
  }, [m.lampu.length, lampu]);
  function rekam(asal = draf) {
    riwayat.current = [...riwayat.current, asal].slice(-20);
    depan.current = [];
    peringatkan(false);
  }
  function perbarui(data: Partial<MaterialPBR>, simpan = true) {
    if (simpan) rekam();
    sunting((a) => ({ ...a, m: { ...a.m, ...data } }));
  }
  function aturLampu(x: Partial<typeof sorot>, indeks = lampu, simpan = true) {
    if (simpan) rekam();
    sunting((a) => ({
      ...a,
      m: {
        ...a.m,
        lampu: a.m.lampu.map((l, i) => (i === indeks ? { ...l, ...x } : l)),
      },
    }));
  }
  function undo(maju = false) {
    const asal = maju ? depan : riwayat,
      tuju = maju ? riwayat : depan;
    const lama = asal.current.pop();
    if (lama) {
      tuju.current.push(draf);
      sunting(lama);
      aktif(0);
    }
  }
  function terapkan(q: Proyek) {
    q.meta = { ...q.meta, material: m };
    for (const [i, sel] of Object.entries(draf.warna)) q.lapis[l].sel[+i] = sel;
  }
  function selesai() {
    ubah(terapkan);
    setF(bingkai);
    tutup();
  }
  function kembali() {
    if (sibuk) {
      batal.current = true;
      return;
    }
    if (ubahan && !konfirmasi) {
      peringatkan(true);
      return;
    }
    tutup();
  }
  useEffect(() => {
    setPutar(false);
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    if (!putar) return;
    const id = setTimeout(
      () => pilih((v) => (v + 1) % p.durasi.length),
      p.durasi[bingkai],
    );
    return () => clearTimeout(id);
  }, [putar, bingkai, p.durasi]);
  const q = useMemo(() => {
    const salin = {
      ...p,
      lapis: p.lapis.map((a, i) =>
        i === l ? { ...a, sel: a.sel.slice() } : a,
      ),
    };
    terapkan(salin);
    return salin;
  }, [p, draf, l]);
  const a = useMemo(() => dasar(q, bingkai), [p, bingkai, draf.warna, l]);
  const peta = useMemo(
    () => terangi(a, p.w, p.h, m, bingkai),
    [a, p.w, p.h, m, bingkai],
  );
  const tampilan = useMemo(() => {
    if (lihat === "hasil") return peta.bakar;
    if (lihat === "asli" || kanal === "dasar") return a;
    const raw = m.kanal[kanal][bingkai];
    let hasil: Uint8ClampedArray;
    if (kanal === "normal") hasil = peta.n;
    else if (kanal === "spekular") hasil = peta.s;
    else if (kanal === "emisi") hasil = peta.e;
    else {
      hasil = new Uint8ClampedArray(a.length);
      const offset = { tinggi: 0, oklusi: 0, kasar: 1, logam: 2 }[kanal];
      for (let k = 0; k < a.length; k += 4) {
        const cat = raw?.[k / 4],
          v = cat
            ? parseInt(cat.slice(1, 3), 16)
            : kanal === "tinggi"
              ? 0.2126 * a[k] + 0.7152 * a[k + 1] + 0.0722 * a[k + 2]
              : peta.orm[k + offset];
        hasil.set([v, v, v, cat ? 255 : a[k + 3]], k);
      }
    }
    if (lihat === "kanal") return hasil;
    const gabung = a.slice();
    for (let k = 0; k < a.length; k += 4) {
      for (let i = 0; i < 3; i++)
        gabung[k + i] = hasil[k + i] * 0.65 + a[k + i] * 0.35;
      gabung[k + 3] = Math.max(hasil[k + 3], a[k + 3] * 0.45);
    }
    return gabung;
  }, [peta, lihat, kanal, a, bingkai, m]);
  const proyeksi3D = useMemo(
    () =>
      mode3d
        ? proyeksi(model, ukuranModel, orbit[0], orbit[1], p.w, p.h)
        : null,
    [mode3d, model, orbit, p.w, p.h],
  );
  useEffect(() => {
    const c = layar.current!.getContext("2d")!;
    if (proyeksi3D) {
      const d = c.createImageData(ukuranModel, ukuranModel);
      proyeksi3D.texel.forEach((i, k) => {
        if (i < 0) return;
        const j = i * 4;
        if (tekstur === i) d.data.set([255, 210, 48, 255], k * 4);
        else if (!tampilan[j + 3]) {
          const v = ((i % p.w) + Math.floor(i / p.w)) % 2 === 0 ? 82 : 105;
          d.data.set([v, v, v + 12, 255], k * 4);
        } else d.data.set(tampilan.subarray(j, j + 4), k * 4);
      });
      c.putImageData(d, 0, 0);
    } else {
      const d = c.createImageData(p.w, p.h);
      d.data.set(tampilan);
      c.putImageData(d, 0, 0);
    }
  }, [tampilan, proyeksi3D, tekstur, p.w, p.h]);
  const [ruang, luas] = useState([460, 360]);
  useEffect(() => {
    const ro = new ResizeObserver(([uk]) =>
      luas([uk.contentRect.width, uk.contentRect.height]),
    );
    ro.observe(wadah.current!);
    return () => ro.disconnect();
  }, []);
  const w = mode3d ? ukuranModel : p.w,
    h = mode3d ? ukuranModel : p.h,
    skala = Math.max(0.001, Math.min((ruang[0] - 42) / w, (ruang[1] - 42) / h));
  const normal = arahWarna(
    arah[0],
    arah[1],
    Math.sqrt(Math.max(0, 1 - arah[0] ** 2 - arah[1] ** 2)),
    m.negatifY,
  );
  const tinta =
    kanal === "normal"
      ? alat === "datar"
        ? "#8080ff"
        : normal
      : kanal === "emisi" || kanal === "dasar"
        ? cat
        : kanal === "spekular"
          ? "#" + heksa(nilai) + heksa(licin) + "00"
          : "#" + heksa(nilai).repeat(3);
  function oles(x: number, y: number, ke: number) {
    const g = kontrol.current!;
    if (kanal === "dasar" && p.lapis[l].kunci) {
      status(t("Lapisan terkunci", "Layer locked"));
      return;
    }
    const sel =
      kanal === "dasar"
        ? draf.warna[bingkai] || p.lapis[l].sel[bingkai]
        : m.kanal[kanal][bingkai];
    const isi = sel?.slice() ?? Array(p.w * p.h).fill("");
    const r = Math.floor(diameter / 2);
    const lama = g.akhir < 0 ? ke : g.akhir;
    const jarak = Math.max(
      1,
      Math.abs((lama % p.w) - x),
      Math.abs(Math.floor(lama / p.w) - y),
    );
    for (let k = 1; k <= jarak; k++) {
      const tengahX = Math.round(
        (lama % p.w) * (1 - k / jarak) + (x * k) / jarak,
      );
      const tengahY = Math.round(
        Math.floor(lama / p.w) * (1 - k / jarak) + (y * k) / jarak,
      );
      for (let v = -r; v <= r; v++)
        for (let u = -r; u <= r; u++) {
          if (u * u + v * v > (r + 0.3) ** 2) continue;
          const xx = tengahX + u,
            yy = tengahY + v;
          if (xx < 0 || xx >= p.w || yy < 0 || yy >= p.h) continue;
          for (const dx of simX ? [1, -1] : [1])
            for (const dy of simY ? [1, -1] : [1]) {
              const kol = dx === 1 ? xx : p.w - 1 - xx,
                bar = dy === 1 ? yy : p.h - 1 - yy;
              const i = bar * p.w + kol;
              let hasil = tinta;
              if (kanal === "normal") {
                const vektor = (j: number) => [
                  peta.n[4 * j] - 128,
                  peta.n[4 * j + 1] - 128,
                  peta.n[4 * j + 2] - 128,
                ];
                if (alat === "arah")
                  hasil = arahWarna(
                    arah[0] * dx,
                    arah[1] * dy,
                    Math.sqrt(Math.max(0, 1 - arah[0] ** 2 - arah[1] ** 2)),
                    m.negatifY,
                  );
                if (alat === "angkat" || alat === "tekan") {
                  const kekuatan = alat === "angkat" ? 1 : -1;
                  hasil = arahWarna(
                    dx * u * kekuatan,
                    -dy * v * kekuatan,
                    Math.max(1, r * 0.65),
                    m.negatifY,
                  );
                }
                if (alat === "halus") {
                  const rata = [0, 0, 0];
                  for (const o of [
                    i,
                    i - p.w,
                    i + p.w,
                    ...(kol ? [i - 1] : []),
                    ...(kol + 1 < p.w ? [i + 1] : []),
                  ])
                    if (peta.n[o * 4 + 3])
                      vektor(o).forEach((v, j) => (rata[j] += v));
                  hasil = arahWarna(rata[0], rata[1], rata[2] || 1);
                }
              }
              if (kanal === "dasar" && p.lapis[l].alfa && !isi[i]) continue;
              isi[i] = hapus ? "" : hasil;
            }
        }
    }
    g.akhir = ke;
    if (kanal === "dasar")
      sunting({ ...draf, warna: { ...draf.warna, [bingkai]: isi } });
    else
      perbarui(
        {
          sumber:
            kanal === "normal"
              ? "kuas"
              : kanal === "tinggi"
                ? "tinggi"
                : m.sumber,
          hidup: { ...m.hidup, [kanal]: true },
          kanal: { ...m.kanal, [kanal]: { ...m.kanal[kanal], [bingkai]: isi } },
        },
        false,
      );
  }
  const [tw, th, indeks] = tile,
    kolom = Math.floor(p.w / tw),
    baris = Math.floor(p.h / th);
  const sah =
    tw > 0 &&
    th > 0 &&
    Number.isInteger(tw) &&
    Number.isInteger(th) &&
    p.w % tw === 0 &&
    p.h % th === 0 &&
    indeks >= 0 &&
    indeks < kolom * baris &&
    Number.isInteger(indeks);
  function sentuh(e: PointerEvent<HTMLElement>, awal = false, nomor?: number) {
    if (sibuk) return;
    const r = layar.current!.getBoundingClientRect();
    const x = batas((e.clientX - r.left) / r.width, 0, 0.999999),
      y = batas((e.clientY - r.top) / r.height, 0, 0.999999);
    const posisi = Math.floor(y * h) * w + Math.floor(x * w);
    const i = proyeksi3D ? proyeksi3D.texel[posisi] : posisi;
    if (awal) {
      e.currentTarget.setPointerCapture(e.pointerId);
      main(false);
      status("");
      kontrol.current = {
        x: e.clientX,
        y: e.clientY,
        o: orbit,
        awal: draf,
        akhir: -1,
        lampu: nomor,
      };
    }
    const g = kontrol.current;
    if (!g) return;
    if (g.lampu !== undefined || e.shiftKey || (!mode3d && tab === "lampu")) {
      if (!sorot && g.lampu === undefined) return;
      const j = g.lampu ?? lampu;
      if (awal) {
        aktif(j);
        rekam();
      }
      aturLampu({ x, y }, j, false);
      return;
    }
    if (mode3d && aksi === "orbit") {
      putarModel([
        g.o[0] + (e.clientX - g.x) * 0.013,
        g.o[1] + (e.clientY - g.y) * 0.013,
      ]);
      return;
    }
    if (i < 0) {
      g.akhir = -1;
      return;
    }
    if (e.altKey) {
      if (kanal === "normal") {
        const [x, y] = bacaArah(
          "#" +
            Array.from(peta.n.slice(4 * i, 4 * i + 3), (v) =>
              heksa(v / 255),
            ).join(""),
          m.negatifY,
        );
        aturArah([x, y]);
        aturAlat("arah");
      } else if (kanal === "emisi" || kanal === "dasar")
        pilihCat(
          "#" +
            Array.from(a.slice(4 * i, 4 * i + 3), (v) => heksa(v / 255)).join(
              "",
            ),
        );
      else {
        aturNilai(tampilan[4 * i] / 255);
        aturLicin(tampilan[4 * i + 1] / 255);
      }
      return;
    }
    if (mode3d && aksi === "ubin" && proyeksi3D) {
      if (!awal || !sah) return;
      const sisi = proyeksi3D.muka[posisi];
      gantiModel(
        potongUV(
          model,
          primitif ? [sisi, sisi ^ 1] : [sisi],
          indeks % kolom,
          Math.floor(indeks / kolom),
          kolom,
          baris,
        ),
      );
      return;
    }
    if ((mode3d && aksi === "pilih") || (!mode3d && tab !== "kuas")) {
      tunjuk(i);
      return;
    }
    if (awal) rekam();
    oles(i % p.w, Math.floor(i / p.w), i);
  }
  async function proses(fn: () => Promise<void>) {
    tunggu(true);
    status("");
    main(false);
    batal.current = false;
    try {
      await fn();
      status(
        batal.current ? t("Dibatalkan", "Cancelled") : t("Selesai", "Done"),
      );
    } catch (e) {
      status(String(e));
    } finally {
      tunggu(false);
    }
  }
  async function buat(satu = false) {
    const hasil = { ...m.kanal.normal };
    const daftar = semua && !satu ? q.durasi.map((_, i) => i) : [bingkai];
    for (const i of daftar) {
      if (batal.current) return;
      hasil[i] = normalBingkai(
        dasar(q, i),
        q.w,
        q.h,
        m,
        i,
        satu ? false : isiKosong,
      );
      if (daftar.length > 1) {
        status(i + 1 + " / " + daftar.length);
        await tahapan();
      }
    }
    perbarui({
      kanal: { ...m.kanal, normal: hasil },
      sumber: "kuas",
      hidup: { ...m.hidup, normal: true },
    });
    sasar("normal");
    pandang("kanal");
  }
  async function ekspor() {
    const f = bingkai;
    const berkas: Record<string, Uint8Array> = {};
    if (format === "3d")
      return unduh(p.nama + "-3D.zip", await paketMaterial(q, f, mesin));
    if (format === "glb") {
      const { n, e, orm } = petaMaterial(q, f, "godot");
      return unduh(
        p.nama + ".glb",
        tulisGlb(
          model,
          await Promise.all([gambar(q, f), n, orm, e].map((v) => biner(v))),
        ),
      );
    }
    if (format === "kanal")
      return unduh(
        p.nama + "_" + kanal + ".png",
        await biner(lukisData(tampilan, p.w, p.h)),
      );
    const hasil = format === "peta" ? null : proyekBakar(q);
    const daftar = format === "png" ? [f] : p.durasi.map((_, i) => i);
    for (const i of daftar) {
      if (batal.current) return;
      status(i + 1 + " / " + daftar.length);
      if (format === "peta") {
        const { n, e, s } = petaMaterial(q, i, mesin);
        const nama = String(i + 1).padStart(4, "0");
        for (const [aksen, c] of [
          ["", gambar(q, i)],
          ["_n", n],
          ["_s", s],
          ["_e", e],
        ] as const)
          berkas[nama + aksen + ".png"] = await biner(c);
      } else bakarBingkai(q, hasil!, i);
      await tahapan();
    }
    if (batal.current) return;
    if (format === "peta") {
      berkas["durasi.json"] = strToU8(JSON.stringify(p.durasi));
      return unduh(p.nama + "-PBR.zip", zipSync(berkas, { level: 1 }));
    }
    await unduh(
      p.nama + "-PBR." + (format === "sheet" ? "png" : format),
      await enkode(hasil!, f, format),
    );
  }
  function putarNormal(sudut: number) {
    const isi =
      m.kanal.normal[bingkai] ?? normalBingkai(a, p.w, p.h, m, bingkai, false);
    const hasil = isi.map((v) =>
      v ? cerminNormal(v, false, false, sudut * (m.negatifY ? -1 : 1)) : "",
    );
    perbarui({
      sumber: "kuas",
      kanal: { ...m.kanal, normal: { ...m.kanal.normal, [bingkai]: hasil } },
    });
  }
  function gantiTab(v: Pilihan) {
    pilihTab(v);
    main(false);
    status("");
    if (v === "lampu") {
      gantiDimensi(false);
      pandang("hasil");
    }
    if (v === "model") {
      gantiDimensi(true);
      tujuan("orbit");
      pandang("hasil");
    }
    if (v === "kuas") {
      pandang("lapis");
      tujuan("lukis");
    }
  }
  const jumlahSisi = useMemo(() => {
    if (!proyeksi3D || tekstur < 0) return 0;
    const sisi = new Set<number>();
    proyeksi3D.texel.forEach((i, k) => {
      if (i === tekstur) sisi.add(proyeksi3D.muka[k]);
    });
    return sisi.size;
  }, [proyeksi3D, tekstur]);
  const bidang = (k: Target) => (
    <button
      key={k}
      aria-pressed={kanal === k}
      onClick={() => {
        sasar(k);
        pandang(k === "dasar" ? "asli" : "lapis");
      }}
    >
      {namaK[k]}
      {k !== "dasar" && m.kanal[k][bingkai] ? " •" : ""}
    </button>
  );
  return (
    <dialog
      ref={dialog}
      className="mt"
      aria-label={t("Material dan cahaya", "Materials and lights")}
      onCancel={(e) => {
        e.preventDefault();
        kembali();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if ((e.ctrlKey || e.metaKey) && !sibuk) {
          if (["z", "y"].includes(e.key)) {
            e.preventDefault();
            undo(e.shiftKey || e.key === "y");
          }
          if (e.key === "s") {
            e.preventDefault();
            selesai();
          }
        }
      }}
    >
      <header>
        <Box size={19} />
        <strong>{t("Material dan cahaya", "Materials and lights")}</strong>
        <span>
          {p.nama} · {p.w} × {p.h}
        </span>
        <div />
        <button
          title={t("Urungkan", "Undo")}
          disabled={!ubahan || sibuk}
          onClick={() => undo()}
        >
          <RotateCcw size={16} />
        </button>
        <button
          title={t("Ulangi", "Redo")}
          disabled={!depan.current.length || sibuk}
          onClick={() => undo(true)}
        >
          <RotateCw size={16} />
        </button>
        <button className="mt-primer" onClick={selesai} disabled={sibuk}>
          <Check size={15} />
          {t("Terapkan", "Apply")}
        </button>
        <button aria-label={t("Tutup", "Close")} onClick={kembali}>
          <X size={19} />
        </button>
      </header>
      <section className="mt-kiri">
        <nav>
          {judul.map((v, i) => (
            <button
              key={v}
              aria-pressed={lihat === v}
              onClick={() => pandang(v)}
            >
              {
                [
                  t("Asli", "Original"),
                  namaK[kanal],
                  t("Paduan", "Overlay"),
                  t("Hasil", "Lit"),
                ][i]
              }
            </button>
          ))}
          <div />
          <button
            aria-pressed={mode3d}
            onClick={() => {
              gantiDimensi(!mode3d);
              tujuan(tab === "kuas" ? "lukis" : "orbit");
            }}
          >
            <Box size={15} />
            3D
          </button>
        </nav>
        <div ref={wadah} className="mt-area">
          <div
            className={"mt-lembar" + (mode3d ? " mt-model" : "")}
            style={{ width: w * skala, height: h * skala }}
            onPointerDown={(e) => sentuh(e, true)}
            onPointerMove={(e) => sentuh(e)}
            onLostPointerCapture={() => (kontrol.current = null)}
          >
            <canvas ref={layar} width={w} height={h} />
            {!mode3d &&
              tab === "lampu" &&
              m.lampu.map(
                (v, i) =>
                  v.aktif && (
                    <button
                      key={i}
                      className="mt-titik"
                      style={{
                        left: v.x * 100 + "%",
                        top: v.y * 100 + "%",
                        color: v.warna,
                      }}
                      aria-pressed={lampu === i}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        sentuh(e, true, i);
                      }}
                    >
                      {i + 1}
                    </button>
                  ),
              )}
          </div>
        </div>
        <footer>
          <button
            onClick={() =>
              pilih((bingkai + p.durasi.length - 1) % p.durasi.length)
            }
          >
            <ArrowLeft size={15} />
          </button>
          <button
            title={t("Putar", "Play")}
            disabled={p.durasi.length === 1}
            onClick={() => main(!putar)}
          >
            {putar ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button onClick={() => pilih((bingkai + 1) % p.durasi.length)}>
            <ArrowRight size={15} />
          </button>
          <input
            type="range"
            aria-label={t("Bingkai", "Frame")}
            min={0}
            max={p.durasi.length - 1}
            value={bingkai}
            onChange={(e) => pilih(+e.target.value)}
          />
          <span>
            {bingkai + 1} / {p.durasi.length}
          </span>
        </footer>
      </section>
      <aside>
        <nav>
          {tabulasi.map(([v, nama]) => (
            <button
              key={v}
              aria-pressed={tab === v}
              disabled={sibuk}
              onClick={() => gantiTab(v)}
            >
              {nama}
            </button>
          ))}
        </nav>
        <fieldset disabled={sibuk}>
          {tab === "lampu" && (
            <>
              <h3>
                <Sun size={15} />
                {t("Sumber cahaya", "Light sources")}
                <div />
                <button
                  disabled={m.lampu.length < 2}
                  aria-label={t("Hapus lampu", "Delete light")}
                  onClick={() => {
                    perbarui({ lampu: m.lampu.filter((_, i) => i !== lampu) });
                    aktif(0);
                  }}
                >
                  <Minus size={15} />
                </button>
                <button
                  disabled={m.lampu.length >= 16}
                  aria-label={t("Tambah lampu", "Add light")}
                  onClick={() => {
                    perbarui({
                      lampu: [...m.lampu, lampuBaru(0.5, 0.5, "#ff934f")],
                    });
                    aktif(m.lampu.length);
                  }}
                >
                  <Plus size={15} />
                </button>
              </h3>
              <div className="mt-baris">
                {m.lampu.map((v, i) => (
                  <button
                    key={i}
                    aria-pressed={i === lampu}
                    onClick={() => aktif(i)}
                  >
                    <i style={{ background: v.warna }} />
                    {i + 1}
                  </button>
                ))}
              </div>
              {sorot && (
                <>
                  <div className="mt-baris">
                    <button
                      aria-label={t("Aktifkan lampu", "Enable light")}
                      onClick={() => aturLampu({ aktif: !sorot.aktif })}
                    >
                      {sorot.aktif ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>
                    <input
                      aria-label={t("Warna lampu", "Light color")}
                      type="color"
                      value={sorot.warna}
                      onChange={(e) => aturLampu({ warna: e.target.value })}
                    />
                    <select
                      value={sorot.jenis}
                      onChange={(e) =>
                        aturLampu({ jenis: e.target.value as "arah" | "titik" })
                      }
                    >
                      <option value="titik">{t("Titik", "Point")}</option>
                      <option value="arah">
                        {t("Matahari", "Directional")}
                      </option>
                    </select>
                  </div>
                  {rentang(
                    t("Daya", "Power"),
                    sorot.daya,
                    (daya) => aturLampu({ daya }),
                    0,
                    8,
                    0.05,
                  )}
                  {rentang(
                    t("Tinggi", "Height"),
                    sorot.z,
                    (z) => aturLampu({ z }),
                    0.05,
                    2,
                  )}
                  {sorot.jenis === "titik" &&
                    rentang(
                      t("Jangkauan", "Range"),
                      sorot.jarak,
                      (jarak) => aturLampu({ jarak }),
                      0.1,
                      3,
                    )}
                </>
              )}
              <small>
                {t(
                  "Seret nomor pada gambar untuk menempatkan lampu.",
                  "Drag a number on the artwork to place a light.",
                )}
              </small>
              <h3>{t("Lingkungan", "Scene")}</h3>
              {rentang(t("Sekitar", "Ambient"), m.sekitar, (sekitar) =>
                perbarui({ sekitar }),
              )}
              {rentang(
                t("Pijar emisi", "Bloom"),
                m.pijar,
                (pijar) => perbarui({ pijar }),
                0,
                3,
              )}
              {rentang("CRT", m.crt, (crt) => perbarui({ crt }))}
              {rentang(t("Kilau", "Specular"), m.kilau, (kilau) =>
                perbarui({ kilau }),
              )}
              {rentang(t("Kehalusan", "Smoothness"), m.halus, (halus) =>
                perbarui({ halus }),
              )}
              {rentang(t("Logam", "Metallic"), m.logam, (logam) =>
                perbarui({ logam }),
              )}
              <div className="mt-baris">
                <button
                  onClick={() =>
                    perbarui({ lampu: materialAwal().lampu, sekitar: 0.25 })
                  }
                >
                  {t("Laguna", "Lagoon")}
                </button>
                <button
                  onClick={() =>
                    perbarui({
                      lampu: [
                        lampuBaru(0.16, 0.24, "#ff6014", 3.5),
                        lampuBaru(0.68, 0.76, "#fc42be", 1.5),
                      ],
                      sekitar: 0.1,
                    })
                  }
                >
                  {t("Senja", "Sunset")}
                </button>
                <button
                  onClick={() =>
                    perbarui({
                      lampu: [lampuBaru(0.5, 0.1, "#5ab0ff", 1.8)],
                      sekitar: 0.05,
                    })
                  }
                >
                  {t("Bulan", "Moon")}
                </button>
              </div>
            </>
          )}
          {tab === "kuas" && (
            <>
              <div className="mt-baris">
                {(["dasar", ...kanalMaterial] as Target[]).map(bidang)}
              </div>
              <h3>
                {namaK[kanal]}
                <div />
                {kanal !== "dasar" &&
                  tombol(t("Aktif", "Enabled"), m.hidup[kanal], (v) =>
                    perbarui({ hidup: { ...m.hidup, [kanal]: v } }),
                  )}
              </h3>
              <div className="mt-baris">
                <button onClick={() => hapusCat(false)} aria-pressed={!hapus}>
                  <Brush size={15} />
                  {t("Kuas", "Brush")}
                </button>
                <button onClick={() => hapusCat(true)} aria-pressed={hapus}>
                  <Eraser size={15} />
                  {t("Hapus", "Erase")}
                </button>
                <code style={{ borderLeft: "16px solid " + tinta }}>
                  {tinta}
                </code>
              </div>
              {rentang(t("Ukuran", "Size"), diameter, ukuran, 1, 31, 2)}
              <div className="mt-baris">
                {tombol(t("Cermin X", "Mirror X"), simX, cerminX)}
                {tombol(t("Cermin Y", "Mirror Y"), simY, cerminY)}
              </div>
              {kanal === "normal" && (
                <>
                  <div className="mt-baris">
                    <canvas
                      className="mt-roda"
                      ref={(g) => rodaNormal(g, m.negatifY)}
                      width={86}
                      height={86}
                      onPointerDown={(e) => {
                        const r = e.currentTarget.getBoundingClientRect(),
                          x = ((e.clientX - r.left) / r.width) * 2 - 1,
                          y = 1 - ((e.clientY - r.top) / r.height) * 2;
                        const len = Math.max(1, Math.hypot(x, y));
                        aturArah([x / len, y / len]);
                        aturAlat("arah");
                        hapusCat(false);
                      }}
                    />
                    <select
                      aria-label={t("Kuas normal", "Normal brush")}
                      value={alat}
                      onChange={(e) => {
                        aturAlat(e.target.value);
                        if (
                          ["angkat", "tekan"].includes(e.target.value) &&
                          diameter < 3
                        )
                          ukuran(7);
                      }}
                    >
                      {["arah", "datar", "angkat", "tekan", "halus"].map(
                        (v, i) => (
                          <option key={v} value={v}>
                            {
                              [
                                t("Arah", "Direction"),
                                t("Datar", "Flat"),
                                t("Angkat", "Raise"),
                                t("Tekan", "Dent"),
                                t("Halus", "Smooth"),
                              ][i]
                            }
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                  <div className="mt-baris">
                    <button onClick={() => putarNormal(Math.PI / 2)}>
                      <RotateCcw size={14} />
                      90°
                    </button>
                    <button onClick={() => putarNormal(-Math.PI / 2)}>
                      <RotateCw size={14} />
                      90°
                    </button>
                    <small>{t("Vektor normal", "Normal vectors")}</small>
                  </div>
                </>
              )}
              {kanal === "dasar" && <small>{p.lapis[l].nama}</small>}
              {kanal === "emisi" || kanal === "dasar" ? (
                <input
                  type="color"
                  value={cat}
                  aria-label={t("Warna kuas", "Brush color")}
                  onChange={(e) => pilihCat(e.target.value)}
                />
              ) : (
                kanal !== "normal" &&
                rentang(t("Nilai", "Value"), nilai, aturNilai)
              )}
              {kanal === "spekular" && (
                <>
                  {rentang(t("Kehalusan", "Smoothness"), licin, aturLicin)}
                  <button
                    onClick={() => {
                      aturNilai(0);
                      hapusCat(false);
                    }}
                  >
                    {t("Tanpa kilau", "No highlight")}
                  </button>
                </>
              )}
              {kanal === "emisi" && (
                <>
                  <small>
                    {t(
                      "Pilih warna sumber yang memancarkan cahaya.",
                      "Select emitting source colors.",
                    )}
                  </small>
                  <div className="mt-baris">
                    {q.palet.map((v, i) => (
                      <button
                        key={i}
                        title={v}
                        aria-pressed={m.warnaPijar.includes(v)}
                        onClick={() =>
                          perbarui({
                            warnaPijar: m.warnaPijar.includes(v)
                              ? m.warnaPijar.filter((x) => x !== v)
                              : [...m.warnaPijar, v],
                          })
                        }
                      >
                        <i style={{ background: v }} />
                      </button>
                    ))}
                  </div>
                </>
              )}
              <small>
                {t(
                  "Alt + klik untuk mengambil sampel. Shift + seret untuk menggeser lampu.",
                  "Alt + click to sample. Shift + drag to move the light.",
                )}
              </small>
            </>
          )}
          {(tab === "kuas" || tab === "model") && (
            <>
              <h3>{t("Sumber normal", "Normal source")}</h3>
              <select
                value={m.sumber}
                onChange={(e) =>
                  perbarui({ sumber: e.target.value as MaterialPBR["sumber"] })
                }
              >
                <option value="kuas">
                  {t("Kuas dan siluet", "Paint and silhouette")}
                </option>
                <option value="ceruk">{t("Siluet", "Silhouette")}</option>
                <option value="tinggi">
                  {t("Dari tinggi", "From height")}
                </option>
              </select>
              {m.sumber === "tinggi" ? (
                <>
                  {rentang(
                    "Relief",
                    m.relief,
                    (relief) => perbarui({ relief }),
                    0,
                    16,
                    0.25,
                  )}
                  {tombol(
                    t("Ulangi tekstur", "Tile texture"),
                    m.berulang,
                    (berulang) => perbarui({ berulang }),
                  )}
                </>
              ) : (
                <>
                  <select
                    value={m.profil}
                    onChange={(e) =>
                      perbarui({
                        profil: e.target.value as MaterialPBR["profil"],
                      })
                    }
                  >
                    <option value="bulat">{t("Bulat", "Round")}</option>
                    <option value="datar">{t("Landai", "Soft")}</option>
                    <option value="sudut">{t("Sudut", "Angular")}</option>
                  </select>
                  {rentang(
                    t("Lebar", "Width"),
                    m.lebar,
                    (lebar) => perbarui({ lebar }),
                    1,
                    32,
                    1,
                  )}
                  {rentang(
                    t("Kekuatan", "Strength"),
                    m.kekuatan,
                    (kekuatan) => perbarui({ kekuatan }),
                    0,
                    5,
                    0.1,
                  )}
                </>
              )}
              {rentang(
                t("Ambang alfa", "Alpha cutoff"),
                m.ambang,
                (ambang) => perbarui({ ambang }),
                1,
                255,
                1,
              )}
              {tombol("−Y · DirectX", m.negatifY, (negatifY) =>
                perbarui({ negatifY }),
              )}
              {tombol(t("Semua bingkai", "All frames"), semua, aturSemua)}
              {tombol(
                t("Isi piksel kosong saja", "Fill gaps only"),
                isiKosong,
                aturIsi,
              )}
              <button onClick={() => proses(() => buat())}>
                {t("Buat normal", "Generate normals")}
              </button>
              {m.sumber === "tinggi" && (
                <button onClick={() => proses(() => buat(true))}>
                  {t("Salin relief ke kuas", "Refine from height")}
                </button>
              )}
            </>
          )}
          {tab === "model" && (
            <>
              <h3>
                {model.length} △ · {primitif ? t("Kubus", "Cube") : "GLB"}
              </h3>
              <label className="mt-impor">
                {t("Buka GLB", "Open GLB")}
                <input
                  type="file"
                  accept=".glb"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    void proses(async () => {
                      if (file.size > 67108864) throw Error("64 MiB");
                      gantiModel(bacaGlb(await file.arrayBuffer()));
                      tandai(false);
                      tunjuk(-1);
                    });
                  }}
                />
              </label>
              <div className="mt-baris">
                {["orbit", "lukis", "pilih", "ubin"].map((v, i) => (
                  <button
                    key={v}
                    aria-pressed={aksi === v}
                    onClick={() => tujuan(v)}
                  >
                    {
                      [
                        "Orbit",
                        t("Lukis", "Paint"),
                        t("Cari", "Locate"),
                        t("Ubin", "Tiles"),
                      ][i]
                    }
                  </button>
                ))}
              </div>
              {aksi === "lukis" && (
                <div className="mt-baris">
                  {(["dasar", ...kanalMaterial] as Target[]).map(bidang)}
                </div>
              )}
              {aksi === "pilih" && tekstur >= 0 && (
                <small>
                  X {tekstur % p.w} · Y {Math.floor(tekstur / p.w)} ·{" "}
                  {jumlahSisi} △
                </small>
              )}
              {aksi === "ubin" && (
                <>
                  <div className="mt-baris">
                    {["W", "H", "#"].map((n, i) => (
                      <label key={n}>
                        {n}
                        <input
                          type="number"
                          value={tile[i]}
                          min={i === 2 ? 0 : 1}
                          onChange={(e) =>
                            aturTile(
                              tile.map((v, j) =>
                                j === i ? +e.target.value : v,
                              ),
                            )
                          }
                        />
                      </label>
                    ))}
                  </div>
                  <small>
                    {sah
                      ? t(
                          "Klik bidang untuk memasang ubin.",
                          "Click a face to assign a tile.",
                        )
                      : t(
                          "Gunakan ukuran pembagi kanvas dan indeks dari nol.",
                          "Use divisors of canvas size and a zero-based index.",
                        )}
                  </small>
                </>
              )}
              <small>
                {t(
                  "Simpan perubahan UV sebagai GLB sebelum menutup.",
                  "Save UV edits as GLB before closing.",
                )}
              </small>
            </>
          )}
          {tab === "ekspor" && (
            <>
              <h3>
                <Download size={16} /> {t("Keluaran", "Output")}
              </h3>
              <select value={format} onChange={(e) => tipe(e.target.value)}>
                <option value="peta">
                  {t("Peta PBR semua bingkai", "PBR maps for all frames")} · ZIP
                </option>
                <option value="3d">
                  {t("Material 3D", "3D material")} · ZIP
                </option>
                <option value="glb">GLB · UV</option>
                <option value="kanal">
                  {t("Tampilan 2D", "2D view")} · PNG
                </option>
                {["png", "gif", "webp", "apng", "sheet", "zip"].map((v) => (
                  <option key={v} value={v}>
                    {t("Pencahayaan", "Baked lighting")} · {v.toUpperCase()}
                  </option>
                ))}
              </select>
              {["peta", "3d"].includes(format) && (
                <select
                  aria-label={t("Mesin", "Engine")}
                  value={mesin}
                  onChange={(e) => pilihMesin(e.target.value as Mesin)}
                >
                  <option value="biasa">PNG</option>
                  <option value="godot">Godot</option>
                  <option value="unity">Unity</option>
                  <option value="unreal">Unreal</option>
                </select>
              )}
              <button className="mt-primer" onClick={() => proses(ekspor)}>
                <Download size={15} />
                {t("Unduh", "Download")}
              </button>
              <small>
                {t(
                  "Ekspor memakai pengaturan yang terlihat. Terapkan untuk menyimpannya dalam proyek.",
                  "Exports use the current settings. Apply to save them in your project.",
                )}
              </small>
              <h3>
                <Layers size={16} />
                {t("Hasil sebagai lapisan", "Bake to layer")}
              </h3>
              <button
                onClick={() => {
                  ubah((d) => {
                    terapkan(d);
                    const lap = lapisan("PBR", p.w, p.h, p.durasi.length);
                    lap.sel[bingkai] = piksel(peta.bakar);
                    d.lapis.push(lap);
                  });
                  setF(bingkai);
                  tutup();
                }}
              >
                <Save size={15} />
                {t("Tambahkan bingkai ini", "Add this frame")}
              </button>
            </>
          )}
        </fieldset>
        {konfirmasi && (
          <div className="mt-alert">
            <span>{t("Buang perubahan?", "Discard edits?")}</span>
            <button onClick={tutup}>{t("Buang", "Discard")}</button>
            <button onClick={() => peringatkan(false)}>
              {t("Batal", "Cancel")}
            </button>
          </div>
        )}
        {(pesan || sibuk) && (
          <div role="status" className="mt-alert">
            {pesan}
            {sibuk && (
              <button onClick={() => (batal.current = true)}>
                {t("Batal", "Cancel")}
              </button>
            )}
          </div>
        )}
      </aside>
    </dialog>
  );
}
