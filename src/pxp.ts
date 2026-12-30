import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { baru, lapisan, piksel, baca, serial } from "./inti";
import type { Proyek } from "./model";
import { raster } from "./dataPeta";
import { materialAwal } from "./cahaya";

type Poros = { x: number; y: number; normalized: boolean };
type Tanda = {
  jenis: string;
  nama: string;
  x: number;
  y: number;
  w: number;
  h: number;
  sudut: number;
  nilai?: string;
};
type Peta = {
  w: number;
  h: number;
  kolom: number;
  baris: number;
  ubin: string[][];
  isi: number[];
  aturan: number[];
  putar: number[];
};
type Ubin = {
  id: string;
  tileW: number;
  tileH: number;
  tiles: { index: number; celId: string }[];
};
type Format = {
  format: string;
  version: number;
  width: number;
  height: number;
  name: string;
  fps: number;
  palette: string[];
  layers: {
    id: string;
    name: string;
    kind: string;
    visible: boolean;
    opacity: number;
    locked: boolean;
    alphaLock: boolean;
    blendMode: string;
    tilesetId?: string;
    parentId?: string;
    clippingMask?: boolean;
  }[];
  frames: {
    id: string;
    durationMs: number;
    cels: Record<string, string>;
    events?: { name: string; payload?: string }[];
  }[];
  tags?: {
    name: string;
    from: number;
    to: number;
    direction: string;
    loop?: boolean;
  }[];
  paletteVariants?: { name: string; colors: string[] }[];
  tilesets?: Ubin[];
  metadata?: {
    pivot?: Poros;
    framePivots?: Record<string, Poros>;
    slice9?: { l: number; t: number; r: number; b: number };
    boxes?: {
      name: string;
      fromFrame: number;
      toFrame: number;
      rect: { x: number; y: number; w: number; h: number };
      kind: string;
    }[];
    sockets?: {
      name: string;
      keyframes: Record<string, { x: number; y: number; angle: number }>;
    }[];
  };
  materialMaps?: {
    cels: Record<string, Record<string, string>>;
    normalY?: string;
  };
  tambahan?: Record<string, unknown>;
};
const namaKanal = {
  normal: "normal",
  specular: "spekular",
  emission: "emisi",
} as const;
const arah = (a: string) =>
  a === "reverse"
    ? "balik"
    : a.toLowerCase().includes("ping")
      ? "pantul"
      : "maju";
