# Material dan cahaya

Buka **Edit → Material dan cahaya**. Pilih bingkai dengan penggeser di bawah gambar. Pengaturan berubah dalam draf terpisah. **Terapkan** memindahkan draf ke proyek sebagai satu langkah riwayat. Gunakan **Ctrl S** di jendela utama untuk menyimpannya ke berkas. Perintah urungkan dan ulangi di dalam dialog berlaku pada draf.

## Menyinari adegan

1. Di **Cahaya**, pilih lampu bernomor. Seret penanda di atas gambar untuk menggeser sumber. Shift dan seret memindahkan lampu aktif di tampilan lain.
2. Atur jenis titik atau matahari, warna, daya, ketinggian dan jangkauan. Tambahkan hingga 16 lampu. Ikon mata menonaktifkan satu sumber tanpa menghapusnya.
3. Atur cahaya sekitar dan karakter permukaan. Pilih warna pemancar di **Lukis → Emisi** atau warnai piksel emisi satu per satu. Kembali ke **Cahaya** untuk mengatur pijar dan kekuatan garis CRT.
4. Pilih **Hasil** untuk melihat perhitungan pencahayaan. Tombol putar memakai durasi tiap bingkai. Preset Laguna, Senja dan Bulan mengganti susunan lampu dan intensitas sekitar.

Editor menghitung pantulan spekular GGX, redaman Smith-Schlick dan Fresnel Schlick dalam ruang linier dengan kamera ortografis. Pijar memakai dua tahap pengaburan separabel. Hasil di mesin permainan bergantung pada penataan lampu dan ruang warna mesin tersebut.

## Menyunting saluran

Pilih **Lukis**. Dasar menyunting lapisan yang sedang aktif. Saluran lain tersimpan terpisah per bingkai sehingga tidak menimpa warna dasar. **Asli** menampilkan komposit dasar. **Paduan** menimpa gambar referensi secara visual dengan saluran yang dipilih. Meninjau saluran tidak menukar sumber normal.

| Saluran | Kegunaan |
|---|---|
| Normal | Gunakan roda arah dan Alt + klik untuk mengambil sampel. Pilih Datar, Angkat, Tekan atau Halus. Pencerminan kuas menyesuaikan vektor. Tombol 90° memutar arah vektor di bingkai aktif. |
| Spekular | Nilai mengatur intensitas. Kehalusan mengatur lebar sorotan. Tanpa kilau menulis intensitas nol. Penghapus mengembalikan pengaturan global. |
| Emisi | Warna yang tampak sekalipun semua sumber dinonaktifkan. |
| Tinggi | Tinggi relief. Aktifkan pengulangan untuk mengambil gradien melintasi batas tekstur. |
| Oklusi | Meredupkan bagian yang kurang menerima cahaya sekitar. |
| Kekasaran | Mengatur penyebaran pantulan. |
| Logam | Mengubah bobot pantulan berwarna terhadap cahaya baur. |

Untuk membuat normal dari siluet, pilih profil, lebar tepi, kekuatan dan ambang alfa. **Isi piksel kosong saja** melindungi sentuhan manual. Matikan opsi itu untuk mengganti seluruh peta. **Semua bingkai** menghitung dalam satu transaksi yang dapat dibatalkan. **Dari tinggi** memakai tinggi yang dilukis serta kecerahan dasar pada piksel tanpa data. Salin relief ke kuas untuk menyunting normal secara manual.

Opsi **−Y · DirectX** mengubah interpretasi dan arah normal baru. Data lama tetap disimpan. Ekspor biasa mengikuti orientasi sumber, Godot dan Unity memakai +Y, Unreal memakai −Y.

## Model 3D

Buka **3D** untuk memutar kubus atau mengimpor model GLB 2 statis. Gunakan model tanpa kompresi, UV0, maksimal 64 MiB dan 100.000 segitiga. Hierarki transformasi diterapkan ke posisi sudut. Material asal diganti dengan tekstur proyek.

- **Orbit** memutar tampilan. **Lukis** memilih texel berdasarkan kedalaman permukaan yang terlihat. Atur kuas di tab Lukis.
- **Cari** menunjukkan koordinat piksel dan jumlah segitiga yang terlihat menggunakan texel tersebut.
- **Ubin** menerima lebar, tinggi dan indeks mulai nol. Ukuran harus membagi kanvas tanpa sisa. Klik bidang kubus atau segitiga impor untuk memetakan petak.
- Simpan **GLB · UV** sebelum menutup jendela. Model dan UV hanya aktif selama dialog terbuka. GLB menyertakan albedo, normal, ORM dan emisi untuk bingkai terpilih. Posisi dan UV dipertahankan, sedangkan animasi model, kulit dan atribut lain tidak diekspor.

## Ekspor

| Pilihan | Keluaran |
|---|---|
| Pencahayaan | PNG untuk bingkai aktif, GIF, APNG, WebP, lembar sprite atau urutan PNG ZIP untuk animasi |
| Peta PBR semua bingkai | PNG dasar, normal `_n`, spekular `_s`, emisi `_e` dan daftar durasi. Godot menyimpan intensitas di RGB dan kehalusan di alfa. |
| Material 3D | ZIP berisi albedo, normal, ORM dan emisi. Merah ORM memuat oklusi, hijau kekasaran, biru kadar logam. Godot mendapat sumber ORMMaterial3D. Unity mendapat berkas URP Lit, mask dan metadata tekstur. |
| Tampilan 2D | PNG dari tampilan terpilih tanpa penanda kontrol |

Ekspor langsung memakai draf saat ini. Bila ingin mempertahankan penyesuaian material yang dibuat di mesin, ekstrak versi selanjutnya ke direktori baru dan salin hanya tekstur yang dibutuhkan. Pengujian paket otomatis memeriksa isi arsip. Perlu pengecekan visual terpisah di mesin tujuan.
