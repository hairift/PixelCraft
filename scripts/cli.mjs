import { createServer } from "vite";
import { chromium } from "playwright";
import {
  readFile,
  writeFile,
  stat,
  readdir,
  mkdir,
  rename,
  realpath,
} from "node:fs/promises";
import {
  basename,
  dirname,
  extname,
  join,
  resolve,
  relative,
  isAbsolute,
  sep,
} from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const opsi = process.argv.slice(2).filter((x) => x !== "--cli");
const parameter = {},
  masukan = [];
const bendera = [
  "--deep",
  "--dry-run",
  "--monospace",
  "--overwrite",
  "--contact-sheet",
  "--grid",
  "--overlays",
  "--base64",
  "--smart-slice",
  "--no-snap-alpha",
  "--sel-out",
  "--no-png",
  "--fix",
  "--all-profiles",
  "--changed-only",
  "--json-errors",
  "--trim",
  "--dedup",
  "--force",
];
const format = [
  "png",
  "gif",
  "sheet",
  "webp",
  "apng",
  "zip",
  "svg",
  "pxp",
  "pcraft",
  "godot",
  "unreal",
  "aseprite-json",
  "unity",
  "rig",
  "map",
  "json",
];
const alias = {
  "godot-spriteframes": "godot",
  "unreal-paper2d": "unreal",
  "png-sheet": "sheet",
  "png-sequence": "zip",
  "godot-tilemap": "map",
  "godot-tileset": "map",
  "ldtk-json": "map",
  "tiled-tsx": "map",
  "tiled-tmx": "map",
  "unity-2d": "unity",
  "sprite-sheet": "sheet",
  "import-aseprite": "import-image",
  periksa: "inspect",
};
let perintah = opsi.shift();
perintah = alias[perintah] || perintah;
const ringkasan = [];
const hash = (data) => createHash("sha256").update(data).digest("hex");
const proyek = /\.(pxp|pcraft|aseprite|ase|png|gif|psd|webp|jpe?g)$/i;
const dimiliki = new Set();
const aman = (bagian) =>
  bagian && bagian !== "." && bagian !== ".." && !/[\\/:\0]/.test(bagian);