function validasi(syarat: unknown): asserts syarat {
  if (!syarat)
    throw Error("PXP rusak atau melebihi batas / Invalid or oversized PXP");
}
function rgba(s: string[]) {
  const data = new Uint8Array(s.length * 4);
  s.forEach((v, i) => {
    if (v) {
      const c = parseInt(v.slice(1, 7), 16);
      data.set(
        [c >> 16, c >> 8, c, v.length === 9 ? parseInt(v.slice(7), 16) : 255],
        4 * i,
      );
    }
  });
  return data;
}
function bacaUbin(
  set: Ubin,
  data: Uint8Array,
  w: number,
  h: number,
  arsip: Record<string, Uint8Array>,
) {
  const { tileW: x, tileH: y } = set;
  validasi(
    x > 0 &&
      y > 0 &&
      x <= 1024 &&
      y <= 1024 &&
      Number.isInteger(x) &&
      Number.isInteger(y),
  );
  const kolom = Math.ceil(w / x),
    baris = Math.ceil(h / y),
    n = kolom * baris;
  validasi(data?.length === 4 * n && set.tiles.length * x * y <= 16777216);
  const indeks = new Map<number, number>();
  const ubin = set.tiles.map((u, i) => {
    indeks.set(u.index, i);
    const b = arsip["tilesets/" + u.celId + ".rgba"];
    validasi(b?.length === x * y * 4);
    return piksel(b);
  });
  const isi: number[] = [],
    putar: number[] = [],
    sel = Array(w * h).fill(""),
    v = new DataView(data.buffer, data.byteOffset, data.length);
  for (let i = 0; i < n; i++) {
    const kode = v.getUint32(i * 4, true),
      id = indeks.get(kode & 0xffffff) ?? -1;
    isi.push(id);
    putar.push(kode >>> 24);
    if (id < 0) continue;
    ubin[id].forEach((warna, k) => {
      const a = (i % kolom) * x + (k % x),
        b = Math.floor(i / kolom) * y + Math.floor(k / x);
      if (a < w && b < h) sel[b * w + a] = warna;
    });
  }
  const peta = {
    w: x,
    h: y,
    kolom,
    baris,
    ubin,
    isi,
    putar,
    aturan: Array(256).fill(-1),
    otomatis: isi.map(() => false),
    sudut: false,
    ulang: false,
  };
  return { sel: w % x || h % y ? sel : raster(peta), peta };
}
export function bukaPxp(data: Uint8Array) {
  let total = 0;
  const arsip = unzipSync(data, {
    filter: (e) => {
      total += e.originalSize;
      validasi(
        total <= 256 * 1024 * 1024 && e.originalSize <= 128 * 1024 * 1024,
      );
      return (
        !e.name.includes("..") &&
        /^(project\.json|(?:cels|tilemaps|tilesets|materials)\/[\w./-]+)$/.test(
          e.name,
        )
      );
    },
  });
  validasi(arsip["project.json"]);
  const m: Format = JSON.parse(strFromU8(arsip["project.json"]));
  const { width: w, height: h, frames, layers } = m;
  validasi(
    m.format === "pixel-pen" &&
      [1, 2].includes(m.version) &&
      w <= 1024 &&
      h <= 1024 &&
      layers.length <= 64 &&
      frames.length <= 512 &&
      frames.length * layers.length * w * h <= 33554432,
  );
  const p = baru(m.name, w, h),
    meta: Record<string, unknown> = { ...m.tambahan, versiPxp: m.version };
  p.meta = meta;
  p.durasi = frames.map((b) => b.durationMs || Math.round(1000 / m.fps));
  p.palet = m.palette;
  meta.varianPalet =
    m.paletteVariants?.map((v) => ({ nama: v.name, warna: v.colors })) ?? [];
  p.tag = m.tags?.map((t) => ({
    nama: t.name,
    mulai: t.from,
    akhir: t.to,
    arah: arah(t.direction),
    ulang: t.loop ?? true,
  }));
  const tersimpan = new Map<string, string[]>(),
    peta: Record<string, Peta> = {};
  const bacaSel = (alamat: string) => {
    if (tersimpan.has(alamat)) return tersimpan.get(alamat)!;
    const b = arsip[alamat];
    validasi(b?.length === w * h * 4);
    const s = piksel(b);
    tersimpan.set(alamat, s);
    return s;
  };
  p.lapis = layers.map((l) => {
    const a = lapisan(l.name, w, h, frames.length);
    a.id = l.id;
    a.terlihat = l.visible;
    a.kunci = l.locked;
    a.alfa = l.alphaLock;
    a.opasitas = l.opacity / 100;
    a.klip = l.clippingMask;
    a.grup = layers.find((x) => x.id === l.parentId)?.name;
    const properti = Array.isArray(meta.properti)
      ? meta.properti[layers.indexOf(l)]
      : null;
    if (properti) {
      a.garis = properti.garis;
      a.grup = properti.grup;
    }
    a.mode = (
      l.blendMode === "normal"
        ? "source-over"
        : l.blendMode.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())
    ) as GlobalCompositeOperation;
    const set = m.tilesets?.find((u) => u.id === l.tilesetId);
    frames.forEach((b, i) => {
      const id = b.cels[l.id];
      if (!id) return;
      if (set && l.kind === "tilemap") {
        const alamat = "tilemaps/" + id + ".tmap";
        if (!tersimpan.has(alamat)) {
          const petak = bacaUbin(set, arsip[alamat], w, h, arsip);
          tersimpan.set(alamat, petak.sel);
          peta[l.id] = petak.peta;
        }
        a.sel[i] = tersimpan.get(alamat)!;
      } else a.sel[i] = bacaSel("cels/" + id + ".rgba");
    });
    return a;
  });
  if (Object.keys(peta).length) meta.peta = { ...peta, ...(meta.peta || {}) };
  const mat = materialAwal();
  let ada = false;
  for (const [k, jenis] of Object.entries(namaKanal)) {
    frames.forEach((b, i) => {
      const id = m.materialMaps?.cels?.[k]?.[b.id];
      if (id) {
        mat.kanal[jenis][i] = bacaSel("materials/" + k + "/" + id + ".rgba");
        ada = true;
      }
    });
  }
  if (ada) {
    mat.negatifY = m.materialMaps?.normalY === "negative";
    meta.material = {
      ...mat,
      ...(meta.material || {}),
      kanal: { ...mat.kanal, ...(meta.material as typeof mat)?.kanal },
    };
  }
  const {
    pivot: dasar,
    framePivots,
    slice9,
    boxes,
    sockets,
  } = m.metadata || {};
  frames.forEach((b, i) => {
    const a: Tanda[] = [];
    const pivot = framePivots?.[i] ?? dasar;
    if (pivot)
      a.push({
        jenis: "Pivot",
        nama: "Pivot",
        x: pivot.x * (pivot.normalized ? w : 1),
        y: pivot.y * (pivot.normalized ? h : 1),
        w: 1,
        h: 1,
        sudut: 0,
      });
    if (slice9)
      a.push({
        jenis: "9-slice",
        nama: "9-slice",
        x: slice9.l,
        y: slice9.t,
        w: w - slice9.l - slice9.r,
        h: h - slice9.t - slice9.b,
        sudut: 0,
      });
    for (const s of sockets ?? []) {
      const titik = s.keyframes?.[i];
      if (titik)
        a.push({
          jenis: "Socket",
          nama: s.name,
          x: titik.x,
          y: titik.y,
          w: 1,
          h: 1,
          sudut: titik.angle || 0,
        });
    }
    for (const r of boxes ?? [])
      if (i >= r.fromFrame && i <= r.toFrame)
        a.push({
          jenis: r.kind === "hurtbox" ? "Hurtbox" : "Hitbox",
          nama: r.name,
          ...r.rect,
          sudut: 0,
        });
    for (const e of b.events ?? [])
      a.push({
        jenis: "Event",
        nama: e.name,
        nilai: e.payload,
        x: 0,
        y: 0,
        w: 0,
        h: 0,
        sudut: 0,
      });
    meta["tanda" + i] ??= a;
  });
  return baca(serial(p));
}
export function tulisPxp(p: Proyek) {
  const { w, h, durasi, lapis } = p;
  validasi(
    w <= 1024 &&
      h <= 1024 &&
      lapis.length <= 64 &&
      durasi.length <= 512 &&
      w * h * lapis.length * durasi.length <= 33554432,
  );
  const arsip: Record<string, Uint8Array> = {};
  const meta = p.meta ?? {},
    mat = meta.material as ReturnType<typeof materialAwal> | undefined;
  const peta = (meta.peta || {}) as Record<string, Peta>;
  const varian = (meta.varianPalet ?? []) as {
    nama: string;
    warna: string[];
  }[];
  const tanda = (i: number) => (meta["tanda" + i] ?? []) as Tanda[];
  const pivot = tanda(0).find((t) => t.jenis === "Pivot"),
    r = tanda(0).find((t) => t.jenis === "9-slice");
  const tilesets: Ubin[] = [];
  const layers = lapis.map((l, i) => {
    const id = l.id && /^[a-zA-Z0-9_-]+$/.test(l.id) ? l.id : "l" + i,
      u = peta[l.id ?? ""];
    if (u) {
      const tiles = u.ubin.map((s, j) => {
        const celId = id + "t" + j;
        arsip["tilesets/" + celId + ".rgba"] = rgba(s);
        return { index: j + 1, celId, collision: "none", props: {} };
      });
      tilesets.push({
        id,
        name: l.nama,
        tileW: u.w,
        tileH: u.h,
        tiles,
        autoTileMode: "none",
      } as Ubin);
    }
    return {
      id,
      name: l.nama,
      kind: u ? "tilemap" : "raster",
      tilesetId: u ? id : undefined,
      parentId: null,
      visible: l.terlihat,
      locked: l.kunci,
      alphaLock: !!l.alfa,
      opacity: Math.round(100 * l.opasitas),
      blendMode:
        l.mode === "source-over"
          ? "normal"
          : l.mode.replace(/-([a-z])/g, (_, c) => c.toUpperCase()),
      clippingMask: l.klip,
    };
  });
  const kanal: Record<string, Record<string, string>> = {
    normal: {},
    emission: {},
    specular: {},
  };
  const frames = durasi.map((durationMs, i) => {
    const id = "f" + i,
      cels: Record<string, string> = {};
    lapis.forEach((l, j) => {
      const u = peta[l.id ?? ""],
        k = layers[j].id,
        n = k + "s" + l.sel.indexOf(l.sel[i]);
      cels[k] = n;
      if (u) {
        const b = new Uint8Array(4 * u.isi.length),
          v = new DataView(b.buffer);
        u.isi.forEach((a, z) =>
          v.setUint32(z * 4, (a + 1) | ((u.putar[z] || 0) << 24), true),
        );
        arsip["tilemaps/" + n + ".tmap"] = b;
      } else arsip["cels/" + n + ".rgba"] ??= rgba(l.sel[i]);
    });
    for (const [k, jenis] of Object.entries(namaKanal)) {
      const s = mat?.kanal[jenis][i];
      if (!s) continue;
      kanal[k][id] = k + i;
      arsip["materials/" + k + "/" + k + i + ".rgba"] = rgba(s);
    }
    return {
      id,
      durationMs,
      cels,
      events: tanda(i)
        .filter((t) => t.jenis === "Event")
        .map((t) => ({ name: t.nama, payload: t.nilai ?? "" })),
    };
  });
  const framePivots: Record<number, Poros> = {},
    boxes = [],
    soket = new Map<
      string,
      Record<number, { x: number; y: number; angle: number }>
    >();
  for (let i = 0; i < durasi.length; i++)
    for (const a of tanda(i)) {
      if (a.jenis === "Pivot")
        framePivots[i] = { x: a.x / w, y: a.y / h, normalized: true };
      if (a.jenis === "Socket") {
        const daftar = soket.get(a.nama) ?? {};
        daftar[i] = { x: a.x, y: a.y, angle: a.sudut ?? 0 };
        soket.set(a.nama, daftar);
      }
      if (["Hitbox", "Hurtbox"].includes(a.jenis))
        boxes.push({
          id: "b" + boxes.length,
          name: a.nama,
          kind: a.jenis.toLowerCase(),
          fromFrame: i,
          toFrame: i,
          rect: { x: a.x, y: a.y, w: a.w, h: a.h },
          props: {},
        });
    }
  const sockets = Array.from(soket, ([name, keyframes], i) => ({
    id: "s" + i,
    name,
    keyframes,
  }));
  const data = {
    format: "pixel-pen",
    version: mat?.negatifY || meta.versiPxp === 2 ? 2 : 1,
    name: p.nama,
    width: w,
    height: h,
    fps: Math.max(1, Math.round(1000 / durasi[0])),
    activeFrame: 0,
    activeLayer: 0,
    palette: p.palet,
    paletteVariants: varian.map((v, i) => ({
      id: "v" + i,
      name: v.nama,
      colors: v.warna,
    })),
    layers,
    frames,
    tilesets,
    tags:
      p.tag?.map((a, i) => ({
        id: "tag" + i,
        name: a.nama,
        from: a.mulai,
        to: a.akhir,
        direction:
          a.arah === "balik"
            ? "reverse"
            : a.arah === "pantul"
              ? "pingpong"
              : "forward",
        loop: a.ulang ?? true,
        color: "#316eff",
      })) ?? [],
    metadata: {
      pivot: pivot
        ? { x: pivot.x / w, y: pivot.y / h, normalized: true }
        : { x: 0.5, y: 1, normalized: true },
      slice9: r ? { l: r.x, t: r.y, r: w - r.w - r.x, b: h - r.h - r.y } : null,
      framePivots,
      boxes,
      sockets,
    },
    tileConfig: {
      gridW: 16,
      gridH: 16,
      showGrid: false,
      wrapX: false,
      wrapY: false,
      autoTileMode: "none",
    },
    exportProfiles: [],
    materialMaps: {
      normalEnabled: !!Object.keys(kanal.normal).length,
      emissionEnabled: !!Object.keys(kanal.emission).length,
      specularEnabled: !!Object.keys(kanal.specular).length,
      normalY: mat?.negatifY ? "negative" : undefined,
      cels: kanal,
    },
    tambahan: {
      ...meta,
      properti: lapis.map((l) => ({ id: l.id, grup: l.grup, garis: l.garis })),
    },
  };
  return zipSync(
    { "project.json": strToU8(JSON.stringify(data)), ...arsip },
    { mtime: new Date(2000, 0, 1) },
  );
}
