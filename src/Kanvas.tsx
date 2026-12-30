import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import {
  Pencil,
  Eraser,
  PaintBucket,
  Pipette,
  Minus,
  Square,
  Circle,
  Type,
  Hand,
  Move,
  SquareDashed,
  Copy,
  Stamp,
  SprayCan,
  Blend,
  Shuffle,
  Lasso,
  WandSparkles,
  Spline,
  Grid3X3,
  Maximize,
  Plus,
  FlipHorizontal2,
  FlipVertical2,
  Columns2,
  SlidersHorizontal,
  Contrast,
  Sun,
  ArrowLeftRight,
  Check,
  Trash2,
  ChevronDown,
  CircleDashed,
  Grip,
  ScanLine,
  X,
  Shapes,
  type LucideIcon,
} from "lucide-react";
import type { Studio } from "./model";
import { gambar } from "./inti";
import { paletAktif, paletAsal } from "./palet";
import {
  bacaPiksel,
  banjir,
  batas,
  campur,
  elips,
  garis,
  nomor,
  poligon,
  potong,
  tempel,
  ubahTepi,
  type Titik,
  type Wilayah,
  type Potongan,
} from "./piksel";
import "./kanvas.css";

const daftar = {
  pensil: [Pencil, "Pensil", "Pencil", "B"],
  hapus: [Eraser, "Penghapus", "Eraser", "E"],
  isi: [PaintBucket, "Ember cat", "Fill", "G"],
  pipet: [Pipette, "Pipet", "Eyedropper", "I"],
  garis: [Minus, "Garis", "Line", "L"],
  kotak: [Square, "Persegi", "Rectangle", "R"],
  elips: [Circle, "Elips", "Ellipse", "O"],
  kurva: [Spline, "Kurva", "Curve", "Q"],
  teks: [Type, "Teks", "Text", "T"],
  gradasi: [Blend, "Gradasi", "Gradient", "D"],
  pilih: [SquareDashed, "Seleksi", "Select", "M"],
  oval: [CircleDashed, "Seleksi elips", "Oval selection", ""],
  laso: [Lasso, "Laso", "Lasso", ""],
  tongkat: [WandSparkles, "Tongkat ajaib", "Magic wand", "W"],
  pindah: [Move, "Pindah", "Move", "P"],
  tangan: [Hand, "Geser", "Pan", "H"],
  pola: [Grip, "Pola selang", "Dither", ""],
  semprot: [SprayCan, "Semprot", "Spray", ""],
  nada: [Sun, "Gelap terang", "Shade", ""],
  acak: [Shuffle, "Acak", "Jumble", ""],
  cap: [Stamp, "Stempel", "Stamp", ""],
} as const;
type Alat = keyof typeof daftar;
type Goresan = {
  alat: Alat;
  awal: Titik;
  akhir: Titik;
  isi: string[];
  sumber: string[];
  warna: string;
  jalur: Titik[];
  layar: Titik;
  geser: Titik;
  salin: boolean;
  area: Wilayah | null;
  tekanan: number;
  toleransi: number;
};
const alatSemua = Object.keys(daftar) as Alat[];
const selektor: Alat[] = ["pilih", "oval", "laso", "tongkat"];
const kuas: Alat[] = [
  "pensil",
  "hapus",
  "semprot",
  "pola",
  "nada",
  "acak",
  "garis",
  "kurva",
  "kotak",
  "elips",
];
const bentuk = [
  "kotak",
  "bulat",
  "silang",
  "miring",
  "datar",
  "tegak",
  "wajik",
];
const bentukEn = [
  "Square",
  "Round",
  "Cross",
  "Diagonal",
  "Flat",
  "Vertical",
  "Diamond",
];
const nol = { x: 0, y: 0 };
let papan: Potongan | undefined;

