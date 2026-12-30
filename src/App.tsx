import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpFromLine,
  Check,
  ChevronDown,
  CircleHelp,
  FilePlus2,
  FolderOpen,
  Globe2,
  Image,
  Moon,
  PanelRight,
  Plus,
  Redo2,
  Save,
  Search,
  Sun,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { baru, contoh, gambar } from "./inti";
import { buka, ekspor, simpan } from "./berkas";
import { Kanvas } from "./Kanvas";
import { Inspektur, Linimasa } from "./Panel";
import { Material } from "./Material";
import { Otomasi } from "./Otomasi";
import { Peta } from "./Peta";
import { Rig } from "./Rig";
import { Sinkron } from "./Sinkron";
import { sinkronkan } from "./sinkronisasi";
import { Lanjutan } from "./Lanjutan";
import type { Proyek, Studio } from "./model";
import { catat, daftar, hapusDraf, type Draf } from "./draf";
import { tuangTinta } from "./tinta";
import "./studio.css";

type Tab = {
  id: string;
  p: Proyek;
  f: number;
  l: number;
  lalu: Proyek[];
  depan: Proyek[];
  berubah: boolean;
};
type Aksi = {
  nama: string;
  jalankan: () => void;
  tombol?: string;
  nonaktif?: boolean;
};
type Dialog =
  | "awal"
  | "baru"
  | "ekspor"
  | "perintah"
  | "bantuan"
  | "nama"
  | "riwayat"
  | "tur";
function kombinasi(e: {
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  key: string;
}) {
  return (
    (e.ctrlKey || e.metaKey ? "Ctrl " : "") +
    (e.shiftKey ? "Shift " : "") +
    (e.altKey ? "Alt " : "") +
    e.key.toUpperCase()
  );
}
function tabBaru(p: Proyek, id = crypto.randomUUID() as string): Tab {
  return {
    id,
    p,
    f: 0,
    l: p.lapis.length - 1,
    lalu: [],
    depan: [],
    berubah: false,
  };
}
function Miniatur({ p, f = 0 }: { p: Proyek; f?: number }) {
  const kotak = useRef<HTMLDivElement>(null);
  useEffect(() => {
    kotak.current?.replaceChildren(gambar(p, f));
  }, [p, f]);
  return <div className="pc-mini" ref={kotak} />;
}

