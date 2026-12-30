import { paletAktif } from "./palet";
import type { Proyek, Lapis } from "./model";

export const hiu = new Image();
export function lapisan(
  nama: string,
  w: number,
  h: number,
  jumlah: number,
): Lapis {
  return {
    nama,
    terlihat: true,
    kunci: false,
    opasitas: 1,
    mode: "source-over",
    sel: Array.from({ length: jumlah }, () => Array(w * h).fill("")),
  };
}
export function baru(nama: string, w: number, h: number): Proyek {
  if (
    !Number.isInteger(w) ||
    !Number.isInteger(h) ||
    w < 1 ||
    h < 1 ||
    w * h > 4194304
  )
    throw Error("Ukuran kanvas tidak valid");
  return {
    nama,
    w,
    h,
    durasi: [120],
    lapis: [lapisan("01", w, h, 1)],
    palet:
      "#081439 #143788 #2459ed #369eff #22d4fa #96f9ff #f6fcff #adbdde #44369c #9757ec #ea65d9 #ff6681 #ff9651 #ffd778 #7ce78a #0db9a5".split(
        " ",
      ),
  };
}

export function serial(p: Proyek) {
  const taut = p.lapis.map((l) => l.sel.map((s) => l.sel.indexOf(s)));
  return JSON.stringify({ ...p, versi: 1, taut });
}
export function baca(teks: string): Proyek {
  const p: Proyek & { taut?: number[][] } = JSON.parse(teks);
  const { w, h, durasi, lapis, palet } = p;
  baru(p.nama, w, h);
  const warna = (s: unknown) =>
    typeof s === "string" && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(s);
  if (
    typeof p.nama !== "string" ||
    !Array.isArray(lapis) ||
    !lapis.length ||
    !Array.isArray(durasi) ||
    !durasi.length ||
    !durasi.every((n) => Number.isFinite(n) && n > 0) ||
    !Array.isArray(palet) ||
    !palet.every(warna)
  )
    throw Error("Format proyek tidak valid");
  lapis.forEach((l, i) => {
    if (
      typeof l.nama !== "string" ||
      !Array.isArray(l.sel) ||
      l.sel.length !== durasi.length ||
      !Number.isFinite(l.opasitas)
    )
      throw Error("Lapisan tidak valid");
    l.sel.forEach((s, j) => {
      if (
        !Array.isArray(s) ||
        s.length !== w * h ||
        !s.every((x) => x === "" || warna(x))
      )
        throw Error("Piksel tidak valid");
      const k = p.taut?.[i]?.[j];
      if (Number.isInteger(k) && k! >= 0 && k! < j) l.sel[j] = l.sel[k!];
    });
  });
  delete p.taut;
  return p;
}
export function kanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true })!;
}
export function piksel(data: Uint8ClampedArray | Uint8Array) {
  const hasil: string[] = [];
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    hasil.push(
      !a
        ? ""
        : "#" +
            (0x1000000 + data[i] * 65536 + data[i + 1] * 256 + data[i + 2])
              .toString(16)
              .slice(1) +
            (a === 255 ? "" : a.toString(16).padStart(2, "0")),
    );
  }
  return hasil;
}
export function gambar(p: Proyek, f: number) {
  const { w, h } = p,
    c = kanvas(w, h),
    d = kanvas(w, h);
  const warnaAktif = paletAktif(p);
  const urutan = p.meta?.["urutan" + f];
  const susunan = Array.isArray(urutan)
    ? new Map(urutan.map((id, i) => [id, i]))
    : null;
  const lapis = susunan
    ? [...p.lapis].sort(
        (a, b) =>
          (susunan.get(a.id) ?? Infinity) - (susunan.get(b.id) ?? Infinity),
      )
    : p.lapis;
  for (const l of lapis) {
    const s = l.sel[f];
    if (!l.terlihat || !s) continue;
    const im = d.createImageData(w, h);
    for (let i = 0; i < s.length; i++) {
      let v = s[i];
      if (
        !v &&
        l.garis &&
        ((i % w && s[i - 1]) ||
          (i % w < w - 1 && s[i + 1]) ||
          s[i - w] ||
          s[i + w])
      )
        v = l.garis;
      if (!v) continue;
      v = warnaAktif(v);
      const n = parseInt(v.slice(1, 7), 16);
      im.data[i * 4] = n >> 16;
      im.data[i * 4 + 1] = (n >> 8) & 255;
      im.data[i * 4 + 2] = n & 255;
      im.data[i * 4 + 3] = v.length === 9 ? parseInt(v.slice(7), 16) : 255;
    }
    d.putImageData(im, 0, 0);
    if (l.klip) {
      d.globalCompositeOperation = "destination-in";
      d.drawImage(c.canvas, 0, 0);
      d.globalCompositeOperation = "source-over";
    }
    c.globalAlpha = l.opasitas;
    c.globalCompositeOperation = l.mode;
    c.drawImage(d.canvas, 0, 0);
  }
  return c.canvas;
}

