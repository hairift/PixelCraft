import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const lock = JSON.parse(readFileSync("package-lock.json"));
const daftar = [
  "# Komponen pihak ketiga",
  "Daftar ini mengikuti berkas kunci dependensi. Teks asli izin pustaka dipertahankan.",
];
for (const [lokasi, info] of Object.entries(lock.packages)) {
  if (!lokasi || info.dev) continue;
  const nama = lokasi.split("node_modules/").pop();
  daftar.push(
    "## " + nama + " " + info.version,
    "[" +
      (info.license || "Paket") +
      "](https://www.npmjs.com/package/" +
      nama +
      "/v/" +
      info.version +
      ")",
  );
  const f = readdirSync(lokasi).find((x) => /^licen[cs]e(\.|$)/i.test(x));
  if (f)
    daftar.push("~~~text\n" + readFileSync(lokasi + "/" + f, "utf8") + "\n~~~");
}
daftar.push(
  "## Pustaka native",
  "[Tauri](https://github.com/tauri-apps/tauri) dan pustaka Rust lainnya dicatat menurut versi dalam [Cargo.lock](../src-tauri/Cargo.lock).",
);
for (const m of readFileSync("src-tauri/Cargo.lock", "utf8").matchAll(
  /name = "([^"]+)"\s+version = "([^"]+)"\s+source = "registry/g,
)) {
  daftar.push(
    "- [" +
      m[1] +
      " " +
      m[2] +
      "](https://crates.io/crates/" +
      m[1] +
      "/" +
      m[2] +
      ")",
  );
}
writeFileSync("docs/KOMPONEN.md", daftar.join("\n\n") + "\n");
