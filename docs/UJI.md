# Pengujian PixelCraft 0.2.0

Jalankan dari akar repositori dengan Node.js 22.18 atau lebih baru, Rust stabil dan prasyarat Tauri 2. Gunakan folder kosong untuk hasil pengujian. Perintah mesin akan menulis ke dalam paket/mesin dan paket/ujiMap.

```sh
npm ci
npx playwright install chromium
npm run build
npm test
cargo test --release --manifest-path src-tauri/Cargo.toml
node scripts/portabel.mjs
```

## Pemeriksaan otomatis

| Area | Yang diperiksa | Bukti yang dapat diulang |
|---|---|---|
| Studio | Ukuran desktop, alat gambar, urungkan, sel tertaut, keluaran gambar dan transparansi | [Daftar pengujian](../tests) |
| Warna dan audio | Pemisahan palet asal dan tampilan, offset suara, penyimpanan WAV dalam proyek | [Unit](../tests/otomasi.test.mjs) dan [antarmuka](../tests/otomasi-ui.mjs) |
| Material | Orientasi normal, kanal, pencahayaan, GLB, perubahan UV, ekspor peta dan animasi | [Unit](../tests/material.test.mjs) dan [antarmuka](../tests/material-ui.mjs) |
| Peta dan rig | Pola sisi dan sudut, transformasi, lintasan, titik kontak, pakaian dan penanda | [Unit](../tests/peta-rig.test.mjs) dan [antarmuka](../tests/bengkel.mjs) |
| Berkas dan sinkronisasi | Aseprite 8, 16 dan 32 bit termasuk ubin tertanam, PXP, atlas, deskriptor, keluaran baru, identik dan konflik | [Format](../tests/format.test.mjs) |
| Terminal | Proyek, operasi, pratinjau, pemotongan, pemetaan warna, BMFont, makro, ekspor per profil dan konflik | [CLI](../tests/cli.test.mjs) |
| Agen | Perintah JSON, izin tulis, MCP stdio, perbandingan visual dan persetujuan di studio | [Sambungan](../tests/langsung.test.mjs) |
| Desktop | Penggantian berkas melalui berkas sementara | [Rust](../src-tauri/src/main.rs) |

## Uji di mesin permainan

Di Windows, sediakan Godot 4.5.1 edisi konsol dan Unity 6000.7.1f1 dengan lisensi aktif. Siapkan proyek Unity 2D kosong di paket/mesin/Unity, lalu tutup editor. Skrip menyalin berkas uji dan menjalankan editor dalam mode batch. Sesuaikan jalur aplikasi di baris terakhir.

```powershell
$env:UJI_MESIN='1'
$env:UJI_PETA='paket/ujiMap'
node --experimental-strip-types --test --test-concurrency=1 tests/format.test.mjs tests/bengkel.mjs
./scripts/mesin.ps1 -Godot 'C:/Godot/Godot_console.exe' -Unity 'C:/Program Files/Unity/Hub/Editor/6000.7.1f1/Editor/Unity.exe'
```

- [Godot](../tests/mesin/uji.gd) memuat SpriteFrames dan adegan, menghitung delapan bingkai utama dan empat bingkai Renang, menerima Event, lalu memeriksa Socket dan Hitbox.
- [Peta Godot](../tests/mesin/uji-peta.gd) membandingkan setiap petak dengan JSON dan memeriksa sumber ubin. Contoh pengujian menghasilkan 30 petak terisi.
- [Unity](../tests/mesin/UjiPixelCraft.cs) memuat prefab dan klip, membuat instans, memeriksa delapan potongan, menerima peristiwa, memeriksa Socket serta BoxCollider2D, lalu memutar Renang.

## Interoperabilitas dan batas bukti

Pemeriksaan lokal menggunakan tiga proyek PXP eksternal dan satu karya Nami v2. Untuk menguji berkas sendiri, arahkan variabel lingkungan CONTOH_PXP ke folder contoh sebelum menjalankan uji format. Berkas contoh eksternal tidak disertakan.

Untuk Nami, impor docs/nami.gif ke PCraft, atur `meta.versiPxp` menjadi 2 di JSON proyek dan ekspor ke PXP v2, lalu render semua delapan bingkai pada skala 1 tanpa latar, kisi, atau penanda. SHA-256 aliran RGBA mentah berurutan berukuran 112 × 88 pada pengujian silang sama di kedua pembaca.

```text
09ffe894ff8e35f83accf2dc470fb7988c901b39a37a88e0c78c91fcabcecdd0
```

Uji sambungan langsung mengganti dialog dan fungsi berkas Tauri dengan adaptor simulasi. Editor web, CLI, server MCP dan berkas perantara dijalankan selama pengujian. Pemeriksaan audio mencakup data dan waktu, tanpa penilaian keluaran pengeras suara. Deskriptor Paper2D, JSON Aseprite, TMX dan LDtk diperiksa pada tingkat data. Pengujian mesin tanpa layar tidak menilai tampilan akhir shader atau pemasangan aplikasi di perangkat pengguna.