// Pemandangan asli, dengan gerak berulang yang sama setiap kali contoh dibuka.
export function contoh() {
  const w = 112,
    h = 88,
    p = baru("Nami", w, h),
    jumlah = 8;
  p.durasi = Array(jumlah).fill(145);
  p.lapis = ["Laguna", "Karang", "Nami", "Gelembung"].map((n) =>
    lapisan(n, w, h, jumlah),
  );
  const ikon = kanvas(52, 52);
  ikon.imageSmoothingEnabled = false;
  if (hiu.naturalWidth) ikon.drawImage(hiu, 0, 0, 52, 52);
  const sprite = piksel(ikon.getImageData(0, 0, 52, 52).data);
  for (let f = 0; f < jumlah; f++) {
    const air = kanvas(w, h),
      karang = kanvas(w, h),
      buih = kanvas(w, h);
    let benih = 521;
    const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
    const titik = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      a: number,
      b: number,
      v: string,
    ) => {
      c.fillStyle = v;
      c.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
    };
    const fase = (f * Math.PI) / 4;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const baris = Math.min(
          7,
          Math.floor((y + Math.sin(x * 0.14) * 2) / 12) + 1,
        );
        const sinar = (x + y * 0.55) % 41 < 8 || (x + y * 0.55) % 41 > 38;
        titik(
          air,
          x,
          y,
          1,
          1,
          [
            "#71fff1",
            "#26dbeb",
            "#19bde3",
            "#199bdc",
            "#187bce",
            "#1858b6",
            "#173b95",
            "#122867",
          ][baris - Number(sinar && y < 58)],
        );
      }
    for (let i = 0; i < 80; i++)
      titik(
        air,
        acak() * w + Math.sin(fase + i) * 2,
        acak() * 7,
        acak() * 12 + 1,
        1,
        i % 2 ? "#ccfff7" : "#73faff",
      );
    for (let i = 0; i < 75; i++) {
      const x = acak() * w,
        y = 85 - (Math.abs(x - 56) / 56) ** 3 * 35 - acak() * 9;
      titik(karang, x, y, 6, 50, "#122467");
      for (let j = 0; j < 3; j++) {
        const a = x + j * 2,
          b = y - acak() * 9;
        titik(karang, a, b, 2, 12, "#19388b");
        titik(karang, a, b, 2, 2, "#2357b6");
      }
    }
    for (let i = 0; i < 29; i++) {
      const x = acak() * w,
        y = 91 - Math.pow(Math.abs(x - 56) / 56, 4) * 34,
        panjang = acak() * 14 + 3;
      const [dasar, terang] = [
        ["#fa547d", "#ffb171"],
        ["#00afa9", "#57f3c6"],
        ["#6245c2", "#cb82ff"],
      ][i % 3];
      for (let j = 0; j < panjang; j++) {
        const a = x + Math.sin(j * 0.33 + fase) * 1.5;
        titik(karang, a, y - j, 3, 5, dasar);
        if (j % 5 === 2) titik(karang, a - 2, y - j, 7, 2, dasar);
        titik(karang, a, y - j, 2, 1, terang);
      }
    }
    for (const [x, y] of [
      [11, 28],
      [19, 23],
      [88, 60],
      [98, 56],
      [87, 68],
    ]) {
      const a = x + Math.sin(fase) * 2;
      titik(air, a, y, 5, 3, "#ffac4f");
      titik(air, a + 1, y, 3, 1, "#ffe782");
      titik(air, a - 2, y, 1, 3, "#ffd774");
      titik(air, a + 4, y + 1, 1, 1, "#222763");
    }
    sprite.forEach((v, i) => {
      if (v)
        p.lapis[2].sel[f][
          (17 + Math.floor(i / 52) + Math.round(2 * Math.sin(fase))) * w +
            30 +
            (i % 52)
        ] = v;
    });
    for (let i = 0; i < 36; i++) {
      const x = (i % 2 ? 83 : 4) + acak() * 23 + Math.sin(fase + i),
        y = (acak() * 80 - f * 10 + 80) % 80;
      titik(buih, x, y, 1, 1, "#d1fffe");
      if (i % 5 === 0) {
        buih.strokeStyle = "#89f6ff";
        buih.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, 3, 3);
      }
    }
    [air, karang, buih].forEach(
      (c, i) =>
        (p.lapis[[0, 1, 3][i]].sel[f] = piksel(
          c.getImageData(0, 0, w, h).data,
        )),
    );
  }
  return p;
}
