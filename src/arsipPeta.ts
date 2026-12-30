import { zipSync, strToU8 } from "fflate";
import { ratakan, type PetaData } from "./dataPeta";
import { kanvas } from "./inti";
import { biner } from "./berkas";

export function tulisPiksel(
  c: CanvasRenderingContext2D,
  s: string[],
  w: number,
  h: number,
  x = 0,
  y = 0,
) {
  const d = c.createImageData(w, h);
  s.forEach((v, i) => {
    if (!v) return;
    const nilai = parseInt(v.slice(1, 7), 16);
    d.data[4 * i] = nilai >> 16;
    d.data[4 * i + 1] = (nilai >> 8) & 255;
    d.data[4 * i + 2] = nilai & 255;
    d.data[4 * i + 3] = v.length === 9 ? parseInt(v.slice(7), 16) : 255;
  });
  c.putImageData(d, x, y);
}

function godot(p: PetaData, isi: number[], kolom: number, jumlah: number) {
  const data = new Uint8Array(2 + 12 * isi.filter((i) => i >= 0).length);
  const v = new DataView(data.buffer);
  let j = 2;
  isi.forEach((n, i) => {
    if (n < 0) return;
    const sel = [
      i % p.kolom,
      Math.floor(i / p.kolom),
      0,
      n % kolom,
      Math.floor(n / kolom),
      0,
    ];
    for (const a of sel) {
      if (a > 32767) throw Error("Batas koordinat Godot / Coordinate limit");
      v.setUint16(j, a, true);
      j += 2;
    }
  });
  let teks = "";
  for (let i = 0; i < data.length; i += 8192)
    teks += String.fromCharCode(...data.subarray(i, i + 8192));
  const ukuran = "Vector2i(" + p.w + ", " + p.h + ")";
  return {
    "ubin.tres": strToU8(
      [
        '[gd_resource type="TileSet" load_steps=3 format=3]',
        "",
        '[ext_resource type="Texture2D" path="./ubin.png" id="1_ubin"]',
        "",
        '[sub_resource type="TileSetAtlasSource" id="Atlas"]',
        'texture = ExtResource("1_ubin")',
        "texture_region_size = " + ukuran,
        ...Array.from(
          { length: jumlah },
          (_, n) => (n % kolom) + ":" + Math.floor(n / kolom) + "/0 = 0",
        ),
        "",
        "[resource]",
        "tile_size = " + ukuran,
        'sources/0 = SubResource("Atlas")',
        "",
      ].join("\n"),
    ),
    "peta.tscn": strToU8(
      [
        "[gd_scene load_steps=2 format=3]",
        "",
        '[ext_resource type="TileSet" path="./ubin.tres" id="1_set"]',
        "",
        '[node name="Peta" type="TileMapLayer"]',
        "texture_filter = 1",
        'tile_set = ExtResource("1_set")',
        'tile_map_data = PackedByteArray("' + btoa(teks) + '")',
        "",
      ].join("\n"),
    ),
  };
}