async function simpan(path, data, ganti = false) {
  await mkdir(dirname(path), { recursive: true });
  if (!ganti) return writeFile(path, data, { flag: "wx" });
  const sementara = path + "." + randomUUID() + ".tmp";
  await writeFile(sementara, data, { flag: "wx" });
  await rename(sementara, path);
}
async function lama(path) {
  try {
    return await readFile(path);
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw e;
  }
}
async function kumpulkan(path) {
  if (!(await stat(path)).isDirectory()) return [path];
  const hasil = [];
  for (const a of await readdir(path, { withFileTypes: true })) {
    if (a.isSymbolicLink() || a.name.startsWith(".")) continue;
    const file = join(path, a.name);
    if (a.isDirectory()) hasil.push(...(await kumpulkan(file)));
    else if (proyek.test(a.name)) hasil.push(file);
  }
  return hasil;
}
async function paket(folder, daftar) {
  await mkdir(folder, { recursive: true });
  const root = await realpath(folder),
    manifest = join(root, ".pixelcraft.json");
  const catatan = JSON.parse((await lama(manifest))?.toString() || "{}"),
    tulis = [];
  for (const [nama, base64] of Object.entries(daftar)) {
    if (!nama.split("/").every(aman)) throw Error("Nama aset tidak valid");
    let dir = root;
    for (const bagian of nama.split("/").slice(0, -1)) {
      dir = join(dir, bagian);
      await mkdir(dir, { recursive: true });
      const rel = relative(root, await realpath(dir));
      if (rel.startsWith(".." + sep) || rel === ".." || isAbsolute(rel))
        throw Error("Folder keluar dari tujuan");
    }
    const file = join(root, nama),
      data = Buffer.from(base64, "base64");
    const awal = await lama(file),
      sebelum = awal ? hash(awal) : null,
      sesudah = hash(data);
    if (dimiliki.has(file)) throw Error("Benturan keluaran " + nama);
    dimiliki.add(file);
    if (sebelum !== sesudah) {
      if (awal && sebelum !== catatan[nama] && !parameter["--force"])
        throw Error("Berkas berubah di luar studio " + file);
      tulis.push([file, data, !!awal]);
    }
    catatan[nama] = sesudah;
  }
  for (const a of tulis) await simpan(...a);
  if (tulis.length || !(await lama(manifest)))
    await simpan(manifest, JSON.stringify(catatan), true);
  return tulis.map((a) => a[0]);
}
async function mulai() {
  for (let i = 0; i < opsi.length; i++) {
    const k = opsi[i];
    if (k === "--trim" && perintah === "unify-assets")
      parameter[k] = Number(opsi[++i]);
    else if (bendera.includes(k)) parameter[k] = true;
    else if (
      [
        "--request",
        "--width",
        "--height",
        "--frames",
        "--name",
        "--layers",
        "--fps",
        "--palette",
        "--palette-from",
        "--size",
        "--outline",
        "--cleanup",
        "--mode",
        "--cell-w",
        "--cell-h",
        "--ops",
        "--ascii-frame",
        "--profile",
        "--charset",
        "--padding",
        "--spacing",
        "--columns",
        "--scale",
        "--region",
        "--onion-skin",
        "--checker",
        "--view",
        "--target",
        "--out",
        "--macro",
        "--rules",
        "--json-format",
        "--extrude",
        "--frame",
        "--tag",
        "--skin",
      ].includes(k) &&
      opsi[i + 1] &&
      !opsi[i + 1].startsWith("--")
    )
      parameter[k] = opsi[++i];
    else if (k.startsWith("--")) throw Error("Opsi tidak dikenal " + k);
    else masukan.push(k);
  }
  if (
    format.includes(perintah) ||
    opsi[0] === "periksa" ||
    (process.argv[2] === "periksa" && masukan.length > 1)
  ) {
    parameter["--out"] = masukan.shift();
    if (format.includes(perintah)) {
      parameter["--target"] = perintah;
      perintah = "export";
    }
  }
  if (perintah?.startsWith("live-")) {
    const { langsung } = await import("./langsung.mjs");
    ringkasan.push(await langsung(perintah, masukan[0], parameter, simpan));
    return;
  }
  if (perintah === "schema") {
    const { alat } = await import("../src/aksi.ts");
    ringkasan.push({ operasi: alat, format });
    return;
  }
  if (perintah === "new") parameter["--out"] ??= masukan[0];
  if (parameter["--overwrite"]) parameter["--force"] = true;
  if (
    perintah === "batch-export" &&
    !parameter["--target"] &&
    !parameter["--profile"]
  )
    parameter["--all-profiles"] = true;
  if (
    ![
      "new",
      "apply-ops",
      "render-preview",
      "unify-assets",
      "export-bmfont",
      "inspect",
      "validate",
      "run-macro",
      "export",
      "import-image",
      "batch-export",
    ].includes(perintah) ||
    !masukan.length
  )
    throw Error(
      "Gunakan inspect, validate, run-macro, import-image, export atau batch-export dan masukkan berkas",
    );
  const keluaran = parameter["--out"],
    tujuan = alias[parameter["--target"]] || parameter["--target"] || "png";
  if (!format.includes(tujuan)) throw Error("Target tidak tersedia");
  if (
    !keluaran &&
    !["inspect", "validate"].includes(perintah) &&
    !parameter["--all-profiles"] &&
    !parameter["--profile"] &&
    !parameter["--dry-run"] &&
    !parameter["--base64"] &&
    !["apply-ops", "run-macro"].includes(perintah)
  )
    throw Error("Tentukan --out");
  if (perintah === "run-macro" && !parameter["--macro"])
    throw Error("Tentukan --macro");
  const ekstra = Number(parameter["--extrude"] ?? 0);
  if (!Number.isInteger(ekstra) || ekstra < 0 || ekstra > 32)
    throw Error("Extrude 0–32 px");
  const daftar =
    perintah === "new"
      ? masukan
      : (await Promise.all(masukan.map(kumpulkan))).flat();
  if (!daftar.length) throw Error("Folder kosong");
  const muat = async (k) => {
    if (!parameter[k]) return null;
    if (parameter[k] !== "-")
      return JSON.parse(
        (await readFile(parameter[k], "utf8")).replace(/^\uFEFF/, ""),
      );
    const bagian = [];
    for await (const b of process.stdin) bagian.push(b);
    return JSON.parse(Buffer.concat(bagian).toString());
  };
  if (parameter["--palette-from"])
    parameter.acuan = {
      nama: basename(parameter["--palette-from"]),
      data: (await readFile(parameter["--palette-from"])).toString("base64"),
    };
  const ops = await muat("--ops");
  if (perintah === "apply-ops" && !ops) throw Error("Tentukan --ops");
  const makro = await muat("--macro"),
    aturan = await muat("--rules");
  const root = fileURLToPath(new URL("..", import.meta.url));
  const server = await createServer({
    root,
    cacheDir: "node_modules/.cli",
    logLevel: "silent",
    server: {
      host: "127.0.0.1",
      port: 15432,
      hmr: false,
      watch: null,
      fs: { strict: true, deny: ["**/.env*", "**/.git/**", "**/*-main/**"] },
    },
  });
  let browser;
  process.exitCode = 0;
  try {
    await server.listen();
    browser = await chromium.launch({ timeout: 900000 });
    const page = await browser.newPage();
    page.setDefaultTimeout(240000);
    await page.route("**/cli-blank", (r) =>
      r.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
    );
    await page.goto(server.resolvedUrls.local[0] + "cli-blank");
    for (const alamat of daftar) {
      try {
        const asli = basename(alamat),
          nama = basename(alamat, extname(alamat));
        if (!aman(nama)) throw Error("Nama tidak valid");
        const hasil = await page.evaluate(
          async ({
            asli,
            file,
            ops,
            perintah,
            makro,
            aturan,
            tujuan,
            parameter,
            ekstra,
          }) => {
            const { buka, enkode } = await import("/src/berkas.ts");
            const { profil, keluaran } = await import("/src/sinkronisasi.ts");
            const { jalankan } = await import("/src/aksi.ts");
            const { paketMesin } = await import("/src/mesin.ts");
            const { gambar, piksel } = await import("/src/inti.ts");
            const { buat, potong, pratinjau, fon, seragam } =
              await import("/scripts/olah.mjs");
            const bytes = Uint8Array.from(atob(file), (c) => c.charCodeAt(0));
            let p =
              perintah === "new"
                ? buat(parameter, asli.replace(/\.[^.]+$/, ""))
                : await buka(new File([bytes], asli));
            if (parameter.acuan) {
              const a = parameter.acuan;
              parameter["--palette"] = (
                await buka(
                  new File(
                    [Uint8Array.from(atob(a.data), (c) => c.charCodeAt(0))],
                    a.nama,
                  ),
                )
              ).palet.join(",");
            }
            if (perintah === "import-image" || perintah === "unify-assets")
              p = potong(p, parameter);
            if (perintah === "unify-assets") {
              if (parameter["--trim"] !== undefined)
                p = jalankan(p, [
                  { op: "autoTrim", margin: parameter["--trim"] },
                ]);
              p = seragam(p, parameter);
            }
            if (ops) p = jalankan(p, ops);
            const hasil = {},
              proses = [];
            const tambah = (k, b) => {
              let s = "";
              for (let i = 0; i < b.length; i += 32768)
                s += String.fromCharCode(...b.subarray(i, i + 32768));
              hasil[k] = btoa(s);
            };
            if (perintah === "run-macro")
              p = jalankan(p, makro, 0, p.lapis.length - 1, (q) =>
                proses.push(q),
              );
            if (parameter["--skin"]) {
              if (
                !p.meta?.varianPalet?.some(
                  (a) => a.nama === parameter["--skin"],
                )
              )
                throw Error("Varian tidak ditemukan");
              p.meta = { ...p.meta, varianAktif: parameter["--skin"] };
            }
            if (parameter["--tag"]) {
              const t = p.tag?.find((a) => a.nama === parameter["--tag"]);
              if (!t) throw Error("Tag tidak ditemukan");
              const ambil = (a) => a.slice(t.mulai, t.akhir + 1);
              p.durasi = ambil(p.durasi);
              p.lapis.forEach((l) => (l.sel = ambil(l.sel)));
              p.tag = [{ ...t, mulai: 0, akhir: p.durasi.length - 1 }];
              const meta = { ...p.meta };
              for (let i = 0; i < p.durasi.length; i++) {
                for (const k of ["urutan", "tanda"])
                  meta[k + i] = p.meta?.[k + (i + t.mulai)];
              }
              if (meta.material?.kanal)
                for (const [k, kanal] of Object.entries(meta.material.kanal))
                  meta.material.kanal[k] = Object.fromEntries(
                    p.durasi.map((_, i) => [i, kanal[i + t.mulai]]),
                  );
              p.meta = meta;
            }
            const f =
              parameter["--ascii-frame"] != null
                ? Number(parameter["--ascii-frame"])
                : perintah === "render-preview"
                  ? Number(parameter["--frame"] ?? 0)
                  : Number(parameter["--frame"] || 1) - 1;
            if (!Number.isInteger(f) || !p.durasi[f])
              throw Error("Nomor bingkai salah");
            const info = {
              nama: p.nama,
              width: p.w,
              height: p.h,
              frames: p.durasi.length,
              layers: p.lapis.length,
              bytes: p.w * p.h * p.lapis.length * p.durasi.length * 4,
              palette: p.palet.length,
              tags: p.tag?.map((t) => t.nama) ?? [],
              profiles: profil(p),
            };
            if (parameter["--deep"])
              Object.assign(info, {
                durasi: p.durasi,
                lapisan: p.lapis.map((a) => a.nama),
                palet: p.palet,
                meta: Object.keys(p.meta || {}),
              });
            if (parameter["--ascii-frame"] != null) {
              const r = JSON.parse(parameter["--region"] || "{}"),
                { x = 0, y = 0, w = p.w - x, h = p.h - y } = r;
              if (
                ![x, y, w, h].every(Number.isInteger) ||
                x < 0 ||
                y < 0 ||
                w < 1 ||
                h < 1 ||
                x + w > p.w ||
                y + h > p.h
              )
                throw Error("Region");
              const sel = piksel(
                gambar(p, f).getContext("2d").getImageData(x, y, w, h).data,
              );
              info.ascii = Array.from({ length: h }, (_, i) =>
                sel
                  .slice(i * w, i * w + w)
                  .map((c) => (c ? "#" : "."))
                  .join(""),
              ).join("\n");
            }
            if (perintah === "render-preview") {
              tambah("utama", await pratinjau(p, f, parameter));
              if (parameter["--base64"]) {
                info.base64 = hasil.utama;
                if (!parameter["--out"]) delete hasil.utama;
              }
            }
            if (perintah === "export-bmfont") await fon(p, parameter, tambah);
            if (perintah === "unify-assets") {
              tambah("aset.pcraft", await enkode(p, 0, "pcraft"));
              if (!parameter["--no-png"])
                tambah("aset.png", await enkode(p, 0, "sheet"));
            }
            if (perintah === "validate") {
              const a = aturan ?? {},
                masalah = [];
              for (const [k, v] of Object.entries({
                maxWidth: p.w,
                maxHeight: p.h,
                maxFrames: info.frames,
                maxLayers: info.layers,
                maxPaletteColors: p.palet.length,
                maxAtlasBytes: p.w * p.h * 4 * info.frames,
              }))
                if (a[k] != null && v > a[k]) masalah.push(k);
              for (const tag of a.requiredTags ?? [])
                if (!info.tags.includes(tag)) masalah.push(tag);
              if (
                a.requireHitboxes &&
                !p.durasi.some((_, i) =>
                  p.meta?.["tanda" + i]?.some((a) => a.jenis === "Hitbox"),
                )
              )
                masalah.push("hitbox");
              if (
                a.hitboxesInBounds &&
                p.durasi.some((_, i) =>
                  p.meta?.["tanda" + i]?.some(
                    (t) =>
                      ["Hitbox", "Hurtbox"].includes(t.jenis) &&
                      (t.x < 0 ||
                        t.y < 0 ||
                        t.x + t.w > p.w ||
                        t.y + t.h > p.h),
                  ),
                )
              )
                masalah.push("hitboxesInBounds");
              if (parameter["--fix"] && a.palette) {
                if (
                  !a.palette.length ||
                  !a.palette.every((c) => /^#[0-9a-f]{6}$/i.test(c))
                )
                  throw Error("Palet RGB");
                if (
                  parameter["--out"] &&
                  !parameter["--out"].endsWith(".pcraft")
                )
                  throw Error("Gunakan .pcraft");
                const rgb = (c) =>
                  [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
                const palet = a.palette.map(rgb),
                  cache = new Map();
                for (const sel of new Set(p.lapis.flatMap((l) => l.sel)))
                  sel.forEach((c, i) => {
                    if (!c) return;
                    if (!cache.has(c)) {
                      const asal = rgb(c);
                      let min = Infinity;
                      palet.forEach((v, j) => {
                        const d = v.reduce(
                          (s, k, l) => s + (k - asal[l]) ** 2,
                          0,
                        );
                        if (d < min) {
                          min = d;
                          cache.set(c, a.palette[j] + c.slice(7));
                        }
                      });
                    }
                    sel[i] = cache.get(c);
                  });
                p.palet = a.palette;
                tambah("utama", await enkode(p, 0, "pcraft"));
              }
              if (a.palette) {
                const warna = new Set(a.palette.map((c) => c.toLowerCase()));
                if (
                  p.lapis.some((l) =>
                    l.sel.some((s) =>
                      s.some(
                        (c) =>
                          c &&
                          !warna.has(c.toLowerCase()) &&
                          !warna.has(c.slice(0, 7).toLowerCase()),
                      ),
                    ),
                  )
                )
                  masalah.push("palette");
              }
              if (masalah.length) throw Error(masalah.join(", "));
            }
            if (perintah === "export" || perintah === "batch-export") {
              if (parameter["--all-profiles"] || parameter["--profile"])
                proses.push(p);
              else if (
                ["godot", "unity", "unreal", "aseprite-json"].includes(tujuan)
              ) {
                for (const [k, v] of Object.entries(
                  await paketMesin(p, tujuan, {
                    susunan: parameter["--json-format"],
                    trim: !!parameter["--trim"],
                    dedup: !!parameter["--dedup"],
                    ekstra,
                  }),
                ))
                  tambah(k, v);
              } else if (
                tujuan === "map" ||
                parameter["--target"] === "png-sequence"
              ) {
                const { unzipSync } =
                  await import("/node_modules/fflate/esm/browser.js");
                for (const [k, v] of Object.entries(
                  unzipSync(await enkode(p, f, tujuan)),
                ))
                  tambah(k, v);
              } else tambah("utama", await enkode(p, f, tujuan));
            }
            for (const [i, q] of proses.entries()) {
              const daftarProfil = profil(q).filter(
                (a) =>
                  !parameter["--profile"] || a.nama === parameter["--profile"],
              );
              if (!daftarProfil.length) throw Error("Tidak ada profil");
              for (const a of daftarProfil)
                for (const [k, v] of Object.entries(await keluaran(q, a)))
                  tambah(
                    (proses.length > 1 ? i + "/" : "") + a.nama + "/" + k,
                    v,
                  );
            }
            if (
              ["new", "apply-ops", "run-macro", "import-image"].includes(
                perintah,
              ) &&
              !parameter["--dry-run"]
            )
              tambah(
                "utama",
                await enkode(
                  p,
                  f,
                  parameter["--out"]?.endsWith(".pxp") ? "pxp" : "pcraft",
                ),
              );
            return { info, hasil };
          },
          {
            asli,
            ops,
            file:
              perintah === "new"
                ? ""
                : (await readFile(alamat)).toString("base64"),
            perintah,
            makro,
            aturan,
            tujuan,
            parameter,
            ekstra,
          },
        );
        const ditulis = [];
        if (hasil.hasil.utama) {
          const ekstensi =
            perintah === "render-preview"
              ? "png"
              : ["batch-export", "export"].includes(perintah)
                ? { sheet: "png", map: "zip", rig: "zip" }[tujuan] || tujuan
                : "pcraft";
          const file = !keluaran
            ? join(dirname(alamat), nama + ".hasil." + ekstensi)
            : daftar.length === 1 &&
                /\.(png|gif|webp|apng|svg|zip|pcraft|pxp|json)$/i.test(keluaran)
              ? keluaran
              : join(keluaran, nama + "." + ekstensi);
          if (perintah !== "new" && resolve(file) === resolve(alamat))
            throw Error("Pisahkan sumber dan tujuan");
          const data = Buffer.from(hasil.hasil.utama, "base64");
          if (parameter["--changed-only"]) {
            const jalur = resolve(file);
            ditulis.push(
              ...(await paket(dirname(jalur), {
                [basename(jalur)]: hasil.hasil.utama,
              })),
            );
          } else {
            await simpan(file, data, !!parameter["--force"]);
            ditulis.push(file);
          }
          delete hasil.hasil.utama;
        }
        if (!parameter["--dry-run"] && Object.keys(hasil.hasil).length)
          ditulis.push(
            ...(await paket(
              join(keluaran || join(dirname(alamat), "hasil"), nama),
              hasil.hasil,
            )),
          );
        ringkasan.push({ alamat, ...hasil.info, ditulis });
      } catch (e) {
        process.exitCode = 1;
        ringkasan.push({ alamat, error: e.message });
      }
    }
  } finally {
    await browser?.close();
    await server.close();
  }
}
try {
  await mulai();
  console.log(JSON.stringify(ringkasan));
} catch (e) {
  process.exitCode = 2;
  console.log(JSON.stringify({ error: e.message }));
}
