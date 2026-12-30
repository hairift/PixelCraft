<div align="center">
<img src="public/logo.png" width="108" alt="Nami, hiu biru PixelCraft">

# PixelCraft

**Studio seni piksel dan animasi 2D karya Muhammad Arif Triyana**

[![Versi](https://img.shields.io/badge/versi-0.2.0-2365ef)](https://github.com/hairift/PixelCraft/releases/tag/v0.2.0)
[![Build](https://github.com/hairift/PixelCraft/actions/workflows/build.yml/badge.svg)](https://github.com/hairift/PixelCraft/actions/workflows/build.yml)
[![Lisensi](https://img.shields.io/badge/lisensi-PixelCraft%201.0-136c90)](LICENSE)

[Unduh aplikasi](https://github.com/hairift/PixelCraft/releases/tag/v0.2.0) · [Panduan](docs/PANDUAN.md) · [Rancangan](docs/RANCANGAN.md) · [Catatan versi](CHANGELOG.md)

</div>

![Studio PixelCraft dengan lapisan dan animasi Nami](docs/studio.png)

## Mulai dari satu bingkai

Buka contoh Nami, pilih lapisan **Gelembung**, lalu gambar titik cahaya di dekat siripnya. Pilih bingkai kedua dan geser titik itu sedikit ke atas. Tekan tombol putar untuk melihat perubahannya. Simpan sebagai `.pcraft` agar lapisan tetap bisa diedit.

<table>
<tr><td width="32%" align="center"><img src="docs/nami.gif" width="224" alt="Animasi Nami delapan bingkai"><br>Hasil ekspor GIF</td><td><img src="docs/tema.png" alt="Tema terang Buih"></td></tr>
</table>

[Video studio dan efek tinta](docs/demo.mp4) · [Demo APNG](docs/nami.apng) · [Demo WebP](docs/nami.webp) · [Jendela ringkas](docs/ringkas.png)

## Ruang kerja

| Kegiatan | Fasilitas |
|---|---|
| Menggambar | Pensil, garis, kurva, bentuk, teks, semprot, dither, arsiran, isi, pipet, stempel, seleksi dan transformasi |
| Menata warna | RGB, HSV, palet, favorit, tangga rona, varian, LUT, pelacak warna dan simulasi deuteranopia |
| Menyusun adegan | Lapisan, grup, mode campur, kunci alfa, klip, garis tepi, simetri, kisi dan tampilan terpisah |
| Menganimasikan | Strip dan matriks sel, tautan, tag, durasi, bayangan bingkai sebelumnya, audio tertanam, lintasan dan pemeriksaan selip |
| Menyiapkan aset | Atlas, ekstraksi ubin, penanda, kombinasi kostum, peta material, arsip dan perbandingan |
| Mengekspor | PNG, GIF, APNG, WebP, lembar sprite, ZIP, SVG raster dan JSON |

![PixelCraft Lab](docs/lab.png)

Antarmuka tersedia dalam bahasa Indonesia dan Inggris. Pilih Laut malam, Buih, Pixel, Karang, Aurora, atau ikuti sistem. Transisi tinta menghormati preferensi pengurangan gerakan.

## Menjalankan dari sumber

Gunakan Node.js 22.18 atau lebih baru, npm, Rust stabil edisi 2024 dan [prasyarat Tauri 2](https://v2.tauri.app/start/prerequisites/). Jalankan dari direktori proyek.

```sh
npm ci
npm run tauri dev
```

Untuk pengembangan peramban, gunakan `npm run dev`. Perintah berikut menguji dan membangun paket.

```sh
npx playwright install chromium
npm test
npm run build
npm run tauri build -- --bundles nsis
node scripts/portabel.mjs
```

Gunakan `--bundles dmg` di macOS. Pemeriksaan otomatis Windows dan macOS tersedia di [Actions](https://github.com/hairift/PixelCraft/actions).

## Dari sprite ke dalam permainan

| [Material dan cahaya](docs/MATERIAL.md) | [Rig dan penanda](docs/PETA-RIG.md) |
|---|---|
| ![Editor material](docs/material.png) | ![Editor rig](docs/rig.png) |
| Lukis peta normal dan emisi, atur beberapa lampu, lalu periksa hasil animasinya. | Tempatkan titik genggam, beri penanda benturan dan ganti pakaian per slot. |
| **[Peta ubin](docs/PETA-RIG.md)** | **[Profil ekspor](docs/CLI.md)** |
| ![Peta ubin](docs/ubin.png) | ![Profil sinkronisasi](docs/sinkron.png) |
| Sambungkan ubin dengan 16 pola sisi atau 47 pola sisi dan sudut. | Kirim perubahan ke folder Godot atau Unity saat menyimpan. |

Gunakan [makro dan agen](docs/OTOMASI.md) untuk mengulang pekerjaan atau membuat draf dari JSON. [Panduan terminal](docs/CLI.md) mencakup validasi, ekspor massal dan konversi font bitmap. Baca [cakupan format](docs/PANDUAN.md) dan [cara mengulang pengujian](docs/UJI.md) sebelum memindahkan aset produksi.

## Hak penggunaan

[LISENSI](LICENSE) mengizinkan pembuatan karya pribadi dan komersial. Distribusi ulang aplikasi memerlukan izin. Komponen eksternal mengikuti [lisensi masing-masing](docs/KOMPONEN.md).
