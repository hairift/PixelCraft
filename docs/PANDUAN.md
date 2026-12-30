# Panduan PixelCraft 0.1

## Instalasi

Unduh berkas yang sesuai dari [halaman rilis](https://github.com/hairift/PixelCraft/releases/tag/v0.1.0). Windows menggunakan pemasang NSIS. Pada macOS, buka DMG dan salin aplikasi ke Applications. Paket pratinjau belum ditandatangani atau dinotarisasi. Bila perangkat membatasi aplikasi tanpa tanda tangan, gunakan edisi HTML di peramban Chromium modern. Simpan HTML dan buka secara lokal. Semua aset antarmuka sudah tertanam.

## Proyek pertama

1. Pilih **Berkas → Proyek baru** untuk kanvas kosong. Untuk berlatih, lanjutkan contoh Nami yang sudah terbuka.
2. Klik lapisan di kanan. Gunakan ikon mata untuk menilai satu lapisan dan gembok untuk melindunginya.
3. Klik petak warna. Gunakan pensil untuk garis bebas atau seleksi untuk memindahkan area. Tekan **0** untuk menyesuaikan tampilan. Zoom tidak mengubah ukuran ekspor.
4. Simpan dengan **Ctrl S**. Pilih nama akhiran `.pcraft`. Draf lokal memakai IndexedDB pada profil pengguna. Buka logo untuk mengakses draf. Simpan salinan berkas sebelum membersihkan data peramban.
5. Pilih **Ctrl E → PNG** untuk mengekspor bingkai terpilih dengan latar transparan di area yang kosong.

## Animasi

Atur FPS bawaan untuk bingkai baru. Durasi bingkai yang sudah ada dapat berbeda. Sel yang ditautkan berbagi isi. Duplikasikan jika perubahan harus berlaku pada satu bingkai saja. Pilih mode matriks untuk memeriksa perpotongan lapisan dan waktu. Audio hanya tersedia selama sesi.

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
| ASE dan Aseprite | Pembaca RGBA 32 bit untuk sel mentah, terkompresi dan tertaut. Efek, hierarki dan posisi sel tertaut bisa berbeda |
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

## Pemutar atlas

Ekspor ZIP dan ekstrak dua berkas atlas. Pada Godot 4, pasang [skrip](../plugins/Godot/PemutarPixelCraft.gd) ke AnimatedSprite2D dan isi tekstur serta data JSON. Pada Unity, tambahkan [komponen](../plugins/Unity/PemutarPixelCraft.cs) ke objek SpriteRenderer. Gunakan filter Point, tanpa kompresi atau perubahan ukuran. Tetapkan tekstur dan TextAsset JSON. Pemutar mengulang seluruh urutan. Penanda, kostum dan tag belum dijalankan otomatis. Uji di proyek terpisah karena kedua integrasi belum diverifikasi di mesin.

## Pintasan

| Tombol | Aksi |
|---|---|
| Ctrl N / Ctrl O | Buat atau impor |
| Ctrl S / Ctrl E | Simpan atau ekspor |
| Ctrl Z / Ctrl Y | Urungkan atau ulangi |
| Ctrl K | Pencarian perintah |
| F1 | Bantuan, tur dan kustomisasi |
| F4 | Mode fokus |
| B / 0 | Pensil atau paskan gambar |

Sebagian kombinasi dapat diambil alih peramban. Gunakan menu untuk perintah yang sama.
