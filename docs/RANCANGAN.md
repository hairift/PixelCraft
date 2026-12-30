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
| Panel, Varian | Lapisan, waktu, audio sesi dan palet |
| inti, model | Struktur, komposit dan contoh |
| Lanjutan, gerak, lab | Peta material, analisis, pergeseran dan metadata |
| berkas | Pembacaan format, konversi, atlas dan ZIP |
| src-tauri/src/main.rs | Dialog, izin jalur dan penggantian proyek melalui berkas sementara |

## Tampilan dan gerak

Ukuran desktop minimum 1024 × 680. Bidang kerja memakai warna netral kebiruan dan aksen biru untuk alat aktif. Palet karya tidak ikut berubah saat tema berganti. Transisi menggunakan peta derau beberapa skala untuk mengatur waktu muncul tiap piksel mulai dari kanan atas. Durasi sekitar 1,1 detik. Perangkat dengan pengurangan gerakan atau tanpa View Transitions langsung berganti tema.

## Verifikasi

Uji unit menilai seleksi, banjir warna, komposit warna, lintasan dan selip. Playwright memeriksa ukuran kanvas, menggambar, membatalkan, membaca ulang sel taut, transparansi PNG, pembagian atlas dan keluaran ekspor. Jalankan dengan variabel lingkungan FOTO=1 untuk memperbarui bukti visual. CI membangun NSIS dan DMG. Hasil build tidak menggantikan uji pemasangan pada perangkat pengguna.
