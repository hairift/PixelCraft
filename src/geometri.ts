// Segitiga memuat posisi dunia dan UV per sudut. UV tetap terpisah di setiap sisi jahitan.
type Sudut = [number, number, number, number, number];
export type Segitiga = [Sudut, Sudut, Sudut];
export function kubus() {
  const hasil: Segitiga[] = [];
  for (const tanda of [-1, 1]) {
    for (let sumbu = 0; sumbu < 3; sumbu++) {
      const titik = (
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ] as const
      ).map(([u, v]) => {
        const a: Sudut = [0, 0, 0, u, v];
        a[sumbu] = tanda;
        a[(sumbu + 1) % 3] = tanda * (2 * u - 1);
        a[(sumbu + 2) % 3] = 1 - 2 * v;
        return a;
      });
      hasil.push(
        [titik[0], titik[2], titik[1]],
        [titik[0], titik[3], titik[2]],
      );
    }
  }
  return hasil;
}
type Simpul = {
  mesh?: number;
  children?: number[];
  matrix?: number[];
  rotation?: number[];
  translation?: number[];
  scale?: number[];
  skin?: number;
};
type Matriks = number[];
function matriks(s: Simpul) {
  if (s.matrix) return s.matrix;
  const [x, y, z, w] = s.rotation ?? [0, 0, 0, 1],
    [a, b, c] = s.scale ?? [1, 1, 1],
    [i, j, k] = s.translation ?? [0, 0, 0];
  return [
    a * (1 - 2 * y * y - 2 * z * z),
    a * 2 * (x * y + w * z),
    a * 2 * (x * z - w * y),
    0,
    b * 2 * (x * y - w * z),
    b * (1 - 2 * x * x - 2 * z * z),
    b * 2 * (y * z + w * x),
    0,
    c * 2 * (x * z + w * y),
    c * 2 * (y * z - w * x),
    c * (1 - 2 * x * x - 2 * y * y),
    0,
    i,
    j,
    k,
    1,
  ];
}
function kali(a: Matriks, b: Matriks) {
  return Array.from({ length: 16 }, (_, i) => {
    const x = i % 4,
      y = i - x;
    return (
      a[x] * b[y] +
      a[x + 4] * b[y + 1] +
      a[x + 8] * b[y + 2] +
      a[x + 12] * b[y + 3]
    );
  });
}
export function bacaGlb(data: ArrayBuffer) {
  const gagal = () => {
    throw Error("GLB 2 · UV0 · ≤ 100 000 △ · ≤ 64 MiB");
  };
  if (data.byteLength < 28 || data.byteLength > 67108864) gagal();
  const d = new DataView(data),
    u = (i: number) => d.getUint32(i, true);
  if (
    u(0) !== 0x46546c67 ||
    u(4) !== 2 ||
    u(8) !== data.byteLength ||
    u(16) !== 0x4e4f534a
  )
    gagal();
  const awal = 28 + u(12);
  if (
    awal > data.byteLength ||
    u(awal - 4) !== 0x004e4942 ||
    u(awal - 8) > data.byteLength - awal
  )
    gagal();
  const j = JSON.parse(
    new TextDecoder().decode(new Uint8Array(data, 20, u(12))),
  );
  const hasil: Segitiga[] = [];
  function akses(i: number, tipe: string) {
    const a = j.accessors[i],
      b = j.bufferViews[a.bufferView],
      ukuran = a.componentType === 5121 ? 1 : a.componentType === 5123 ? 2 : 4;
    const lebar = tipe === "VEC2" ? 2 : tipe === "VEC3" ? 3 : 1;
    const langkah = b.byteStride ?? lebar * ukuran;
    const mulai = awal + (b.byteOffset ?? 0) + (a.byteOffset ?? 0);
    if (
      a.type !== tipe ||
      a.sparse ||
      b.buffer !== 0 ||
      ![5121, 5123, 5125, 5126].includes(a.componentType) ||
      !Number.isInteger(a.count) ||
      a.count < 1 ||
      a.count > 300000 ||
      mulai < awal ||
      mulai + (a.count - 1) * langkah + lebar * ukuran > data.byteLength
    )
      gagal();
    return {
      jumlah: a.count,
      baca: (k: number, t = 0) => {
        if (k < 0 || k >= a.count || !Number.isInteger(k)) gagal();
        const indeks = mulai + k * langkah + t * ukuran;
        const n =
          ukuran === 1
            ? d.getUint8(indeks)
            : ukuran === 2
              ? d.getUint16(indeks, true)
              : a.componentType === 5126
                ? d.getFloat32(indeks, true)
                : u(indeks);
        if (!Number.isFinite(n)) gagal();
        return a.normalized ? n / (2 ** (8 * ukuran) - 1) : n;
      },
    };
  }
  const dikunjungi = new Set<number>();
  function kunjungi(indeks: number, induk: Matriks) {
    if (dikunjungi.has(indeks) || dikunjungi.size >= 10000) gagal();
    dikunjungi.add(indeks);
    const simpul: Simpul = j.nodes[indeks];
    if (simpul.skin !== undefined) gagal();
    const m = kali(induk, matriks(simpul));
    if (m.some((v) => !Number.isFinite(v))) gagal();
    if (simpul.mesh !== undefined)
      for (const b of j.meshes[simpul.mesh].primitives) {
        if (
          (b.mode ?? 4) !== 4 ||
          b.targets ||
          b.extensions?.KHR_draco_mesh_compression ||
          b.attributes.TEXCOORD_0 === undefined
        )
          gagal();
        const a = akses(b.attributes.POSITION, "VEC3"),
          uv = akses(b.attributes.TEXCOORD_0, "VEC2");
        const idx = b.indices !== undefined ? akses(b.indices, "SCALAR") : null;
        const jumlah = idx?.jumlah ?? a.jumlah;
        if (jumlah % 3 || hasil.length + jumlah / 3 > 100000) gagal();
        for (let i = 0; i < jumlah; i += 3) {
          const sisi = [i, i + 1, i + 2].map((k) => {
            const z = idx ? idx.baca(k) : k;
            const x = a.baca(z, 0),
              y = a.baca(z, 1),
              u = a.baca(z, 2);
            return [0, 1, 2]
              .map((d) => m[d] * x + m[d + 4] * y + m[d + 8] * u + m[d + 12])
              .concat([uv.baca(z, 0), uv.baca(z, 1)]) as Sudut;
          }) as Segitiga;
          hasil.push(sisi);
        }
      }
    for (const anak of simpul.children ?? []) kunjungi(anak, m);
  }
  for (const indeks of j.scenes[j.scene ?? 0].nodes)
    kunjungi(indeks, matriks({}));
  if (!hasil.length) gagal();
  return hasil;
}
export function potongUV(
  model: Segitiga[],
  pilih: number[],
  x: number,
  y: number,
  kolom: number,
  baris: number,
) {
  const hasil = model.slice();
  for (const i of pilih) {
    const sisi = model[i];
    if (!sisi) continue;
    const u = sisi.map((a) => a[3]),
      v = sisi.map((a) => a[4]);
    const pecah = (n: number, daftar: number[]) =>
      (n - Math.min(...daftar)) /
      (Math.max(...daftar) - Math.min(...daftar) || 1);
    hasil[i] = sisi.map(([a, b, c, s, t]) => [
      a,
      b,
      c,
      (x + pecah(s, u)) / kolom,
      (y + pecah(t, v)) / baris,
    ]) as Segitiga;
  }
  return hasil;
}