function Menu({ aksi, tutup }: { aksi: Aksi[]; tutup: () => void }) {
  return (
    <div className="pc-daftar">
      {aksi.map((a) => (
        <button
          key={a.nama}
          disabled={a.nonaktif}
          onClick={() => {
            tutup();
            a.jalankan();
          }}
        >
          {a.nama}
          <kbd>{a.tombol}</kbd>
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState(() => [tabBaru(contoh())]);
  const [aktif, setAktif] = useState(tab[0].id);
  const kini = tab.find((a) => a.id === aktif) ?? tab[0];
  const { p, id, lalu, depan } = kini;
  const f = Math.max(0, Math.min(kini.f, p.durasi.length - 1));
  const l = Math.max(0, Math.min(kini.l, p.lapis.length - 1));
  const [warna, setWarna] = useState("#328aff"),
    [kedua, setKedua] = useState("#ffffff");
  const [putar, setPutar] = useState(false),
    [bawang, setBawang] = useState(false);
  const [fokus, setFokus] = useState(false),
    [panel, setPanel] = useState(false);
  const [menu, setMenu] = useState(""),
    [dialog, setDialog] = useState<Dialog | null>(null);
  const [cari, setCari] = useState(""),
    [pesan, setPesan] = useState("");
  const [nama, setNama] = useState(""),
    [lebar, setLebar] = useState(64),
    [tinggi, setTinggi] = useState(64);
  const [draf, setDraf] = useState<Draf[]>([]);
  const [tema, setTema] = useState(localStorage.getItem("pc-tema") || "gelap");
  const [bahasa, setBahasa] = useState(
    localStorage.getItem("pc-bahasa") || "id",
  );
  const t = useCallback(
    (id: string, en: string) => (bahasa === "id" ? id : en),
    [bahasa],
  );
  const berkas = useRef<HTMLInputElement>(null);
  const kotak = useRef<HTMLDialogElement>(null);
  const [tercatat, setTercatat] = useState<Proyek | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [langkah, setLangkah] = useState(0);
  const [pintasan, setPintasan] = useState<Record<string, string>>(() =>
    JSON.parse(localStorage.getItem("pc-pintasan") || "{}"),
  );
  const [rekam, setRekam] = useState("");
  const tur = [
    [
      ".pc-atas",
      t("Berkas dan perintah", "Files and commands"),
      t(
        "Mulai dengan Berkas untuk membuka gambar atau membuat proyek. Cari perintah menampilkan semua aksi utama.",
        "Use File to open an image or create a project. Search commands lists the main actions.",
      ),
    ],
    [
      ".pc-kanvas",
      t("Menggambar", "Drawing"),
      t(
        "Pilih pensil di kiri atau tekan B. Coba klik dan seret di atas gambar. Tekan 0 untuk menyesuaikan kanvas.",
        "Choose the pencil on the left or press B. Click and drag on the image. Press 0 to fit the canvas.",
      ),
    ],
    [
      ".pc-inspektur",
      t("Warna dan lapisan", "Colors and layers"),
      t(
        "Pilih warna dan lapisan aktif di sini. Tambahkan lapisan untuk menggambar di atas contoh tanpa mengubahnya.",
        "Choose the active color and layer here. Add a layer to draw over the sample without changing it.",
      ),
    ],
    [
      ".pc-linimasa",
      t("Gerak", "Motion"),
      t(
        "Pilih bingkai, duplikasi, ubah gambar, lalu putar animasi. Gunakan bayangan bingkai sebelumnya untuk menyelaraskan gerakan.",
        "Select a frame, duplicate it, edit the image, then play the animation. Use onion skinning to align the motion.",
      ),
    ],
    [
      ".pc-atas",
      t("Simpan dan bagikan", "Save and share"),
      t(
        "Simpan proyek untuk menyunting lagi. Ekspor PNG untuk gambar tunggal atau GIF untuk animasi. Klik logo untuk menemukan draf lokal.",
        "Save a project to edit again. Export PNG for a single image or GIF for animation. Click the logo to find local drafts.",
      ),
    ],
  ];
  useEffect(() => {
    if (dialog !== "tur") return;
    const area = document.querySelector(tur[langkah][0]);
    area?.classList.add("pc-sorot");
    setPanel(langkah === 2);
    return () => {
      area?.classList.remove("pc-sorot");
      setPanel(false);
    };
  }, [dialog, langkah]);

  const sunting = useCallback(
    (ubah: (isi: Tab) => Tab) => {
      setTab((semua) => semua.map((a) => (a.id === id ? ubah(a) : a)));
    },
    [id],
  );
  const setF = useCallback(
    (f: number) => sunting((a) => ({ ...a, f })),
    [sunting],
  );
  const setL = useCallback(
    (l: number) => sunting((a) => ({ ...a, l })),
    [sunting],
  );
  const ubah: Studio["ubah"] = useCallback(
    (aksi) => {
      sunting((a) => {
        const salin = structuredClone(a.p);
        aksi(salin);
        const ukuran = a.p.w * a.p.h * a.p.lapis.length * a.p.durasi.length;
        const batas = Math.max(1, Math.min(60, Math.floor(12000000 / ukuran)));
        return {
          ...a,
          p: salin,
          lalu: [...a.lalu, a.p].slice(-batas),
          depan: [],
          berubah: true,
        };
      });
    },
    [sunting],
  );
  const studio: Studio = {
    p,
    ubah,
    f,
    setF,
    l,
    setL,
    warna,
    setWarna,
    kedua,
    setKedua,
    t,
    bawang,
    setBawang,
    putar,
    setPutar,
  };
  function mundur() {
    setPutar(false);
    sunting((a) =>
      a.lalu.length
        ? {
            ...a,
            p: a.lalu.at(-1)!,
            lalu: a.lalu.slice(0, -1),
            depan: [a.p, ...a.depan],
            berubah: true,
          }
        : a,
    );
  }
  function maju() {
    setPutar(false);
    sunting((a) =>
      a.depan.length
        ? {
            ...a,
            p: a.depan[0],
            lalu: [...a.lalu, a.p],
            depan: a.depan.slice(1),
            berubah: true,
          }
        : a,
    );
  }
  function pilih(kode: string) {
    setAktif(kode);
    setPutar(false);
    setDialog(null);
  }
  function tambah(proyek: Proyek, kode?: string) {
    const a = tabBaru(proyek, kode);
    setTab((semua) =>
      semua.some((b) => b.id === a.id) ? semua : [...semua, a],
    );
    pilih(a.id);
  }
  function gagal(e: unknown) {
    setPesan(e instanceof Error ? e.message : String(e));
  }
  async function tutupTab(a: Tab) {
    if (a.berubah) {
      try {
        await catat(a.id, a.p);
      } catch (e) {
        gagal(e);
        return;
      }
    }
    // Jangan singkirkan suntingan baru yang masuk selagi IndexedDB menulis draf.
    const awal = tab.length === 1 ? tabBaru(contoh()) : undefined;
    setTab((semua) => {
      const sisa = semua.filter((b) => b.id !== a.id || b.p !== a.p);
      return sisa.length ? sisa : awal ? [awal] : semua;
    });
    if (awal) {
      pilih(awal.id);
      setDialog("awal");
    } else if (a.id === id) pilih(tab.find((b) => b.id !== id)!.id);
  }

  useEffect(() => {
    if (!kini.berubah) return;
    let berlaku = true;
    catat(id, p)
      .then(() => {
        if (berlaku) setTercatat(p);
      })
      .catch(() =>
        setPesan(
          t(
            "Gagal mencatat draf. Simpan berkas sekarang.",
            "Draft failed. Save your file now.",
          ),
        ),
      );
    return () => {
      berlaku = false;
    };
  }, [p, kini.berubah, id, t]);
  useEffect(() => {
    if (dialog) {
      kotak.current?.showModal();
      if (dialog === "awal") daftar().then(setDraf).catch(gagal);
      setPutar(false);
      setCari("");
      setRekam("");
    } else kotak.current?.close();
  }, [dialog]);
  useEffect(() => {
    if (!pesan) return;
    const waktu = setTimeout(() => setPesan(""), 4600);
    return () => clearTimeout(waktu);
  }, [pesan]);
  useEffect(() => {
    localStorage.setItem("pc-bahasa", bahasa);
    document.documentElement.lang = bahasa;
  }, [bahasa]);
  useEffect(() => {
    localStorage.setItem("pc-tema", tema);
  }, [tema]);
  useEffect(() => {
    const luar = (e: PointerEvent) => {
      if (!(e.target as Element).closest(".pc-menu")) setMenu("");
    };
    document.addEventListener("pointerdown", luar);
    return () => document.removeEventListener("pointerdown", luar);
  }, []);

  async function proses(kerja: () => Promise<unknown>) {
    if (sibuk) return;
    setSibuk(true);
    try {
      await kerja();
    } catch (e) {
      gagal(e);
    } finally {
      setSibuk(false);
    }
  }
  function impor(file?: File) {
    if (file) void proses(async () => tambah(await buka(file)));
  }
  const temaTerang =
    tema === "terang" ||
    (tema === "sistem" && matchMedia("(prefers-color-scheme: light)").matches);
  const gantiTema = (nama: string) => void tuangTinta(() => setTema(nama));
  const temaPilih = [
    ["gelap", t("Laut malam", "Midnight sea")],
    ["terang", t("Buih", "Sea foam")],
    ["sistem", t("Ikuti sistem", "System")],
    ["piksel", "Pixel"],
    ["karang", t("Karang", "Coral")],
    ["aurora", "Aurora"],
  ];
  const file: Aksi[] = [
    {
      nama: t("Proyek baru", "New project"),
      tombol: "Ctrl N",
      jalankan: () => {
        setNama(t("Tanpa judul", "Untitled"));
        setDialog("baru");
      },
    },
    {
      nama: t("Buka atau impor", "Open or import"),
      tombol: "Ctrl O",
      jalankan: () => berkas.current?.click(),
    },
    {
      nama: t("Simpan proyek", "Save project"),
      tombol: "Ctrl S",
      jalankan: () =>
        void proses(async () => {
          await simpan(p);
          await sinkronkan(p, id, true);
          setPesan(t("Proyek tersimpan", "Project saved"));
        }),
    },
    {
      nama: t("Ekspor", "Export"),
      tombol: "Ctrl E",
      jalankan: () => setDialog("ekspor"),
    },
    {
      nama: t("Ganti nama", "Rename"),
      jalankan: () => {
        setNama(p.nama);
        setDialog("nama");
      },
    },
    {
      nama: t("Beranda dan draf", "Home and drafts"),
      jalankan: () => setDialog("awal"),
    },
  ];
  const [alat, bukaAlat] = useState("");
  const [makro, pilihMakro] = useState("");
  const tutup = () => {
    bukaAlat("");
    pilihMakro("");
  };
  const panelAlat = { ...studio, tutup };
  const sinkron = async (q: Proyek) => {
    await sinkronkan(q, id, false);
  };
  const edit: Aksi[] = [
    {
      nama: t("Urungkan", "Undo"),
      tombol: "Ctrl Z",
      jalankan: mundur,
      nonaktif: !lalu.length,
    },
    {
      nama: t("Ulangi", "Redo"),
      tombol: "Ctrl Y",
      jalankan: maju,
      nonaktif: !depan.length,
    },
    { nama: t("Riwayat", "History"), jalankan: () => setDialog("riwayat") },
    {
      nama: t("Salin proyek", "Duplicate project"),
      jalankan: () => tambah({ ...structuredClone(p), nama: p.nama + " (2)" }),
    },
    {
      nama: t("Alat lanjutan", "Advanced tools"),
      jalankan: () => window.dispatchEvent(new Event("lanjutan")),
    },
    {
      nama: t("Material dan cahaya", "Materials and lights"),
      jalankan: () => bukaAlat("material"),
    },
    { nama: t("Peta ubin", "Tilemap"), jalankan: () => bukaAlat("peta") },
    {
      nama: t("Rig dan penanda", "Rig and markers"),
      jalankan: () => bukaAlat("rig"),
    },
    {
      nama: t("Makro dan agen", "Macros and agent"),
      tombol: "Ctrl Shift M",
      jalankan: () => bukaAlat("otomasi"),
    },
    {
      nama: t("Profil sinkronisasi", "Sync profiles"),
      jalankan: () => bukaAlat("sinkron"),
    },
    {
      nama: t("Sinkronkan sekarang", "Sync now"),
      tombol: "Ctrl Shift E",
      jalankan: () =>
        void proses(async () => {
          await sinkron(p);
          setPesan(t("Sinkronisasi selesai", "Sync complete"));
        }),
    },
  ];
  const lihat: Aksi[] = [
    {
      nama: t("Mode fokus", "Focus mode"),
      tombol: "F4",
      jalankan: () => setFokus(!fokus),
    },
    {
      nama: t("Cari perintah", "Search commands"),
      tombol: "Ctrl K",
      jalankan: () => setDialog("perintah"),
    },
    {
      nama: t("Panduan pintasan", "Shortcuts"),
      tombol: "F1",
      jalankan: () => setDialog("bantuan"),
    },
    {
      nama: t("Tur studio", "Studio tour"),
      jalankan: () => {
        setFokus(false);
        setLangkah(0);
        setDialog("tur");
      },
    },
    ...temaPilih.map(([kode, label]) => ({
      nama: t("Tema", "Theme") + " · " + label,
      tombol: tema === kode ? "✓" : "",
      jalankan: () => gantiTema(kode),
    })),
  ];
  const bahasaPilih: Aksi[] = [
    ["id", "Bahasa Indonesia"],
    ["en", "English"],
  ].map(([kode, nama]) => ({
    nama,
    tombol: bahasa === kode ? "✓" : "",
    jalankan: () => setBahasa(kode),
  }));
  const daftarMenu: [string, Aksi[]][] = [
    [t("Berkas", "File"), file],
    [t("Edit", "Edit"), edit],
    [t("Tampilan", "View"), lihat],
  ];
  const aksiUtama = [...file, ...edit, ...lihat].filter(
    (a) => a.tombol && a.tombol !== "✓",
  );
  const bawaan = aksiUtama.map((a) => a.tombol!);
  aksiUtama.forEach((a) => {
    a.tombol = pintasan[a.tombol!] || a.tombol;
  });
  function simpanPintasan(nilai: Record<string, string>) {
    setPintasan(nilai);
    localStorage.setItem("pc-pintasan", JSON.stringify(nilai));
    setRekam("");
  }
  const pustaka = Array.isArray(p.meta?.aksi)
    ? p.meta.aksi
        .filter((a) => typeof a?.nama === "string")
        .map(
          (a) =>
            ({
              nama: "⚡ " + a.nama,
              jalankan: () => {
                pilihMakro(a.nama);
                bukaAlat("otomasi");
              },
            }) as Aksi,
        )
    : [];
  const perintah = [
    ...file,
    ...edit,
    ...lihat,
    ...bahasaPilih,
    ...pustaka,
  ].filter((a) => a.nama.toLowerCase().includes(cari.toLowerCase()));
  useEffect(() => {
    const tekan = (e: KeyboardEvent) => {
      if (
        document.querySelector('dialog[open], [role="dialog"]') ||
        (e.target as Element).closest?.(
          "input,textarea,select,[contenteditable]",
        )
      )
        return;
      if (e.key === "Escape") {
        setMenu("");
        setPanel(false);
        setFokus(false);
        return;
      }
      const kunci = kombinasi(e);
      const aksi =
        aksiUtama.find((a) => a.tombol === kunci) ??
        (kunci === "Ctrl Shift Z" ? edit[1] : undefined);
      if (aksi) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setMenu("");
        if (!aksi.nonaktif) aksi.jalankan();
      }
    };
    window.addEventListener("keydown", tekan, true);
    return () => window.removeEventListener("keydown", tekan, true);
  });

  function tombolMenu(judul: string, aksi: Aksi[], bahasa = false) {
    return (
      <div key={judul} className={"pc-menu" + (bahasa ? " pc-kanan" : "")}>
        <button
          aria-expanded={menu === judul}
          title={judul}
          onClick={() => setMenu(menu === judul ? "" : judul)}
        >
          {bahasa ? (
            <>
              <Globe2 size={16} />
              {judul}
            </>
          ) : (
            judul
          )}
          <ChevronDown size={12} />
        </button>
        {menu === judul && <Menu aksi={aksi} tutup={() => setMenu("")} />}
      </div>
    );
  }

  const judul = {
    awal: "PixelCraft",
    baru: file[0].nama,
    nama: file[4].nama,
    ekspor: file[3].nama,
    perintah: lihat[1].nama,
    bantuan: lihat[2].nama,
    riwayat: edit[2].nama,
    tur: lihat[3].nama,
  };
  return (
    <div
      data-tema={tema}
      className={
        "pc-studio" + (fokus ? " pc-fokus" : "") + (panel ? " pc-buka" : "")
      }
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        impor(e.dataTransfer.files[0]);
      }}
    >
      <input
        type="file"
        accept=".pxp,.pcraft,.ase,.aseprite,.gif,.png,.webp,.jpg,.jpeg,.psd,.json"
        hidden
        ref={berkas}
        onChange={(e) => {
          impor(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <header className="pc-atas">
        <button
          className="pc-logo"
          title={file[5].nama}
          onClick={file[5].jalankan}
        >
          <img src="/logo.png" alt="" />
          <b>
            Pixel<span>Craft</span>
          </b>
        </button>
        <nav>{daftarMenu.map(([label, aksi]) => tombolMenu(label, aksi))}</nav>
        <button
          className="pc-cari"
          title={lihat[1].tombol}
          onClick={lihat[1].jalankan}
        >
          <Search size={15} />
          <span>{lihat[1].nama}</span>
          <kbd>{lihat[1].tombol}</kbd>
        </button>
        {tombolMenu(bahasa.toUpperCase(), bahasaPilih, true)}
        <button
          title={temaTerang ? temaPilih[0][1] : temaPilih[1][1]}
          onClick={() => gantiTema(temaTerang ? "gelap" : "terang")}
        >
          {temaTerang ? <Moon size={17} /> : <Sun size={17} />}
        </button>
        <button
          className="pc-bantuan"
          title={lihat[2].nama}
          onClick={lihat[2].jalankan}
        >
          <CircleHelp size={17} />
        </button>
        <i />
        <button
          className="pc-simpan"
          title={file[2].nama}
          disabled={sibuk}
          onClick={file[2].jalankan}
        >
          <Save size={16} />
          <span>{t("Simpan", "Save")}</span>
        </button>
        <button
          className="pc-primer"
          title={file[3].nama}
          disabled={sibuk}
          onClick={file[3].jalankan}
        >
          <ArrowUpFromLine size={16} />
          <span>{file[3].nama}</span>
        </button>
      </header>
      <div className="pc-tab">
        <div className="pc-gulir">
          {tab.map((a) => (
            <div key={a.id} data-aktif={a.id === id}>
              <button
                onClick={() => pilih(a.id)}
                onDoubleClick={() => {
                  pilih(a.id);
                  setNama(a.p.nama);
                  setDialog("nama");
                }}
              >
                <Image size={14} />
                <span>{a.p.nama}</span>
              </button>
              <button
                aria-label={t("Tutup", "Close") + " " + a.p.nama}
                onClick={() => void tutupTab(a)}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
        <button title={file[0].nama} onClick={file[0].jalankan}>
          <Plus size={16} />
        </button>
        <span className="pc-status">
          {sibuk
            ? t("Memproses…", "Processing…")
            : kini.berubah &&
              (tercatat === p ? (
                <>
                  <Check size={13} />
                  {t("Draf tersimpan", "Draft saved")}
                </>
              ) : (
                t("Menyimpan…", "Saving…")
              ))}
        </span>
        <span className="pc-ukuran">
          {p.w} × {p.h} px
        </span>
        <i />
        <button title={edit[0].nama} disabled={!lalu.length} onClick={mundur}>
          <Undo2 size={16} />
        </button>
        <button title={edit[1].nama} disabled={!depan.length} onClick={maju}>
          <Redo2 size={16} />
        </button>
        <button
          className="pc-panel"
          title={t("Panel", "Panel")}
          onClick={() => {
            setFokus(false);
            setPanel(!panel);
          }}
        >
          <PanelRight size={16} />
        </button>
        {fokus && (
          <button onClick={() => setFokus(false)}>
            {lihat[0].tombol} <X size={14} />
          </button>
        )}
      </div>
      <div className="pc-kanvas">
        <Kanvas key={id} {...studio} />
      </div>
      <div className="pc-inspektur">
        <Inspektur key={id} {...studio} />
      </div>
      <div className="pc-linimasa">
        <Linimasa key={id} {...studio} />
      </div>
      <Lanjutan {...studio} />
      {alat === "material" && <Material {...panelAlat} />}
      {alat === "peta" && <Peta {...panelAlat} />}
      {alat === "rig" && <Rig {...panelAlat} />}
      {alat === "otomasi" && (
        <Otomasi {...panelAlat} awal={makro} sinkron={sinkron} />
      )}
      {alat === "sinkron" && <Sinkron {...panelAlat} id={id} />}
      <dialog
        ref={kotak}
        className="pc-dialog"
        data-tur={dialog === "tur" ? langkah : undefined}
        onCancel={() => setDialog(null)}
        onClick={(e) => {
          if (e.target === kotak.current) setDialog(null);
        }}
      >
        <section>
          <header>
            {dialog && judul[dialog]}
            <button
              aria-label={t("Tutup", "Close")}
              onClick={() => setDialog(null)}
            >
              <X size={18} />
            </button>
          </header>
          {dialog === "awal" && (
            <>
              <div className="pc-baris">
                <button className="pc-primer" onClick={file[0].jalankan}>
                  <FilePlus2 size={16} />
                  {file[0].nama}
                </button>
                <button onClick={file[1].jalankan}>
                  <FolderOpen size={16} />
                  {file[1].nama}
                </button>
                <button onClick={() => tambah(contoh())}>
                  {t("Contoh hiu", "Shark sample")}
                </button>
              </div>
              <h3>{t("Draf lokal", "Local drafts")}</h3>
              {!draf.length && (
                <p>
                  {t(
                    "Draf akan muncul setelah suntingan pertama.",
                    "Drafts appear after your first edit.",
                  )}
                </p>
              )}
              {draf.map((a) => (
                <div key={a.id} className="pc-baris">
                  <button className="pc-draf" onClick={() => tambah(a.p, a.id)}>
                    <Miniatur p={a.p} />
                    {a.p.nama}
                    <small>{new Date(a.waktu).toLocaleString(bahasa)}</small>
                  </button>
                  <button
                    disabled={tab.some((b) => b.id === a.id)}
                    title={t("Hapus", "Delete")}
                    onClick={() => {
                      if (confirm(t("Hapus draf ini?", "Delete this draft?")))
                        hapusDraf(a.id).then(daftar).then(setDraf).catch(gagal);
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </>
          )}
          {(dialog === "baru" || dialog === "nama") && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!nama.trim()) return;
                if (dialog === "baru") tambah(baru(nama.trim(), lebar, tinggi));
                else
                  ubah((a) => {
                    a.nama = nama.trim();
                  });
                setDialog(null);
              }}
            >
              <label>
                {t("Nama proyek", "Project name")}
                <input
                  value={nama}
                  required
                  maxLength={100}
                  onChange={(e) => setNama(e.target.value)}
                />
              </label>
              {dialog === "baru" && (
                <>
                  <div className="pc-baris">
                    {[16, 32, 64, 128, 256].map((n) => (
                      <button
                        type="button"
                        key={n}
                        onClick={() => {
                          setLebar(n);
                          setTinggi(n);
                        }}
                      >
                        {n} × {n}
                      </button>
                    ))}
                  </div>
                  <div className="pc-baris">
                    <label>
                      {t("Lebar", "Width")} (px)
                      <input
                        required
                        value={lebar || ""}
                        type="number"
                        min={1}
                        max={1024}
                        onChange={(e) => setLebar(+e.target.value)}
                      />
                    </label>
                    <label>
                      {t("Tinggi", "Height")} (px)
                      <input
                        required
                        value={tinggi || ""}
                        type="number"
                        min={1}
                        max={1024}
                        onChange={(e) => setTinggi(+e.target.value)}
                      />
                    </label>
                  </div>
                </>
              )}
              <button className="pc-primer" disabled={!nama.trim()}>
                {dialog === "baru"
                  ? t("Buat kanvas", "Create canvas")
                  : file[4].nama}
              </button>
            </form>
          )}
          {dialog === "perintah" && (
            <>
              <input
                autoFocus
                placeholder={lihat[1].nama}
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    perintah.length &&
                    !perintah[0].nonaktif
                  ) {
                    setDialog(null);
                    perintah[0].jalankan();
                  }
                }}
              />
              {perintah.length ? (
                <Menu aksi={perintah} tutup={() => setDialog(null)} />
              ) : (
                <p>{t("Tidak ada hasil", "No results")}</p>
              )}
            </>
          )}
          {dialog === "ekspor" && (
            <>
              <div className="pc-baris">
                <Miniatur p={p} f={f} />
                <strong>{p.nama}</strong>
                <small>
                  {p.w} × {p.h} px
                </small>
              </div>
              <Menu
                tutup={() => setDialog(null)}
                aksi={[
                  "png",
                  "gif",
                  "apng",
                  "webp",
                  "sheet",
                  "zip",
                  "svg",
                  "json",
                  "pxp",
                  "godot",
                  "unity",
                  "unreal",
                  "aseprite-json",
                  "rig",
                  "map",
                ].map((format) => ({
                  nama:
                    format === "sheet"
                      ? "Sprite sheet"
                      : format === "unreal"
                        ? "Unreal Paper2D"
                        : format === "aseprite-json"
                          ? "Aseprite JSON"
                          : format.toUpperCase(),
                  jalankan: () => void proses(() => ekspor(p, f, format)),
                }))}
              />
            </>
          )}
          {dialog === "riwayat" && (
            <>
              {!lalu.length && (
                <p>{t("Belum ada perubahan.", "No changes yet.")}</p>
              )}
              {lalu
                .slice()
                .reverse()
                .map((versi, i) => (
                  <button
                    key={i}
                    className="pc-draf"
                    onClick={() => {
                      ubah((a) => Object.assign(a, structuredClone(versi)));
                      setDialog(null);
                    }}
                  >
                    <Miniatur p={versi} />
                    {versi.nama} · {t("Langkah", "Step")} {lalu.length - i}
                  </button>
                ))}
            </>
          )}
          {dialog === "tur" && (
            <>
              <h3>
                {langkah + 1} / {tur.length} · {tur[langkah][1]}
              </h3>
              <p>{tur[langkah][2]}</p>
              <div className="pc-baris">
                <button
                  disabled={!langkah}
                  onClick={() => setLangkah(langkah - 1)}
                >
                  {t("Kembali", "Back")}
                </button>
                <button
                  className="pc-primer"
                  onClick={() =>
                    langkah === tur.length - 1
                      ? setDialog(null)
                      : setLangkah(langkah + 1)
                  }
                >
                  {langkah === tur.length - 1
                    ? t("Selesai", "Finish")
                    : t("Lanjut", "Next")}
                </button>
              </div>
            </>
          )}
          {dialog === "bantuan" && (
            <>
              <div className="pc-baris">
                <button className="pc-primer" onClick={lihat[3].jalankan}>
                  {lihat[3].nama}
                </button>
                <button onClick={() => simpanPintasan({})}>
                  {t("Pulihkan pintasan", "Reset shortcuts")}
                </button>
              </div>
              <p>
                {t(
                  "Klik pintasan lalu tekan Ctrl + huruf atau F1–F12 yang belum digunakan.",
                  "Click a shortcut, then press an unused Ctrl + letter or F1–F12.",
                )}
              </p>
              <dl>
                {aksiUtama.map((a, i) => (
                  <div key={a.nama}>
                    <dt>{a.nama}</dt>
                    <dd>
                      <button
                        onClick={() => setRekam(bawaan[i])}
                        onBlur={() => setRekam("")}
                        onKeyDown={(e) => {
                          if (
                            rekam !== bawaan[i] ||
                            e.key === "Escape" ||
                            e.key === "Tab"
                          )
                            return;
                          e.preventDefault();
                          const kode = kombinasi(e);
                          if (
                            !/^(Ctrl [A-Z]|F([1-9]|1[0-2]))$/.test(kode) ||
                            /^Ctrl [ACDXV]$/.test(kode)
                          )
                            return;
                          if (
                            aksiUtama.some(
                              (b, j) => j !== i && b.tombol === kode,
                            )
                          )
                            return;
                          simpanPintasan({ ...pintasan, [bawaan[i]]: kode });
                        }}
                      >
                        {rekam === bawaan[i] ? "…" : a.tombol}
                      </button>
                    </dd>
                  </div>
                ))}
              </dl>
              <dl>
                {[
                  [
                    t("Pensil, penghapus, isi", "Pencil, eraser, fill"),
                    "B · E · G",
                  ],
                  [
                    t(
                      "Pipet, garis, persegi, elips",
                      "Picker, line, rectangle, ellipse",
                    ),
                    "I · L · R · O",
                  ],
                  [
                    t("Seleksi, tongkat, teks", "Select, wand, text"),
                    "M · W · T",
                  ],
                  [
                    t("Tukar warna, abu-abu", "Swap colors, grayscale"),
                    "X · V",
                  ],
                  [t("Tampilan terpisah", "Split view"), "Shift V"],
                  [
                    t("Perbesar, perkecil, pas", "Zoom in, out, fit"),
                    "+ · − · 0",
                  ],
                ].map(([label, key]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      <kbd>{key}</kbd>
                    </dd>
                  </div>
                ))}
              </dl>
              <small>PixelCraft © Muhammad Arif Triyana</small>
            </>
          )}
        </section>
      </dialog>
      {pesan && (
        <button role="alert" className="pc-pesan" onClick={() => setPesan("")}>
          {pesan}
          <X size={14} />
        </button>
      )}
    </div>
  );
}