function ldtk(p: PetaData, isi: number[], kolom: number, baris: number) {
  const n = p.w,
    W = p.kolom * n,
    H = p.baris * n;
  // Pertahankan identitas objek agar sinkronisasi tidak menulis ulang peta yang sama.
  const dasar = p.iid ?? "cd50d4bd-e6e1-43f7-8ae9-e337f7b9c440";
  const identitas = (angka: number) => dasar.slice(0, -1) + angka;
  const kisi = {
    __cWid: p.kolom,
    __cHei: p.baris,
    __gridSize: n,
    __identifier: "Peta",
    __opacity: 1,
    __pxTotalOffsetX: 0,
    __pxTotalOffsetY: 0,
    __tilesetDefUid: 1,
    __tilesetRelPath: "ubin.png",
    __type: "Tiles",
    iid: identitas(1),
    layerDefUid: 2,
    levelId: 3,
    visible: true,
    pxOffsetX: 0,
    pxOffsetY: 0,
    seed: 0,
    overrideTilesetUid: null,
    intGridCsv: [],
    autoLayerTiles: [],
    entityInstances: [],
    optionalRules: [],
    gridTiles: isi.flatMap((t, i) =>
      t < 0
        ? []
        : [
            {
              px: [(i % p.kolom) * n, Math.floor(i / p.kolom) * n],
              src: [(t % kolom) * n, Math.floor(t / kolom) * n],
              f: 0,
              t,
              d: [i],
              a: 1,
            },
          ],
    ),
  };
  const ubin = {
    identifier: "Ubin",
    uid: 1,
    relPath: "ubin.png",
    pxWid: n * kolom,
    pxHei: n * baris,
    tileGridSize: n,
    __cWid: kolom,
    __cHei: baris,
    padding: 0,
    spacing: 0,
    customData: [],
    enumTags: [],
    tags: [],
    savedSelections: [],
    cachedPixelData: null,
    embedAtlas: null,
    tagsSourceEnumUid: null,
  };
  const lapis = {
    identifier: "Peta",
    uid: 2,
    type: "Tiles",
    __type: "Tiles",
    gridSize: n,
    displayOpacity: 1,
    inactiveOpacity: 1,
    tilesetDefUid: 1,
    pxOffsetX: 0,
    pxOffsetY: 0,
    intGridValues: [],
    intGridValuesGroups: [],
    autoRuleGroups: [],
    excludedTags: [],
    requiredTags: [],
    uiFilterTags: [],
    tilePivotX: 0,
    tilePivotY: 0,
    parallaxFactorX: 0,
    parallaxFactorY: 0,
    parallaxScaling: true,
    hideInList: false,
    hideFieldsWhenInactive: true,
    guideGridWid: 0,
    guideGridHei: 0,
  };
  const level = {
    identifier: "Level_0",
    iid: identitas(2),
    uid: 3,
    pxWid: W,
    pxHei: H,
    worldX: 0,
    worldY: 0,
    worldDepth: 0,
    __bgColor: "#121C2B",
    bgColor: null,
    bgRelPath: null,
    __bgPos: null,
    bgPos: null,
    bgPivotX: 0.5,
    bgPivotY: 0.5,
    __neighbours: [],
    fieldInstances: [],
    externalRelPath: null,
    layerInstances: [kisi],
    useAutoIdentifier: true,
  };
  return strToU8(
    JSON.stringify({
      iid: identitas(3),
      jsonVersion: "1.5.3",
      nextUid: 4,
      identifierStyle: "Capitalize",
      worldLayout: "Free",
      worldGridWidth: W,
      worldGridHeight: H,
      defaultGridSize: n,
      defaultLevelWidth: W,
      defaultLevelHeight: H,
      defaultPivotX: 0,
      defaultPivotY: 0,
      bgColor: "#141F31",
      defaultLevelBgColor: "#121C2B",
      externalLevels: false,
      simplifiedExport: false,
      flags: [],
      defs: {
        tilesets: [ubin],
        layers: [lapis],
        entities: [],
        enums: [],
        externalEnums: [],
        levelFields: [],
      },
      levels: [level],
      worlds: [],
    }),
  );
}

export async function paketPeta(p: PetaData): Promise<Uint8Array> {
  const { isi, atlas } = ratakan(p);
  const kolom = Math.ceil(Math.sqrt((atlas.length * p.h) / p.w)),
    baris = Math.ceil(atlas.length / kolom);
  const c = kanvas(kolom * p.w, baris * p.h);
  atlas.forEach((s, i) =>
    tulisPiksel(c, s, p.w, p.h, (i % kolom) * p.w, Math.floor(i / kolom) * p.h),
  );
  const ukuran = ' tilewidth="' + p.w + '" tileheight="' + p.h + '"';
  const bidang = ' width="' + p.kolom + '" height="' + p.baris + '"';
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  const peta =
    xml +
    '<map version="1.10" orientation="orthogonal" renderorder="right-down"' +
    bidang +
    ukuran +
    ' infinite="0" nextlayerid="2" nextobjectid="1"><tileset firstgid="1" source="ubin.tsx"/><layer id="1" name="Peta"' +
    bidang +
    '><data encoding="csv">' +
    isi.map((n) => n + 1).join(",") +
    "</data></layer></map>";
  const set =
    xml +
    '<tileset version="1.10" name="Ubin"' +
    ukuran +
    ' tilecount="' +
    atlas.length +
    '" columns="' +
    kolom +
    '"><image source="ubin.png" width="' +
    c.canvas.width +
    '" height="' +
    c.canvas.height +
    '"/></tileset>';
  return zipSync(
    {
      "ubin.png": await biner(c.canvas),
      "ubin.tsx": strToU8(set),
      "peta.tmx": strToU8(peta),
      "peta.json": strToU8(JSON.stringify(p)),
      ...godot(p, isi, kolom, atlas.length),
      ...(p.w === p.h ? { "peta.ldtk": ldtk(p, isi, kolom, baris) } : {}),
    },
    { mtime: new Date(2000, 0, 1) },
  );
}