// Rasterisasi ortografis dengan z-buffer. Indeks hasil dipakai kembali untuk mengecat texel.
export function proyeksi(
  model: Segitiga[],
  ukuran: number,
  yaw: number,
  pitch: number,
  w: number,
  h: number,
) {
  const n = ukuran * ukuran,
    z = new Float32Array(n).fill(-Infinity),
    texel = new Int32Array(n).fill(-1),
    muka = new Int32Array(n).fill(-1);
  const min = [Infinity, Infinity, Infinity],
    max = min.map((v) => -v);
  for (const seg of model)
    for (const a of seg)
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], a[i]);
        max[i] = Math.max(max[i], a[i]);
      }
  const tengah = min.map((v, i) => (v + max[i]) / 2);
  const skala =
    (0.97 * ukuran) / (Math.hypot(...min.map((v, i) => max[i] - v)) || 1);
  const ca = Math.cos(yaw),
    sa = Math.sin(yaw),
    cb = Math.cos(pitch),
    sb = Math.sin(pitch);
  model.forEach((seg, i) => {
    const [a, b, c] = seg.map(([x, y, z, u, v]) => {
      x -= tengah[0];
      y -= tengah[1];
      z -= tengah[2];
      const d = z * ca - x * sa;
      return [
        ukuran / 2 + (x * ca + z * sa) * skala,
        ukuran / 2 - (y * cb - d * sb) * skala,
        y * sb + d * cb,
        u,
        v,
      ];
    });
    const luas = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(luas) < 1e-7) return;
    const bawah = Math.min(ukuran - 1, Math.ceil(Math.max(a[1], b[1], c[1]))),
      kanan = Math.min(ukuran - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const atas = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
      kiri = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
    for (let y = atas; y <= bawah; y++)
      for (let x = kiri; x <= kanan; x++) {
        const p =
          ((b[1] - c[1]) * (x + 0.5 - c[0]) +
            (c[0] - b[0]) * (y + 0.5 - c[1])) /
          luas;
        const q =
          ((c[1] - a[1]) * (x + 0.5 - c[0]) +
            (a[0] - c[0]) * (y + 0.5 - c[1])) /
          luas;
        if (p < 0 || q < 0 || p + q > 1) continue;
        const campur = (k: number) => a[k] * p + b[k] * q + (1 - p - q) * c[k];
        const d = campur(2),
          k = y * ukuran + x;
        if (d < z[k]) continue;
        z[k] = d;
        muka[k] = i;
        const u = campur(3),
          v = campur(4);
        texel[k] =
          Math.floor((u - Math.floor(u)) * w) +
          Math.floor((v - Math.floor(v)) * h) * w;
      }
  });
  return { texel, muka };
}
export function tulisGlb(model: Segitiga[], gambar: Uint8Array[]) {
  const bulat = (n: number) => (n + 3) & ~3;
  const n = model.length * 3;
  const panjang = n * 20 + gambar.reduce((a, b) => a + bulat(b.length), 0);
  const data = new Uint8Array(panjang),
    posisi = new Float32Array(data.buffer, 0, n * 3),
    uv = new Float32Array(data.buffer, n * 12, n * 2);
  const min = [Infinity, Infinity, Infinity],
    max = min.map((v) => -v);
  let i = 0;
  for (const seg of model)
    for (const a of seg) {
      for (let j = 0; j < 3; j++) {
        posisi[i * 3 + j] = a[j];
        min[j] = Math.min(min[j], a[j]);
        max[j] = Math.max(max[j], a[j]);
      }
      uv[i * 2] = a[3];
      uv[i * 2 + 1] = a[4];
      i++;
    }
  let lokasi = n * 20;
  const bufferViews = [
    { buffer: 0, byteOffset: 0, byteLength: n * 12 },
    { buffer: 0, byteOffset: n * 12, byteLength: n * 8 },
  ];
  for (const img of gambar) {
    data.set(img, lokasi);
    bufferViews.push({ buffer: 0, byteOffset: lokasi, byteLength: img.length });
    lokasi += bulat(img.length);
  }
  const material =
    gambar.length >= 4
      ? {
          pbrMetallicRoughness: {
            baseColorTexture: { index: 0 },
            metallicRoughnessTexture: { index: 2 },
          },
          normalTexture: { index: 1 },
          occlusionTexture: { index: 2 },
          emissiveTexture: { index: 3 },
          emissiveFactor: [1, 1, 1],
          doubleSided: true,
          alphaMode: "BLEND",
        }
      : {};
  const j = {
    asset: { version: "2.0", generator: "PixelCraft" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [
      {
        primitives: [
          { attributes: { POSITION: 0, TEXCOORD_0: 1 }, material: 0 },
        ],
      },
    ],
    buffers: [{ byteLength: panjang }],
    bufferViews,
    accessors: [
      { bufferView: 0, componentType: 5126, count: n, type: "VEC3", min, max },
      { bufferView: 1, componentType: 5126, count: n, type: "VEC2" },
    ],
    images: gambar.map((_, i) => ({
      bufferView: i + 2,
      mimeType: "image/png",
    })),
    textures: gambar.map((_, source) => ({ source, sampler: 0 })),
    samplers: [{ magFilter: 9728, minFilter: 9728 }],
    materials: [material],
  };
  const teks = new TextEncoder().encode(JSON.stringify(j)),
    ukuran = bulat(teks.length);
  const hasil = new Uint8Array(28 + ukuran + panjang);
  hasil.fill(32, 20, 20 + ukuran);
  new Uint32Array(hasil.buffer, 0, 5).set([
    0x46546c67,
    2,
    hasil.length,
    ukuran,
    0x4e4f534a,
  ]);
  hasil.set(teks, 20);
  new Uint32Array(hasil.buffer, 20 + ukuran, 2).set([panjang, 0x004e4942]);
  hasil.set(data, 28 + ukuran);
  return hasil;
}
