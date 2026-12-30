# Peta, rig karakter, dan sinkronisasi

## Membuat lapisan ubin

1. Pilih lapisan sumber dan bingkai yang ingin dijadikan kumpulan ubin. Buka **Edit → Peta ubin**. Lapisan sumber tetap utuh bila jendela ditutup.
2. Di **Ekstrak ulang**, pilih lapisan aktif atau hasil gabungan. Atur lebar dan tinggi ubin agar membagi ukuran kanvas secara tepat. Pilih **Ekstrak**. Petak transparan menjadi kosong dan pola identik memakai satu nomor. **+ PNG** menambahkan ubin dari gambar eksternal.
3. Pilih ubin lalu seret kuas cap, putar, balikkan, atau isi daerah tersambung. Ubin persegi berputar 90°, sedangkan ubin persegi panjang berputar 180°. Klik kanan menghapus satu ubin. Alat piksel bersama mengubah seluruh kemunculan ubin tersebut, termasuk yang diputar atau dibalik.
4. Aktifkan **Ulang 3×3** untuk memeriksa dan melukis melintasi batas. **Sambungkan kedua tepi** menghubungkan tetangga otomatis di sisi berlawanan.
5. Pilih **Lapisan baru**. Sel seluruh bingkai berbagi satu peta statis. Buka kembali dari lapisan itu dan pilih **Perbarui peta** untuk menimpa semua bingkai berdasarkan peta tersimpan. Jika piksel diedit di luar editor ubin, ekstrak ulang bingkai tersebut sebelum memperbarui peta.

### Sambungan otomatis

Gunakan **Ubin otomatis**. Pilih pola panah lalu tetapkan ubin dengan **Pasang**. Pola titik adalah ubin tunggal dan cadangan. Bit 1, 2, 4 dan 8 menunjukkan tetangga utara, timur, selatan dan barat. **Periksa sudut** juga memakai bit 16, 32, 64 dan 128 untuk timur laut, tenggara, barat daya dan barat laut. Sudut hanya aktif bila kedua sisi pendampingnya terisi. Tersedia 16 pola sisi atau 47 kombinasi dengan sudut.

**Urut dari pilihan** memetakan nomor ubin berurutan mulai dari ubin yang dipilih sesuai urutan menu pola. Pola sudut yang belum diisi memakai pola sisinya. Hanya goresan alat otomatis yang berpartisipasi. Menghapus satu petak memperbarui tetangga. Tombol urungkan dan ulangi di sini berlaku selama jendela terbuka.

### Berkas peta

**ZIP** memuat sumber JSON, tekstur PNG, TSX dan TMX untuk Tiled, serta TileSet dan adegan TileMapLayer untuk Godot 4.3+. Ubin persegi juga menghasilkan JSON berstruktur LDtk dengan ekstensi .ldtk. Pertahankan semua berkas di direktori yang sama. Variasi putaran dan pencerminan dirasterkan satu kali per kombinasi agar setiap mesin memakai indeks atlas yang konsisten. Ekspor jendela ini berlaku untuk peta aktif.

## Rig dan penanda

Buka **Edit → Rig dan penanda**. Semua perubahan disusun di salinan kerja. **Terapkan** menyimpan perubahan sebagai satu langkah riwayat. Menutup jendela tanpa menerapkan membatalkannya.

### Koordinat per bingkai

- Gunakan **Baru**, pilih jenis dan nama. Klik gambar untuk menempatkan Pivot, Socket, atau Event. Seret untuk membuat Hitbox, Hurtbox, atau bidang tengah 9-slice. Ukuran dihitung dalam piksel sumber. Koordinat dimulai di kiri atas, sudut Socket dalam derajat searah jarum jam. Event memiliki muatan teks.
- Pilih entri untuk menggeser penanda atau mengubah nilainya. Hanya satu Pivot dan satu bidang tengah 9-slice yang dibuat per bingkai. Beri nama unik pada penanda lain dalam jenis yang sama.
- **Ke berikutnya** menyalin penanda ke bingkai berikut. Interpolasi memakai durasi asli masing-masing bingkai dan penanda tujuan bernama sama. Tanpa penanda akhir, posisi disalin ke seluruh rentang.
- **Urutan** mengubah tumpukan lapisan per bingkai. Baris paling atas adalah lapisan dasar. Pilih **Urutan bawaan** untuk mengikuti panel lapisan lagi.

### Perlengkapan dan gerak

1. Di **Kostum**, tambahkan slot, misalnya Kepala. Pilih grup atau centang lapisan untuk setiap item. Beri nama lalu tambah. Buat slot lain, misalnya Tangan.
2. Tentukan satu item aktif per slot atau pilih **Lepas**. Rekam kombinasi sebagai kostum bernama. Nama identik memperbarui kombinasi. Referensi memakai ID lapisan agar pergantian nama tetap aman.
3. **ZIP · bySlotItem** mengekspor atlas dasar, atlas terpisah per item, dan rig.json berisi indeks bingkai, durasi, penanda, pilihan, serta daftar aset. Berkas dasar hanya memuat lapisan terlihat yang bukan anggota slot.
4. Di **Lintasan**, klik serangkaian titik. Titik pertama adalah acuan perpindahan relatif. Rentang menggunakan nomor mulai satu. **Buat gerak** menyalin gambar awal sepanjang garis berdasarkan panjang segmen dan waktu. Ayunan menambahkan pergeseran vertikal yang mereda. Jejak mengisi sela gerak dengan salinan transparan. Piksel di luar batas terpotong.
5. Di **Kontak kaki**, pilih rentang dan satu atau dua Socket pada telapak kaki. Masukkan laju horizontal dalam piksel per detik. Angka menunjukkan pergeseran kaki relatif terhadap lantai dari bingkai sebelumnya. Pilih hasil untuk melompat. Pasangan yang kehilangan salah satu Socket dilewati.

## Sinkronisasi

Di **Edit → Profil sinkronisasi**, buat profil unik, pilih format, kemudian pilih direktori khusus keluaran. Gunakan satu folder berbeda per profil. Desktop Tauri atau Chromium dengan akses folder diperlukan. Hak akses harus diberikan ulang ketika membuka ulang proyek. Lokasi folder tidak dimasukkan ke proyek. Pilihan otomatis dan nama profil tersimpan saat proyek disimpan.

Pilih **Ekspor** untuk satu profil, **Sinkronkan semua** untuk seluruh profil, atau centang **Saat menyimpan**. Sinkronisasi memeriksa isi berkas dan catatan sidik SHA-256 lokal. Perubahan eksternal yang bertentangan dilaporkan sebelum menulis aset. Simpan perubahan eksternal terlebih dahulu atau pindahkan ekspor ke folder baru.
