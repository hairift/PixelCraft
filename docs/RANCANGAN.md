# Rancangan studio

PixelCraft mengutamakan pekerjaan lokal. Pengguna dapat memeriksa animasi sambil melukis tanpa menutup kanvas. Posisi tetap alat di kiri, warna dan lapisan di kanan, serta waktu di bawah menjaga posisi tangan saat berpindah bingkai. Nami menjadi ikon aplikasi dan contoh yang dapat dibongkar menjadi empat lapisan.

```mermaid
flowchart LR
  A[Contoh, impor atau draf] --> B[Tab proyek]
  B --> C[Kanvas dan seleksi]
  B --> D[Palet dan lapisan]
  B --> E[Linimasa]
  B --> F[Lab]
  C & D & E & F --> G[Salinan perubahan]
  G --> H[Riwayat per tab]
  G --> I[IndexedDB]
  G --> J[Kompositor RGBA]
  J --> K[Bingkai, klip atau atlas]
  G --> L[Serialisasi PCraft]
  L --> M[Tauri dan Rust atau unduhan HTML]
```

## Kontrak data

Koordinat berawal di kiri atas. Indeks piksel adalah y × lebar + x. Nilai kosong berarti transparan. Warna memakai heksadesimal RGB atau RGBA. Lapisan indeks nol berada paling bawah. Sel berbagi referensi selama tertaut. Serialisasi versi 1 menuliskan indeks asal ke tabel taut. Pembacaan memeriksa ukuran, jumlah sel, durasi dan warna sebelum memulihkan referensi.

## Komponen

| Berkas | Tanggung jawab |
|---|---|
| App, draf | Tab, tema, bahasa, bantuan, riwayat dan pemulihan |
| Kanvas, piksel | Penunjuk, kisi, alat gambar, area pilihan |
| Panel, Varian | Lapisan, waktu, audio tertanam dan palet |
| inti, model | Struktur, komposit dan contoh |
| Lanjutan, gerak, lab | Peta material, analisis, pergeseran dan metadata |
| Material, cahaya, petaMaterial, geometri | Kanal per bingkai, lampu titik dan arah, pemetaan UV dan GLB |
| Peta, dataPeta, arsipPeta | Kumpulan ubin, bit tetangga, transformasi, TMX, LDtk dan Godot |
| Rig, dataRig, arsipRig | Titik acuan, kontak kaki, lintasan, slot dan atlas kostum |
| Otomasi, aksi | Pemeriksaan JSON, salinan draf, tinjauan dan penerapan sebagai satu langkah riwayat |
| Sinkron, sinkronisasi, mesin | Profil, izin folder per tab, sidik isi, paket dan pemutar mesin |
| ase, pxp | Pembaca biner, dekompresi dan pemetaan ke model PCraft |
| berkas | Pembacaan format, konversi, atlas dan ZIP |
| src-tauri/src/main.rs | Dialog, izin jalur dan penggantian proyek melalui berkas sementara |

## Tampilan dan gerak

Ukuran desktop minimum 1024 × 680. Bidang kerja memakai warna netral kebiruan dan aksen biru untuk alat aktif. Palet karya tidak ikut berubah saat tema berganti. Transisi menggunakan peta derau beberapa skala untuk mengatur waktu muncul tiap piksel mulai dari kanan atas. Durasi sekitar 1,1 detik. Perangkat dengan pengurangan gerakan atau tanpa View Transitions langsung berganti tema.

## Verifikasi

Uji unit menilai seleksi, banjir warna, komposit warna, lintasan dan selip. Playwright memeriksa ukuran kanvas, menggambar, membatalkan, membaca ulang sel taut, transparansi PNG, pembagian atlas dan keluaran ekspor. Jalankan dengan variabel lingkungan FOTO=1 untuk memperbarui bukti visual. CI membangun NSIS dan DMG. Hasil build tidak menggantikan uji pemasangan pada perangkat pengguna.
