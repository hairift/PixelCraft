# Panduan PixelCraft 0.2

## Instalasi

Unduh berkas yang sesuai dari [halaman rilis](https://github.com/hairift/PixelCraft/releases/tag/v0.2.0). Windows menggunakan pemasang NSIS. Pada macOS, buka DMG dan salin aplikasi ke Applications. Paket desktop belum ditandatangani atau dinotarisasi. Bila perangkat membatasi aplikasi tanpa tanda tangan, gunakan edisi HTML di peramban Chromium modern. Simpan HTML dan buka secara lokal. Semua aset antarmuka sudah tertanam.

## Proyek pertama

1. Pilih **Berkas → Proyek baru** untuk kanvas kosong. Untuk berlatih, lanjutkan contoh Nami yang sudah terbuka.
2. Klik lapisan di kanan. Gunakan ikon mata untuk menilai satu lapisan dan gembok untuk melindunginya.
3. Klik petak warna. Gunakan pensil untuk garis bebas atau seleksi untuk memindahkan area. Tekan **0** untuk menyesuaikan tampilan. Zoom tidak mengubah ukuran ekspor.
4. Simpan dengan **Ctrl S**. Pilih nama akhiran `.pcraft`. Draf lokal memakai IndexedDB pada profil pengguna. Buka logo untuk mengakses draf. Simpan salinan berkas sebelum membersihkan data peramban.
5. Pilih **Ctrl E → PNG** untuk mengekspor bingkai terpilih dengan latar transparan di area yang kosong.

## Animasi

Atur FPS bawaan untuk bingkai baru. Durasi bingkai yang sudah ada dapat berbeda. Sel yang ditautkan berbagi isi. Duplikasikan jika perubahan harus berlaku pada satu bingkai saja. Pilih mode matriks untuk memeriksa perpotongan lapisan dan waktu. Simpan audio beserta volume dan offset di PCraft melalui **Audio dan sel**. Lihat [panduan audio dan varian warna](OTOMASI.md).

Di **Edit → Alat lanjutan → Gerak**, tentukan rentang 1 sampai 8 dan ubah ΔX menjadi 5. Gambar dari sel awal pada lapisan aktif akan mengisi sisa rentang. Piksel yang keluar kanvas dipotong. Gunakan **Ctrl Z** untuk membatalkan. Untuk menghitung selip, buat Socket dengan nama identik pada bingkai kontak berurutan melalui Penanda. Masukkan kecepatan mendatar dalam piksel per detik. Nilai nol pada hasil berarti posisi kaki relatif terhadap tanah tetap.

Di **Klip**, pilih arah maju, mundur, atau bolak-balik. Ekspor klip tidak mengubah urutan kerja.

## Lab

- **Cahaya** menghasilkan pratinjau satu lampu, normal dari kecerahan, spekular, emisi, skala abu-abu dan simulasi deuteranopia. Simulasi ini perkiraan visual. Tambahkan hasil sebagai lapisan atau simpan PNG.
- **Warna** menampilkan frekuensi hingga 128 warna teratas. Klik warna untuk meredupkan area lain. Ambil palet mengganti palet dengan maksimal 32 warna dominan.
- **Atlas** memotong bingkai aktif menjadi petak berukuran tetap. Simpan dulu karena proses mengganti isi proyek. Sisa tepi tidak ikut. Ekstraksi ubin unik menghasilkan PNG dan indeks JSON mulai nol.
- **Penanda** menyimpan koordinat per bingkai. Klik gambar, ubah ukuran atau sudut, lalu tambahkan. Klik entri bertanda × untuk menghapusnya.
- **Kostum** menyimpan daftar nama lapisan yang terlihat. Gunakan nama unik dan tetap.
- **Pustaka** membuat arsip bernama di penyimpanan lokal. Nama yang sama mengganti arsip lama. Pilih Bandingkan untuk menggeser batas gambar. Kuota bergantung pada peramban.

## Format

| Jenis | Perilaku |
|---|---|
| PCraft dan JSON proyek | Menyimpan piksel RGBA, lapisan, tautan, palet, durasi, tag dan metadata |
| PNG, JPG, WebP | Impor gambar diam. WebP animasi dibaca sebagai gambar pertama |
| GIF | Impor multibingkai dan ekspor dengan kuantisasi warna serta transparansi biner |
| ASE dan Aseprite | Warna terindeks 8 bit, abu-abu 16 bit, RGBA 32 bit, sel mentah, terkompresi dan tertaut, tag serta palet. Ubin tertanam dirasterkan. Sematkan tileset eksternal lebih dulu. Grup bertingkat dan efek khusus bisa berubah |
| PXP v1 dan v2 | Buka dan ekspor lapisan, sel, tag, palet, ubin, penanda dan kanal material. Batas 1024 × 1024, 64 lapisan, 512 bingkai dan 33.554.432 piksel gabungan. Gunakan PCraft untuk menyimpan semua data khusus studio. Aplikasi lain dapat mengabaikan ekstensi seperti profil lokal dan audio |
| PSD | Lapisan raster tingkat atas atau hasil gabungan. Ratakan grup atau efek rumit lebih dulu |
| APNG dan WebP | Ekspor animasi. WebP menggunakan enkoder peramban |
| SVG | Pembungkus PNG, tanpa konversi kurva |
| ZIP | atlas.png, atlas.json dan urutan PNG dalam direktori png |

Impor dibatasi 128 MiB per berkas. Kanvas besar, banyak lapisan dan banyak bingkai membutuhkan memori tinggi. Simpan proyek asli secara terpisah.

## Ekspor beberapa proyek

Setelah instalasi dependensi dan Chromium, buat folder keluaran kosong. CLI memakai renderer yang sama dengan editor melalui peramban tanpa antarmuka.

```sh
npm run cli -- periksa hasil hiu.pcraft
npm run cli -- gif hasil hiu.pcraft ombak.pcraft
```

Nama yang sudah ada tidak ditimpa. Status keluar bukan nol menandakan ada berkas gagal. Pilihan lain meliputi png, apng, webp, zip, svg dan sheet.

## Menyiapkan aset permainan

Gunakan **Edit** untuk membuka [material dan cahaya](MATERIAL.md), [peta ubin, rig dan sinkronisasi](PETA-RIG.md), atau [makro dan agen](OTOMASI.md). Panel Cahaya di Lab tetap tersedia untuk pemeriksaan cepat.

1. Tambahkan tag untuk setiap gerakan. Gunakan **Rig dan penanda** untuk menempatkan Pivot, Socket, Hitbox, Hurtbox dan Event.
2. Pilih **Ekspor → godot** atau **unity**. Ekstrak ZIP ke folder tersendiri. Untuk pembaruan berulang, gunakan profil dengan format mesin yang sama.
3. Di Godot 4, buka PixelCraft.tscn setelah impor tekstur. Simpan skrip, atlas dan JSON dalam satu direktori. Untuk peta, gunakan peta.tscn dari paket peta.
4. Di Unity, ekstrak ke subfolder Assets. Biarkan folder Editor, pixelcraft.txt dan tekstur di tempatnya. Setelah kompilasi dan impor, seret PixelCraft.prefab ke adegan. Paket menyertakan komponen pemutar, potongan sprite dan pembuatan klip. Simpan perubahan manual di luar folder hasil.
5. Jalankan animasi di adegan uji. Periksa arah normal, pencahayaan dan ukuran piksel sesuai pipeline grafis tujuan. Lihat [uji mesin](UJI.md) dan [opsi atlas](CLI.md).

## Pintasan

| Tombol | Aksi |
|---|---|
| Ctrl N / Ctrl O | Buat atau impor |
| Ctrl S / Ctrl E | Simpan atau ekspor |
| Ctrl Z / Ctrl Y | Urungkan atau ulangi |
| Ctrl Shift M / Ctrl Shift E | Makro dan agen / sinkronisasi manual |
| Ctrl K | Pencarian perintah |
| F1 | Bantuan, tur dan kustomisasi |
| F4 | Mode fokus |
| B / 0 | Pensil atau paskan gambar |

Sebagian kombinasi dapat diambil alih peramban. Gunakan menu untuk perintah yang sama.