export function Kanvas({
  p,
  l,
  f,
  warna,
  kedua,
  setWarna,
  setKedua,
  bawang,
  ubah,
  t,
  putar,
  setPutar,
}: Studio) {
  const { w, h } = p;
  const lapis = p.lapis[l],
    sel = lapis.sel[f];
  const [alat, pasang] = useState<Alat>("pensil");
  const [bukaan, buka] = useState("");
  const [ukuran, setUkuran] = useState<Record<string, number>>({
    semprot: 7,
    teks: 12,
  });
  const besar = ukuran[alat] || 1;
  const gantiBesar = (n: number) =>
    setUkuran({ ...ukuran, [alat]: batas(Math.round(n), 1, 128) });
  const [jenis, setJenis] = useState(0);
  const [simX, setX] = useState(false),
    [simY, setY] = useState(false);
  const [penuh, setPenuh] = useState(false),
    [abu, setAbu] = useState(false);
  const [kisi, setKisi] = useState(0),
    [pisah, setPisah] = useState(false);
  const [tekan, setTekan] = useState(true),
    [rapi, setRapi] = useState(false);
  const [stabil, setStabil] = useState(0);
  const [isiTeks, setTeks] = useState("PixelCraft");
  const [diagonal, setDiagonal] = useState(false),
    [celah, setCelah] = useState(false),
    [tepi, setTepi] = useState(0);
  const [gabung, setGabung] = useState(true),
    [ambang, setAmbang] = useState(0);
  const [lengkung, setLengkung] = useState(40);
  const [koleksi, setKoleksi] = useState<Potongan[]>([]),
    [cap, setCap] = useState(0);
  const [zoom, setZoom] = useState(1),
    [geser, setGeser] = useState(nol);
  const [bidang, setBidang] = useState({ w: 1, h: 1 });
  const [pos, setPos] = useState<Titik | null>(null);
  const [area, pilih] = useState<Wilayah | null>(null);
  const [pesan, setPesan] = useState("");
  const [revisi, gambarUlang] = useState(0);
  const [spasi, setSpasi] = useState(false);
  const [semuaLapis, setSemuaLapis] = useState(false),
    [semuaBingkai, setSemuaBingkai] = useState(false);
  const [ubahBentuk, setBentuk] = useState({
    x: 0,
    y: 0,
    w,
    h,
    sudut: 0,
    balikX: false,
    balikY: false,
  });
  const ruang = useRef<HTMLDivElement>(null),
    kanvas = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement>(null),
    penanda = useRef<HTMLCanvasElement>(null);
  const aksi = useRef<Goresan | null>(null);
  const skala = Math.max(
    0.05,
    Math.min((bidang.w - 54) / w, (bidang.h - 54) / h) * zoom,
  );
  const tampil = useMemo(() => gambar(p, f), [p, f]);
  const piksel = useMemo(() => bacaPiksel(tampil), [tampil]);
  const [ambilTampilan, aturSampel] = useState(false);
  const asli = useMemo(
    () => (p.meta?.varianAktif ? bacaPiksel(gambar(paletAsal(p), f)) : piksel),
    [p, f, piksel],
  );
  const sampel = useMemo(
    () =>
      gabung
        ? ambilTampilan
          ? piksel
          : asli
        : ambilTampilan
          ? sel.map(paletAktif(p))
          : sel,
    [gabung, ambilTampilan, piksel, asli, p, sel],
  );
  const daerah = aksi.current?.area ?? area;
  const kunci = lapis.kunci || !lapis.terlihat;
  const paskan = () => {
    setZoom(1);
    setGeser(nol);
  };
  const tukar = () => {
    setWarna(kedua);
    setKedua(warna);
  };
  const info = (s: string) => {
    setPesan(s);
    window.setTimeout(() => setPesan((lama) => (lama === s ? "" : lama)), 2200);
  };
  const terkunci = () => {
    if (kunci)
      info(t("Lapisan terkunci atau tersembunyi", "Layer locked or hidden"));
    return kunci;
  };
  function pilihAlat(a: Alat) {
    pasang(a);
    buka("");
  }
  function bersihkan(data: string[]) {
    if (!area) data.fill("");
    else for (const i of area) data[i] = "";
  }
  function salin(potongJuga = false) {
    papan = potong(sel, w, h, area);
    if (potongJuga && !terkunci()) ubah((q) => bersihkan(q.lapis[l].sel[f]));
    info(t("Piksel disalin", "Pixels copied"));
  }
  function simpanCap() {
    setKoleksi([potong(sel, w, h, area), ...koleksi].slice(0, 16));
    setCap(0);
    pilih(null);
    pilihAlat("cap");
  }
  function masukTransformasi() {
    const a = potong(sel, w, h, area);
    setBentuk({
      x: a.x,
      y: a.y,
      w: a.w,
      h: a.h,
      sudut: 0,
      balikX: false,
      balikY: false,
    });
    buka("transformasi");
  }
  function terapkan() {
    const a = ubahBentuk;
    if (terkunci()) return;
    const baru = tempel(
      [],
      w,
      h,
      potong(sel, w, h, area),
      a.x,
      a.y,
      a.w,
      a.h,
      a.sudut,
      a.balikX,
      a.balikY,
    );
    if (!baru.size) {
      info(t("Di luar kanvas", "Outside canvas"));
      return;
    }
    ubah((q) => {
      const selesai = new Set<string[]>();
      q.lapis.forEach((lap, i) => {
        if (lap.kunci || !lap.terlihat || (!semuaLapis && i !== l)) return;
        lap.sel.forEach((data, j) => {
          if ((!semuaBingkai && j !== f) || selesai.has(data)) return;
          selesai.add(data);
          const bagian = potong(data, w, h, area);
          bersihkan(data);
          tempel(
            data,
            w,
            h,
            bagian,
            a.x,
            a.y,
            a.w,
            a.h,
            a.sudut,
            a.balikX,
            a.balikY,
          );
        });
      });
    });
    pilih(baru);
    buka("");
  }

  useLayoutEffect(() => {
    const elemen = ruang.current!;
    const pantau = new ResizeObserver(() =>
      setBidang({ w: elemen.clientWidth, h: elemen.clientHeight }),
    );
    pantau.observe(elemen);
    return () => pantau.disconnect();
  }, []);
  useEffect(() => {
    pilih(null);
    paskan();
  }, [w, h]);
  useEffect(() => {
    const lepas = () => setSpasi(false);
    const naik = (e: KeyboardEvent) => {
      if (e.code === "Space") lepas();
    };
    const tombol = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement)?.closest(
          "input,textarea,select,[contenteditable=true]",
        ) ||
        document.querySelector('dialog[open],[role="dialog"]') ||
        aksi.current
      )
        return;
      const k = e.key.toLowerCase(),
        pintas = e.ctrlKey || e.metaKey;
      const a = alatSemua.find((i) => daftar[i][3] === k.toUpperCase());
      if (pintas) {
        if (k === "d") pilih(null);
        else if (k === "a") pilih(new Set(sel.keys()));
        else if (k === "c" || k === "x") salin(k === "x");
        else if (k === "v" && papan) {
          if (!terkunci()) {
            const data = sel.slice(),
              asal = papan;
            pilih(
              tempel(
                data,
                w,
                h,
                asal,
                Math.min(asal.x, w - 1),
                Math.min(asal.y, h - 1),
              ),
            );
            ubah((q) => {
              const tujuan = q.lapis[l].sel[f];
              for (let i = 0; i < data.length; i++) tujuan[i] = data[i];
            });
            pasang("pindah");
          }
        } else return;
      } else if (k === "escape") {
        if (bukaan) buka("");
        else pilih(null);
      } else if (k === "delete" && area) {
        if (!terkunci()) ubah((q) => bersihkan(q.lapis[l].sel[f]));
      } else if (k === "x") tukar();
      else if (k === "v") {
        if (e.shiftKey) setPisah(!pisah);
        else setAbu(!abu);
      } else if (k === "0") paskan();
      else if (k === "+" || k === "=" || k === "-")
        setZoom(batas(zoom * (k === "-" ? 0.8 : 1.25), 0.1, 64));
      else if (k === "[" || k === "]") gantiBesar(besar + (k === "[" ? -1 : 1));
      else if (k === " ") setSpasi(true);
      else if (a && !e.altKey) pilihAlat(a);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", tombol);
    window.addEventListener("keyup", naik);
    window.addEventListener("blur", lepas);
    return () => {
      window.removeEventListener("keydown", tombol);
      window.removeEventListener("keyup", naik);
      window.removeEventListener("blur", lepas);
    };
  });

  useLayoutEffect(() => {
    const g = aksi.current;
    const konteks = kanvas.current!.getContext("2d")!;
    konteks.clearRect(0, 0, w, h);
    if (bawang && f > 0 && !putar) {
      konteks.globalAlpha = 0.32;
      konteks.drawImage(gambar(p, f - 1), 0, 0);
      konteks.globalAlpha = 1;
    }
    // Pratinjau goresan tidak menyentuh riwayat hingga pena dilepas.
    if (g && g.alat !== "tangan" && !selektor.includes(g.alat)) {
      const lapisan = p.lapis.slice();
      const bingkai = lapis.sel.slice();
      bingkai[f] = g.isi;
      lapisan[l] = { ...lapis, sel: bingkai };
      konteks.drawImage(gambar({ ...p, lapis: lapisan }, f), 0, 0);
    } else konteks.drawImage(tampil, 0, 0);
    if (mini.current) {
      const kecil = mini.current.getContext("2d")!;
      kecil.clearRect(0, 0, w, h);
      kecil.drawImage(kanvas.current!, 0, 0);
    }
    const tanda = penanda.current!.getContext("2d")!;
    tanda.clearRect(0, 0, w, h);
    tanda.fillStyle = "#28cfff55";
    if (daerah)
      for (const i of daerah) {
        const x = i % w,
          y = Math.floor(i / w);
        tanda.fillStyle =
          x === 0 ||
          x === w - 1 ||
          !daerah.has(i - 1) ||
          !daerah.has(i + 1) ||
          !daerah.has(i - w) ||
          !daerah.has(i + w)
            ? "#02e8ff9c"
            : "#28cfff22";
        tanda.fillRect(x, y, 1, 1);
      }
  }, [revisi, tampil, daerah, bawang, f, l, p, w, h, lapis, putar, pisah]);

  function lukis(g: Goresan, b: Titik) {
    const a = g.awal,
      jenisAlat = g.alat,
      isi = g.isi,
      awal = a.y * w + a.x;
    const kiri = Math.min(a.x, b.x),
      kanan = Math.max(a.x, b.x),
      atas = Math.min(a.y, b.y),
      bawah = Math.max(a.y, b.y);
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const n = Math.max(1, Math.round(besar * g.tekanan));
    function titik(x: number, y: number, c = g.warna) {
      const i = nomor(x, y, w, h);
      if (i < 0 || (area && !area.has(i)) || (lapis.alfa && !sel[i])) return;
      if (jenisAlat === "hapus") c = "";
      if (jenisAlat === "pola" && (x + y) % 2) c = kedua;
      if (jenisAlat === "nada")
        c = sel[i]
          ? campur(sel[i], g.warna === warna ? "#ffffff" : "#000000", 0.18)
          : "";
      if (jenisAlat === "acak") {
        const j = nomor(
          x + Math.floor(Math.random() * 3) - 1,
          y + Math.floor(Math.random() * 3) - 1,
          w,
          h,
        );
        if (j < 0 || (area && !area.has(j))) return;
        c = isi[j];
        isi[j] = isi[i];
      }
      isi[i] = c;
    }
    function cermin(x: number, y: number, c = g.warna) {
      titik(x, y, c);
      if (simX) titik(w - 1 - x, y, c);
      if (simY) titik(x, h - 1 - y, c);
      if (simX && simY) titik(w - 1 - x, h - 1 - y, c);
    }
    function sapu(x: number, y: number) {
      if (jenisAlat === "cap") {
        const stempel = koleksi[cap];
        if (stempel)
          stempel.isi.forEach((s, k) => {
            if (s)
              cermin(
                x + (k % stempel.w) - Math.floor(stempel.w / 2),
                y + Math.floor(k / stempel.w) - Math.floor(stempel.h / 2),
                s,
              );
          });
        return;
      }
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const u = Math.abs(i - (n - 1) / 2),
            v = Math.abs(j - (n - 1) / 2);
          if (jenisAlat === "semprot") {
            if (Math.random() > 0.16 || u * u + v * v > (n * n) / 4) continue;
          } else if (
            (jenis === 1 && u * u + v * v > (n * n) / 4) ||
            (jenis === 2 && Math.min(u, v) > 0.5) ||
            (jenis === 3 && i + j !== n - 1) ||
            (jenis === 4 && v > 0.5) ||
            (jenis === 5 && u > 0.5) ||
            (jenis === 6 && u + v > n / 2)
          )
            continue;
          cermin(x + i - Math.floor(n / 2), y + j - Math.floor(n / 2));
        }
    }
    if (jenisAlat === "isi" || jenisAlat === "tongkat") {
      const wilayah = banjir(
        g.sumber,
        w,
        h,
        awal,
        g.toleransi,
        diagonal,
        celah,
        tepi,
      );
      if (jenisAlat === "tongkat") g.area = wilayah;
      else {
        g.isi = sel.slice();
        for (const i of wilayah)
          if ((!area || area.has(i)) && (!lapis.alfa || sel[i]))
            g.isi[i] = g.warna;
      }
    } else if (
      jenisAlat === "pilih" ||
      jenisAlat === "oval" ||
      jenisAlat === "laso"
    ) {
      const hasil: Wilayah = new Set();
      if (jenisAlat === "laso") {
        g.jalur.push(b);
        g.area = poligon(g.jalur, w, h);
      } else {
        if (jenisAlat === "oval")
          elips(a, b, true, (x, y) => hasil.add(y * w + x));
        else
          for (let y = atas; y <= bawah; y++)
            for (let x = kiri; x <= kanan; x++) hasil.add(y * w + x);
        g.area = hasil;
      }
    } else if (jenisAlat === "pindah") {
      const bagian = potong(sel, w, h, area);
      g.isi = sel.slice();
      if (!g.salin) bersihkan(g.isi);
      g.area = tempel(g.isi, w, h, bagian, bagian.x + dx, bagian.y + dy);
    } else if (
      ["garis", "kotak", "elips", "gradasi", "kurva", "teks"].includes(
        jenisAlat,
      )
    ) {
      for (let i = 0; i < sel.length; i++) isi[i] = sel[i];
      if (jenisAlat === "garis") garis(a, b, sapu);
      else if (jenisAlat === "elips") elips(a, b, penuh, sapu);
      else if (jenisAlat === "kotak") {
        for (let y = atas; y <= bawah; y++) {
          if (penuh || y === atas || y === bawah)
            garis({ x: kiri, y }, { x: kanan, y }, sapu);
          else {
            sapu(kiri, y);
            sapu(kanan, y);
          }
        }
      } else if (jenisAlat === "kurva") {
        const langkah = 2 * Math.max(Math.abs(dx), Math.abs(dy), 1);
        let lalu = a;
        for (let k = 1; k <= langkah; k++) {
          const u = k / langkah,
            kontrol = (4 * u * (1 - u) * lengkung) / 100;
          const baru = {
            x: Math.round(a.x + dx * u - dy * kontrol),
            y: Math.round(a.y + dy * u + dx * kontrol),
          };
          garis(lalu, baru, sapu);
          lalu = baru;
        }
      } else if (jenisAlat === "gradasi") {
        const warnaRamp = Array.from({ length: 32 }, (_, i) =>
          campur(g.warna, kedua, i / 31),
        );
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            const u =
              ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1);
            titik(x, y, warnaRamp[batas(Math.round(u * 31), 0, 31)]);
          }
      } else {
        const teks = document.createElement("canvas");
        teks.width = w;
        teks.height = h;
        const ctx = teks.getContext("2d")!;
        ctx.font = "bold " + besar + "px monospace";
        ctx.textBaseline = "top";
        ctx.fillText(isiTeks, b.x, b.y);
        const data = ctx.getImageData(0, 0, w, h).data;
        for (let i = 0; i < w * h; i++)
          if (data[i * 4 + 3] >= 100) cermin(i % w, Math.floor(i / w));
      }
    } else {
      const sebelumnya = g.akhir;
      garis(sebelumnya, b, (x, y) => {
        if (rapi && jenisAlat === "pensil" && n === 1 && !simX && !simY) {
          const akhir = g.jalur.at(-1),
            lalu = g.jalur.at(-2);
          if (akhir?.x === x && akhir.y === y) return;
          if (
            akhir &&
            lalu &&
            Math.abs(lalu.x - x) === 1 &&
            Math.abs(lalu.y - y) === 1 &&
            (akhir.x === x || akhir.y === y)
          ) {
            const i = akhir.y * w + akhir.x;
            isi[i] = sel[i];
            g.jalur.pop();
          }
          g.jalur.push({ x, y });
        }
        sapu(x, y);
      });
    }
    g.akhir = b;
    gambarUlang((n) => n + 1);
  }

  function koordinat(e: PointerEvent) {
    const r = kanvas.current!.getBoundingClientRect();
    return {
      x: Math.floor(((e.clientX - r.left) * w) / r.width),
      y: Math.floor(((e.clientY - r.top) * h) / r.height),
    };
  }
  function mulai(e: PointerEvent<HTMLDivElement>) {
    if (aksi.current) return;
    if (bukaan) {
      buka("");
      return;
    }
    const a = koordinat(e);
    const mode: Alat =
      e.button === 1 || spasi ? "tangan" : e.altKey ? "pipet" : alat;
    const i = nomor(a.x, a.y, w, h);
    if (i < 0 && mode !== "tangan") return;
    if (mode === "pipet") {
      const s = sampel[i];
      if (s) (e.button === 2 ? setKedua : setWarna)(s);
      return;
    }
    if (mode !== "tangan" && !selektor.includes(mode) && terkunci()) return;
    if (mode === "cap" && !koleksi[cap]) {
      info(
        t(
          "Buat stempel dari seleksi terlebih dahulu",
          "Make a stamp from a selection first",
        ),
      );
      return;
    }
    if (putar) setPutar(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    const g: Goresan = {
      alat: mode,
      awal: a,
      akhir: a,
      isi: sel.slice(),
      sumber: gabung ? asli : sel,
      warna: e.button === 2 ? kedua : warna,
      jalur: [],
      layar: { x: e.clientX, y: e.clientY },
      geser,
      salin: e.shiftKey,
      area,
      tekanan: e.pointerType === "pen" && tekan ? e.pressure : 1,
      toleransi: ambang,
    };
    aksi.current = g;
    if (mode !== "tangan") lukis(g, a);
  }
  function gerak(e: PointerEvent<HTMLDivElement>) {
    const g = aksi.current;
    const b = koordinat(e);
    setPos(nomor(b.x, b.y, w, h) >= 0 ? b : null);
    if (!g || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    if (g.alat === "tangan") {
      setGeser({
        x: g.geser.x + e.clientX - g.layar.x,
        y: g.geser.y + e.clientY - g.layar.y,
      });
      return;
    }
    b.x = batas(b.x, 0, w - 1);
    b.y = batas(b.y, 0, h - 1);
    if (g.alat === "isi" || g.alat === "tongkat") {
      g.toleransi = batas(ambang + Math.round(e.clientX - g.layar.x), 0, 255);
    } else if (g.akhir.x === b.x && g.akhir.y === b.y && g.alat !== "semprot")
      return;
    if (tekan && e.pointerType === "pen") g.tekanan = e.pressure;
    if (
      stabil &&
      ["pensil", "hapus", "nada", "pola", "semprot"].includes(g.alat)
    ) {
      b.x = Math.round(g.akhir.x + (b.x - g.akhir.x) / (1 + stabil * 0.5));
      b.y = Math.round(g.akhir.y + (b.y - g.akhir.y) / (1 + stabil * 0.5));
    }
    lukis(g, b);
  }
  function selesai(e: PointerEvent<HTMLDivElement>) {
    const g = aksi.current;
    if (!g || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    aksi.current = null;
    gambarUlang((n) => n + 1);
    if (e.type === "pointercancel" || g.alat === "tangan") return;
    if (g.alat === "pindah" || selektor.includes(g.alat))
      pilih(g.area?.size ? g.area : null);
    if (
      !selektor.includes(g.alat) &&
      !kunci &&
      g.isi.some((s, i) => s !== sel[i])
    ) {
      ubah((q) => {
        const data = q.lapis[l].sel[f];
        for (let i = 0; i < data.length; i++) data[i] = g.isi[i];
      });
    }
  }

  const nama = (a: Alat) => t(daftar[a][1], daftar[a][2]);
  const tombol = (
    Ikon: LucideIcon,
    judul: string,
    klik: () => void,
    aktif?: boolean,
    teks?: string,
  ) => (
    <button
      type="button"
      aria-label={judul}
      title={judul}
      aria-pressed={aktif}
      onClick={klik}
    >
      <Ikon size={16} />
      {teks}
    </button>
  );
  const centang = (
    judul: string,
    aktif: boolean,
    ganti: (nilai: boolean) => void,
  ) => (
    <label>
      <input
        type="checkbox"
        checked={aktif}
        onChange={(e) => ganti(e.target.checked)}
      />
      {judul}
    </label>
  );
  const opsi = () => buka(bukaan === "opsi" ? "" : "opsi");
  const ubahZoom = (rasio: number) => {
    const baru = batas(zoom * rasio, 0.1, 64);
    setGeser({ x: (geser.x * baru) / zoom, y: (geser.y * baru) / zoom });
    setZoom(baru);
  };
  const adaUkuran = kuas.includes(alat) || alat === "teks";
  const ukuranKanvas = {
    width: w * skala,
    height: h * skala,
    transform: "translate(" + geser.x + "px," + geser.y + "px)",
  };
  const ukuranPenanda = kuas.includes(alat) ? besar : 1;
  return (
    <div className="pc-pelukis" onContextMenu={(e) => e.preventDefault()}>
      <div
        className="pc-alat"
        role="toolbar"
        aria-label={t("Peralatan", "Tools")}
      >
        {alatSemua.map((a, i) => {
          const [Ikon, , , pintas] = daftar[a];
          const judul = nama(a) + (pintas ? " (" + pintas + ")" : "");
          return (
            <div key={a} className={[4, 10, 16].includes(i) ? "pc-batas" : ""}>
              <button
                title={judul}
                aria-label={judul}
                aria-pressed={alat === a}
                onClick={() => pilihAlat(a)}
              >
                <Ikon size={18} strokeWidth={1.75} />
              </button>
            </div>
          );
        })}
        {tombol(
          Shapes,
          t("Transformasi", "Transform"),
          masukTransformasi,
          bukaan === "transformasi",
        )}
        <div className="pc-tinta">
          <label
            style={{ background: warna }}
            title={t("Warna utama", "Foreground")}
          >
            <input
              type="color"
              value={warna.slice(0, 7)}
              onChange={(e) => setWarna(e.target.value)}
            />
          </label>
          <label
            style={{ background: kedua }}
            title={t("Warna kedua", "Background")}
          >
            <input
              type="color"
              value={kedua.slice(0, 7)}
              onChange={(e) => setKedua(e.target.value)}
            />
          </label>
          {tombol(
            ArrowLeftRight,
            t("Tukar warna (X)", "Swap colors (X)"),
            tukar,
          )}
        </div>
      </div>
      <div className="pc-opsi">
        <button
          onClick={opsi}
          className="pc-nama"
          aria-expanded={bukaan === "opsi"}
        >
          {nama(alat)}
          <ChevronDown size={13} />
        </button>
        {adaUkuran && (
          <>
            <div className="pc-angka">
              {tombol(Minus, t("Perkecil kuas", "Decrease size"), () =>
                gantiBesar(besar - 1),
              )}
              <input
                aria-label={t("Ukuran", "Size")}
                type="number"
                min="1"
                max="128"
                value={besar}
                onChange={(e) => gantiBesar(+e.target.value)}
              />
              px
              {tombol(Plus, t("Perbesar kuas", "Increase size"), () =>
                gantiBesar(besar + 1),
              )}
            </div>
            <input
              className="pc-slider"
              aria-label={t("Ukuran", "Size")}
              type="range"
              min="1"
              max={Math.max(32, besar)}
              value={besar}
              onChange={(e) => gantiBesar(+e.target.value)}
            />
          </>
        )}
        {alat === "teks" && (
          <input
            className="pc-kata"
            value={isiTeks}
            onChange={(e) => setTeks(e.target.value)}
          />
        )}
        {alat === "kurva" && (
          <input
            aria-label={t("Lengkung", "Curvature")}
            type="range"
            min="-100"
            max="100"
            value={lengkung}
            onChange={(e) => setLengkung(+e.target.value)}
          />
        )}
        {(alat === "kotak" || alat === "elips") &&
          centang(t("Isi", "Solid"), penuh, setPenuh)}
        {(alat === "isi" || alat === "tongkat") && (
          <label>
            {t("Toleransi", "Tolerance")}{" "}
            <input
              type="number"
              min="0"
              max="255"
              value={aksi.current?.toleransi ?? ambang}
              onChange={(e) => setAmbang(batas(+e.target.value, 0, 255))}
            />
          </label>
        )}
        {alat === "cap" && (
          <>
            <button onClick={simpanCap}>
              <Plus size={14} />
              {t("Buat cap", "New stamp")}
            </button>
            {!!koleksi.length && (
              <select value={cap} onChange={(e) => setCap(+e.target.value)}>
                {koleksi.map((v, i) => (
                  <option key={i} value={i}>
                    {i + 1} · {v.w}×{v.h}
                  </option>
                ))}
              </select>
            )}
          </>
        )}
        {alat === "pipet" &&
          centang(t("Semua lapisan", "All layers"), gabung, setGabung)}
        {alat === "pipet" &&
          !!p.meta?.varianAktif &&
          centang(
            t("Warna tampilan", "Display color"),
            ambilTampilan,
            aturSampel,
          )}
        {alat === "pindah" && (
          <span>Shift + {t("seret untuk menyalin", "drag to copy")}</span>
        )}
        {tombol(
          SlidersHorizontal,
          t("Pengaturan alat", "Tool settings"),
          opsi,
          bukaan === "opsi",
        )}
        <div className="pc-spacer" />
        {tombol(
          FlipHorizontal2,
          t("Simetri mendatar", "Horizontal symmetry"),
          () => setX(!simX),
          simX,
        )}
        {tombol(
          FlipVertical2,
          t("Simetri tegak", "Vertical symmetry"),
          () => setY(!simY),
          simY,
        )}
        {tombol(
          Grid3X3,
          t("Kisi piksel / isometrik / mati", "Pixel / isometric grid / off"),
          () => setKisi((kisi + 1) % 3),
          !!kisi,
        )}
        {tombol(
          Contrast,
          t("Skala abu-abu (V)", "Grayscale (V)"),
          () => setAbu(!abu),
          abu,
        )}
        {tombol(
          Columns2,
          t("Tampilan ganda (Shift+V)", "Split view (Shift+V)"),
          () => setPisah(!pisah),
          pisah,
        )}
      </div>
      {bukaan && (
        <div className="pc-popup">
          <div>
            <strong>
              {bukaan === "opsi"
                ? t("Pengaturan alat", "Tool settings")
                : t("Transformasi", "Transform")}
            </strong>
            {tombol(X, t("Tutup", "Close"), () => buka(""))}
          </div>
          {bukaan === "opsi" ? (
            <>
              <label>
                {t("Bentuk kuas", "Brush shape")}
                <select
                  value={jenis}
                  onChange={(e) => setJenis(+e.target.value)}
                >
                  {bentuk.map((s, i) => (
                    <option key={s} value={i}>
                      {t(s, bentukEn[i])}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("Stabilitas", "Stabilization")} {stabil}
                <input
                  type="range"
                  min="0"
                  max="3"
                  value={stabil}
                  onChange={(e) => setStabil(+e.target.value)}
                />
              </label>
              {centang(t("Tekanan pena", "Pen pressure"), tekan, setTekan)}
              {centang(
                t("Rapikan sudut pensil 1 px", "Clean pencil corners at 1 px"),
                rapi,
                setRapi,
              )}
              <strong>{t("Ember cat dan tongkat", "Fill and wand")}</strong>
              {centang(
                t("Sampel semua lapisan", "Sample all layers"),
                gabung,
                setGabung,
              )}
              {centang(
                t("Hubungkan diagonal", "Connect diagonals"),
                diagonal,
                setDiagonal,
              )}
              {centang(
                t("Tutup celah 1 px", "Bridge 1 px gaps"),
                celah,
                setCelah,
              )}
              <label>
                {t("Perluas tepi", "Expand edge")} {tepi} px
                <input
                  type="range"
                  min="-5"
                  max="5"
                  value={tepi}
                  onChange={(e) => setTepi(+e.target.value)}
                />
              </label>
            </>
          ) : (
            <>
              {(["x", "y", "w", "h", "sudut"] as const).map((k) => (
                <label key={k}>
                  {
                    {
                      x: "X",
                      y: "Y",
                      w: t("Lebar", "Width"),
                      h: t("Tinggi", "Height"),
                      sudut: t("Sudut °", "Angle °"),
                    }[k]
                  }
                  <input
                    type="number"
                    value={ubahBentuk[k]}
                    onChange={(e) =>
                      setBentuk({
                        ...ubahBentuk,
                        [k]: batas(
                          Math.trunc(+e.target.value),
                          k === "w" || k === "h" ? 1 : -8192,
                          8192,
                        ),
                      })
                    }
                  />
                </label>
              ))}
              <div>
                {tombol(
                  FlipHorizontal2,
                  t("Balik mendatar", "Flip horizontally"),
                  () =>
                    setBentuk({ ...ubahBentuk, balikX: !ubahBentuk.balikX }),
                  ubahBentuk.balikX,
                )}
                {tombol(
                  FlipVertical2,
                  t("Balik tegak", "Flip vertically"),
                  () =>
                    setBentuk({ ...ubahBentuk, balikY: !ubahBentuk.balikY }),
                  ubahBentuk.balikY,
                )}
                <button
                  onClick={() =>
                    setBentuk({
                      ...ubahBentuk,
                      x: Math.floor((w - ubahBentuk.w) / 2),
                      y: Math.floor((h - ubahBentuk.h) / 2),
                    })
                  }
                >
                  {t("Tengah", "Center")}
                </button>
              </div>
              {centang(
                t("Semua lapisan", "All layers"),
                semuaLapis,
                setSemuaLapis,
              )}
              {centang(
                t("Semua bingkai", "All frames"),
                semuaBingkai,
                setSemuaBingkai,
              )}
              {tombol(
                Check,
                t("Terapkan", "Apply"),
                terapkan,
                true,
                t("Terapkan", "Apply"),
              )}
            </>
          )}
        </div>
      )}
      <div className="pc-panggung">
        <div
          className="pc-ruang"
          ref={ruang}
          style={{
            cursor:
              spasi || alat === "tangan"
                ? "grab"
                : alat === "pindah"
                  ? "move"
                  : "crosshair",
          }}
          onPointerDown={mulai}
          onPointerMove={gerak}
          onPointerUp={selesai}
          onPointerCancel={selesai}
          onPointerLeave={() => setPos(null)}
          onWheel={(e) => ubahZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12)}
        >
          <div className="pc-kertas" style={ukuranKanvas}>
            <canvas
              ref={kanvas}
              width={w}
              height={h}
              style={{ filter: abu ? "grayscale(1)" : "none" }}
            />
            <canvas ref={penanda} width={w} height={h} />
            {kisi === 1 && (
              <div
                className="pc-kisi"
                style={{
                  backgroundSize:
                    (skala < 4 ? skala * 8 : skala) +
                    "px " +
                    (skala < 4 ? skala * 8 : skala) +
                    "px",
                }}
              />
            )}
            {kisi === 2 && (
              <div
                className="pc-iso"
                style={{ backgroundSize: skala * 8 + "px " + skala * 4 + "px" }}
              />
            )}
            {simX && <div className="pc-x" />}
            {simY && <div className="pc-y" />}
            {pos && !spasi && alat !== "tangan" && (
              <div
                className="pc-kursor"
                style={{
                  left: (pos.x - Math.floor(ukuranPenanda / 2)) * skala,
                  top: (pos.y - Math.floor(ukuranPenanda / 2)) * skala,
                  width: ukuranPenanda * skala,
                  height: ukuranPenanda * skala,
                }}
              />
            )}
          </div>
          {pos && alat === "pipet" && (
            <div className="pc-lup">
              {Array.from({ length: 49 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    background:
                      sampel[
                        nomor(
                          pos.x + (i % 7) - 3,
                          pos.y + Math.floor(i / 7) - 3,
                          w,
                          h,
                        )
                      ] || "transparent",
                  }}
                />
              ))}
              <span>{sampel[pos.y * w + pos.x] || "—"}</span>
            </div>
          )}
        </div>
        {pisah && (
          <div className="pc-belahan">
            <canvas ref={mini} width={w} height={h} />
          </div>
        )}
        {area && !bukaan && (
          <div className="pc-seleksi">
            <span>{area.size} px</span>
            {tombol(
              Move,
              t("Pindah", "Move"),
              () => pilihAlat("pindah"),
              alat === "pindah",
            )}
            {tombol(Shapes, t("Transformasi", "Transform"), masukTransformasi)}
            {tombol(Copy, t("Salin", "Copy"), () => salin())}
            {tombol(Stamp, t("Buat stempel", "Make stamp"), simpanCap)}
            {tombol(Minus, t("Perkecil seleksi", "Shrink selection"), () => {
              const hasil = ubahTepi(area, w, h, -1);
              pilih(hasil.size ? hasil : null);
            })}
            {tombol(Plus, t("Perbesar seleksi", "Grow selection"), () =>
              pilih(ubahTepi(area, w, h, 1)),
            )}
            {tombol(Trash2, t("Kosongkan", "Clear"), () => {
              if (!terkunci()) ubah((q) => bersihkan(q.lapis[l].sel[f]));
            })}
            {tombol(X, t("Batal pilih", "Deselect"), () => pilih(null))}
          </div>
        )}
        {pesan && (
          <div role="status" className="pc-info-alat">
            {pesan}
          </div>
        )}
      </div>
      <div className="pc-status">
        <ScanLine size={14} />
        <span>
          {w} × {h} px
        </span>
        <span className="pc-koor">
          {pos ? "X " + pos.x + "   Y " + pos.y : ""}
        </span>
        <div className="pc-spacer" />
        {tombol(Minus, t("Perkecil", "Zoom out"), () => ubahZoom(0.8))}
        <button onClick={paskan} title={t("Paskan", "Fit")}>
          {Math.round(skala * 100)}%
        </button>
        {tombol(Plus, t("Perbesar", "Zoom in"), () => ubahZoom(1.25))}
        {tombol(Maximize, t("Paskan (0)", "Fit (0)"), paskan)}
      </div>
    </div>
  );
}
