# Makro, agen dan palet

## Menjalankan perubahan berulang

Buka **Edit → Makro dan agen**. Tambahkan langkah, atur parameternya, lalu gunakan panah untuk mengubah urutan. Periksa bingkai pada panel kanan. Tombol **Putar** memperlihatkan hasil antara, sedangkan **Terapkan** mengubah tab. Gunakan **Ctrl Z** untuk mengembalikan gambar. Hasil sinkronisasi yang sudah ditulis ke disk tetap ada.

- Hapus bintik memeriksa kelompok piksel dengan delapan tetangga. Ukuran maksimum 1 menghapus piksel tunggal.
- Garis tepi menyediakan mode solid dan selOut, konektivitas empat atau delapan, ketebalan satu atau dua piksel, di dalam atau di luar objek.
- Pangkas mengukur gabungan seluruh lapisan dan bingkai. Simpan salinan terlebih dahulu jika menggunakan peta, material atau rig yang menyimpan koordinat terpisah.
- Peta normal menghasilkan lapisan tersembunyi `_n` dari siluet setiap bingkai. Sesuaikan parameter bevel dari 1 hingga 16.
- Sinkronkan mengirim salinan hasil pada tahap tersebut ke profil keluaran. Pratinjau tidak menulis ke folder tujuan.

Beri nama lalu tekan ikon disket untuk menyimpan ke proyek. Makro proyek dapat dicari dengan **Ctrl K**. **Simpan di perangkat** memakai penyimpanan lokal. Pilih nama yang sama untuk memperbarui makro. Ekspor makro tunggal sebagai JSON atau semua makro proyek sebagai paket. Saat mengimpor, periksa daftar sebelum menekan **Pasang dan timpa nama sama**. Batas impor 512 KiB, 32 makro per paket dan 64 langkah per makro.

## Agen JSON

Pilih **Agen · JSON → Demo bintang** untuk melihat contoh. Indeks bingkai, lapisan dan koordinat dimulai dari nol. Jika lapisan dan bingkai tidak ditentukan, editor menggunakan pilihan aktif. Contoh untuk kanvas minimal 8 × 8.

```json
[
  {"op":"addLayer","name":"Sinyal"},
  {"op":"drawLine","layer":"Sinyal","x0":1,"y0":4,"x1":6,"y1":4,"color":"#61d2ff"},
  {"op":"setPixels","layer":"Sinyal","pixels":[{"x":3,"y":4,"color":"#ffffff"}]}
]
```

Gunakan tombol **Konteks** untuk menyimpan ukuran kanvas, daftar lapisan, durasi, palet dan daftar operasi. Agen menerima data deklaratif. Perintah yang tidak dikenal ditolak sebelum proyek diganti.

## MCP melalui stdio

Jalankan dari direktori sumber setelah `npm ci` dan `npx playwright install chromium`. Tentukan satu proyek yang sudah disimpan.

```sh
node --experimental-strip-types scripts/mcp.mjs "contoh.pcraft"
```

Contoh konfigurasi klien MCP dengan jalur absolut.

```json
{
  "mcpServers": {
    "pixelcraft": {
      "command": "node",
      "args": ["--experimental-strip-types", "D:/PixelCraft/scripts/mcp.mjs", "D:/Karya/hiu.pcraft", "--live"]
    }
  }
}
```

`pixelcraft_schema` mencantumkan operasi dan format. `pixelcraft_inspect` membaca struktur, `pixelcraft_validate` memeriksa palet, `pixelcraft_render_preview` mengembalikan PNG serta `pixelcraft_export` mengembalikan aset berkode base64. `pixelcraft_apply_ops` menerima `ops`, sedangkan `pixelcraft_run_macro` menerima `steps`. Keduanya melakukan simulasi secara bawaan. Penulisan proyek disk memerlukan opsi proses `--write` serta parameter `dryRun: false`. Gunakan salinan terpisah dari tab yang sedang dikerjakan.

Opsi `--live` membuat berkas pendamping `.pcraft.pclink`. Pada aplikasi desktop pilih **Agen → Hubungkan MCP** dan pilih berkas tersebut. Gunakan hanya berkas dari proses yang dipercaya dalam folder pribadi. Biarkan dialog terbuka. `pixelcraft_live_status` membaca tab yang terhubung dan `pixelcraft_live_preview` menampilkan hasil sementara. `pixelcraft_live_apply_ops` meminta persetujuan di editor. Untuk draf bertahap gunakan `pixelcraft_live_stream` dengan `action` berupa `begin`, `append` (seq meningkat mulai 1), `preview`, lalu `commit` atau `cancel`. Satu berkas melayani satu sesi. Sambungan desktop memerlukan aplikasi Tauri. Edisi HTML mendukung agen JSON lokal.

## Audio dan warna

Di linimasa buka **Audio dan sel**. Pilih berkas yang dapat dibaca peramban, maksimum 32 MiB. Gunakan nilai mulai positif untuk menunda suara atau negatif untuk melewati awal lagu. Geser penanda bingkai untuk mengatur posisi. Audio, volume dan offset tertanam dalam proyek PCraft. Codec yang tersedia bergantung pada sistem. Ekspor gambar animasi tidak menyertakan audio.

Pada menu palet pilih **Varian palet dan LUT**. Edit petak warna dan simpan dengan nama. Pilih **Tampilan langsung** untuk menerapkan varian pada pratinjau dan ekspor tanpa mengganti piksel sumber. Pipet mengambil warna sumber secara bawaan. Centang **Warna tampilan** untuk mengambil warna hasil. Ekspor LUT menyimpan palet sumber di baris pertama, lalu varian berukuran sama di baris berikutnya.
