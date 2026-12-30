# Terminal PixelCraft

Jalankan dari direktori sumber dengan Node.js 22.18 atau lebih baru. Gunakan `npm ci` lalu `npx playwright install chromium`. CLI menjalankan renderer web yang sama dengan studio. Hasil standar berupa JSON. Kode keluar 0 berarti berhasil, 1 menunjukkan kegagalan pemrosesan dan 2 menunjukkan kesalahan pemanggilan atau lingkungan.

## Proyek dan pratinjau

```sh
npm run cli -- new ikan.pcraft --width 32 --height 32 --frames 4 --fps 12 --layers Laut,Ikan
npm run cli -- inspect ikan.pcraft --deep --ascii-frame 0
npm run cli -- schema
npm run cli -- apply-ops ikan.pcraft --ops gambar.json --out gerak.pcraft
npm run cli -- render-preview gerak.pcraft --contact-sheet --columns 2 --scale 4 --grid --out lihat.png
npm run cli -- export gerak.pcraft --target pxp --out gerak.pxp
```

Isi gambar.json dengan larik operasi dari [panduan agen](OTOMASI.md). Pilih `--dry-run` untuk menguji operasi tanpa menyimpan. Pratinjau dan operasi memakai indeks nol. Pada ekspor gambar tunggal, nomor bingkai dimulai dari satu. Pratinjau mendukung `--view grayscale`, `--view silhouette`, `--overlays`, `--checker dark`, `--onion-skin both` dan `--region` berupa objek JSON dengan x, y, w dan h.

## Impor dan normalisasi

```sh
npm run cli -- import-image lembar.png --mode grid --cell-w 16 --cell-h 16 --out huruf.pcraft
npm run cli -- export-bmfont huruf.pcraft --charset ABCD --padding 1 --spacing 1 --out hasil
npm run cli -- import-aseprite jalan.aseprite --out jalan.pxp
npm run cli -- unify-assets gambar --size 64 --palette-from ikan.pcraft --cleanup 1 --out seragam
```

Gunakan satu bingkai untuk tiap huruf dalam urutan karakter yang dipilih. Mode grid membaca baris dari kiri atas. Mode smart-slice mencari pemisah transparan antarbentuk. Normalisasi menggabungkan lapisan, menyesuaikan ukuran dengan piksel terdekat dan menempatkan gambar di tengah. Arahkan keluaran ke luar folder sumber.

## Pemeriksaan dan makro

```sh
npm run cli -- validate gerak.pcraft --rules aturan.json
npm run cli -- run-macro gerak.pcraft --macro makro.json --out bersih.pcraft
```

Contoh aturan.json untuk aset karakter kecil.

```json
{"maxWidth":64,"maxHeight":64,"maxFrames":32,"maxLayers":16,"maxAtlasBytes":524288,"requiredTags":["Jalan"],"requireHitboxes":true,"hitboxesInBounds":true}
```

Pemeriksaan memori memperkirakan ukuran RGBA mentah. Gunakan `palette` berisi daftar warna RGB heksadesimal dan `--fix --out salinan.pcraft` untuk mengganti warna dengan tetangga terdekat. Aturan ukuran atau tag yang gagal harus diperbaiki di editor. Contoh makro.json berikut membuang bintik tunggal dan menghasilkan peta normal.

```json
{"steps":[{"kind":"cleanup","maxIslandSize":1},{"kind":"generateNormals","bevel":2}]}
```

## Profil dan atlas

```sh
npm run cli -- export gerak.pcraft --target godot --trim --dedup --extrude 1 --out permainan
npm run cli -- export gerak.pcraft --target unity --out Assets
npm run cli -- export gerak.pcraft --profile Karakter --out tujuan
npm run cli -- batch-export sumber --all-profiles --changed-only --out tujuan
```

`--trim` memangkas ruang kosong bersama, `--dedup` memakai ulang lokasi atlas dan `--extrude` memperpanjang tepi tekstur. Gunakan `--skin` atau `--tag` untuk memilih varian atau rentang. Target lain meliputi png, gif, sheet, webp, apng, zip, svg, pxp, pcraft, rig, map dan json. Berkas hasil profil dikelompokkan menurut nama proyek dan profil. CLI mencatat sidik berkas pada .pixelcraft.json. Bila ada konflik, periksa salinan di disk dahulu. Opsi `--force` mengizinkan penggantian berkas yang sudah ada.

## Editor aktif

```sh
npm run cli -- live-open gerak.pcraft
npm run cli -- live-status gerak.pcraft
npm run cli -- live-compare gerak.pcraft --request gambar.json --out banding.png
npm run cli -- live-stream gerak.pcraft --request gambar.json
```

Perintah pertama menyiapkan tautan lokal. Buka sendiri proyek yang sama di desktop dan pilih berkas .pclink di dialog agen sebelum menjalankan tiga perintah berikutnya. Tautan melayani tab yang dipilih. Jangan gunakan dua klien serentak. Tersedia pula live-inspect, live-preview dan live-apply-ops. CLI menyatukan langkah yang masuk menjadi satu draf untuk ditinjau. Untuk mengirim langkah per kelompok, gunakan [MCP](OTOMASI.md).

## Pertukaran aset

Untuk pertukaran dengan alat lain gunakan target `unreal-paper2d` untuk atlas dan deskriptor, atau `aseprite-json` dengan `--json-format array` atau `hash`. Target `png-sequence` membongkar atlas dan gambar per bingkai. Alias `tiled-tsx`, `tiled-tmx`, `ldtk-json`, `godot-tileset` dan `godot-tilemap` menghasilkan paket peta bersama. LDtk memerlukan ubin persegi.
