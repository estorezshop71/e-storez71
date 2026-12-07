# E-Storez71

---

## 1. Ringkasan & Tujuan Aplikasi
- **Nama Aplikasi**: E-Storez71
- **Penjelasan Singkat**: Website toko online untuk menjual produk secara langsung kepada pelanggan tanpa akun, dengan pembayaran QRIS atau Virtual Account, ongkos kirim otomatis dari RajaOngkir, dan dashboard admin untuk mengelola produk, stok, pesanan, dan kode diskon.
- **Masalah yang Diselesaikan**:
  - Pelanggan ingin membeli produk dengan cepat tanpa harus membuat akun terlebih dahulu.
  - Pemilik toko perlu menghitung ongkos kirim secara akurat sesuai kota tujuan dan berat barang.
  - Pemilik toko perlu tahu stok yang tersisa agar tidak menjual barang yang sudah habis.
  - Pemilik toko perlu mengetahui pesanan mana yang sudah dibayar dan mana yang masih menunggu pembayaran.
  - Pelanggan perlu mendapat bukti pembayaran lewat email tanpa harus menghubungi toko.
- **Pengguna Aplikasi**:
  - Pelanggan (pengunjung, tanpa login): menelusuri produk, memasukkan barang ke keranjang, checkout, membayar, dan memeriksa status pesanan dengan nomor pesanan dan email.
  - Admin: masuk ke dashboard untuk mengelola produk dan stok, memantau dan memperbarui status pesanan, serta mengelola kode diskon.
- **Target Keberhasilan**:
  - Pelanggan dapat menyelesaikan checkout dari halaman keranjang sampai muncul instruksi pembayaran (asumsi: di bawah 3 menit tanpa bantuan).
  - Ongkos kirim tampil di halaman checkout setelah pelanggan memilih kota tujuan dan kurir (asumsi: tanpa perlu muat ulang halaman).
  - Email konfirmasi pembayaran terkirim ke pelanggan setelah status pesanan berubah menjadi Dibayar (asumsi: setelah notifikasi pembayaran diterima dari gateway).

---

## 2. Batasan Pembuatan Sistem (Versi Awal MVP)

### Yang Dikerjakan:
- Website e-commerce lengkap: halaman katalog produk, halaman detail produk, halaman keranjang, halaman checkout, halaman instruksi pembayaran, dan halaman cek riwayat pesanan.
- Keranjang belanja: pelanggan menambah, mengubah jumlah, dan menghapus produk di keranjang yang disimpan di browser.
- Manajemen stok produk: admin mengatur jumlah stok setiap produk. Stok dikurangi saat pesanan berstatus Dibayar.
- Integrasi payment gateway dengan QRIS dan VA: pelanggan memilih QRIS atau Virtual Account, lalu status pembayaran diterima otomatis dari gateway melalui webhook.
- Kalkulasi ongkir otomatis memakai RajaOngkir: ongkos kirim dihitung dari kota tujuan, berat total barang, dan kurir yang dipilih pelanggan.
- Dashboard admin: halaman ringkasan dan halaman pengelolaan produk, pesanan, dan kode diskon, dilindungi login admin.
- Riwayat pesanan untuk pelanggan: pelanggan melihat status dan rincian pesanannya dengan memasukkan nomor pesanan dan email. Pelanggan tidak perlu akun.
- Notifikasi email saat pesanan dibayar: sistem mengirim email konfirmasi ke pembeli ketika status pesanan berubah menjadi Dibayar.
- Kode diskon: admin membuat kode diskon persen atau nominal, pelanggan memasukkan kode di halaman checkout.
- Login admin: diperlukan agar dashboard admin dapat dipakai dengan aman. Admin masuk dengan email dan password. Tidak ada pendaftaran akun admin dari halaman publik.
- Batasan dari user: checkout tanpa akun. Tidak ada registrasi atau login untuk pelanggan.

### Yang Tidak Dikerjakan di Versi Awal:
- Semua fitur di luar daftar Yang Dikerjakan.

### Asumsi & Pertanyaan Terbuka:
- **Asumsi**:
  - Kurir yang ditawarkan saat checkout adalah JNE, J&T, dan SiCepat. Daftar ini bisa diubah admin toko sebelum rilis.
  - Setiap produk wajib memiliki berat dalam gram (minimal 1 gram) agar ongkos kirim dapat dihitung.
  - Pesanan yang belum dibayar tidak dibatalkan otomatis oleh sistem. Pesanan dibatalkan hanya oleh admin.
  - Pelanggan memeriksa riwayat pesanannya dengan memasukkan nomor pesanan dan alamat email yang dipakai saat checkout.
  - Nomor pesanan dibuat otomatis dengan format ES71-YYMMDD-XXXX (contoh: ES71-250318-0042).
  - Setiap pesanan hanya bisa memakai satu kode diskon.
  - Bank Virtual Account yang tersedia adalah BCA, BNI, BRI, dan Mandiri. Daftar ini mengikuti kesepakatan dengan penyedia gateway.
- **Pertanyaan Terbuka**:
  - Penyedia payment gateway untuk QRIS dan VA belum ditentukan. Jawaban klarifikasi "Transfer Manual" bertentangan dengan IDE yang menulis "integrasi payment gateway dengan QRIS dan VA". Dokumen ini memakai IDE, yaitu integrasi gateway QRIS dan VA. Mohon konfirmasi apakah pilihan Transfer Manual dibatalkan, dan sebutkan nama gateway beserta biaya transaksinya.
  - Kota asal pengiriman toko (nama kota dan kode kota RajaOngkir) dan alamat toko yang akan tampil di email pesanan.
  - Alamat email pengirim notifikasi (contoh: pesanan@domainanda.com) dan apakah domainnya sudah dimiliki.

---

## 3. Daftar Halaman & Struktur Menu

### A. Area Publik (Tanpa Login)
- `/` (Katalog Produk): daftar semua produk aktif dengan gambar, nama, harga, dan status stok (tersedia atau habis). Tombol "Lihat Produk" menuju detail.
- `/produk/[slug]` (Detail Produk): gambar, nama, harga, deskripsi, jumlah stok tersisa, pilihan jumlah, dan tombol "Tambah ke Keranjang".
- `/keranjang` (Keranjang Belanja): daftar produk di keranjang, ubah jumlah, hapus produk, subtotal, dan tombol "Lanjut ke Checkout".
- `/checkout` (Checkout): formulir data pembeli (nama, email, nomor WhatsApp, alamat, kota tujuan), pilihan kurir, ringkasan pesanan dengan ongkos kirim, kolom kode diskon, pilihan metode pembayaran (QRIS atau Virtual Account), dan tombol "Buat Pesanan".
- `/pembayaran/[kode]` (Instruksi Pembayaran): kode QR untuk QRIS atau nomor Virtual Account beserta total yang harus dibayar, dan status pembayaran yang diperbarui otomatis.
- `/pesanan` (Cek Riwayat Pesanan): formulir nomor pesanan dan email. Jika cocok, tampil status pesanan, rincian barang, ongkos kirim, dan total.
- `/admin/login` (Login Admin): formulir email dan password admin.

### B. Area Admin (Login Admin)
- `/admin` (Dashboard Admin): jumlah pesanan per status (Menunggu Pembayaran, Dibayar, Dikirim, Selesai, Dibatalkan) dan tautan ke menu pengelolaan.
- `/admin/produk` (Daftar Produk): tabel produk dengan nama, harga, stok, dan status aktif. Tombol "Tambah Produk".
- `/admin/produk/baru` (Tambah Produk): formulir nama, slug, deskripsi, harga, berat, stok, gambar, dan status aktif.
- `/admin/produk/[id]` (Ubah Produk): formulir yang sama dengan data terisi, termasuk ubah stok.
- `/admin/pesanan` (Daftar Pesanan): tabel pesanan dengan kode, nama pembeli, total, status, dan tanggal.
- `/admin/pesanan/[id]` (Detail Pesanan): rincian barang, data pengiriman, pembayaran, dan tombol perubahan status yang diizinkan.
- `/admin/diskon` (Kode Diskon): tabel kode diskon, formulir tambah dan ubah kode diskon, serta status aktif.

---

## 4. Pedoman UI/UX & Design System
- **Skema Warna**:
  - Warna primer brand: Hijau Zamrud #059669. Dipakai untuk link aktif, aksen penting, ikon aktif, fokus input (ring), dan badge status "Tersedia".
  - Tombol utama dan tombol aksi: latar #047857 dengan teks #FFFFFF (kontras 5.48:1, lolos WCAG AA). Hover: #065F46.
  - Catatan kontras: teks putih di atas #059669 hanya mencapai rasio 3.77:1, belum memenuhi AA untuk teks normal. Karena itu tombol memakai #047857 (skala 700 dari hue yang sama). #059669 tetap warna primer untuk elemen selain tombol berteks putih.
  - Skala turunan hijau (hue sama): 50 #ECFDF5 (latar lembut dan badge), 100 #D1FAE5, 200 #A7F3D0, 300 #6EE7B7, 400 #34D399, 500 #10B981, 600 #059669 (primer), 700 #047857 (tombol), 800 #065F46 (hover), 900 #064E3B (teks gelap aksen).
  - Netral: slate dengan sedikit tint, latar halaman #F8FAFC, kartu #FFFFFF, batas #E2E8F0, teks utama #0F172A, teks sekunder #475569.
  - Warna status fungsional: sukses #047857 (sama dengan tombol utama), peringatan #B45309 (Menunggu Pembayaran dan stok menipis), error #B91C1C, netral #475569 (Dibatalkan), biru tidak dipakai sebagai warna status.
  - Token CSS (Tailwind v4 di `globals.css`):
    ```css
    @theme {
      --color-brand-50: #ECFDF5;
      --color-brand-100: #D1FAE5;
      --color-brand-200: #A7F3D0;
      --color-brand-300: #6EE7B7;
      --color-brand-400: #34D399;
      --color-brand-500: #10B981;
      --color-brand-600: #059669;
      --color-brand-700: #047857;
      --color-brand-800: #065F46;
      --color-brand-900: #064E3B;
    }
    ```
- **Tipografi**:
  - Satu keluarga font: Inter untuk heading dan body (dimuat lewat `next/font/google`).
  - H1 desktop 36px (mobile 28px), H2 24px, H3 20px, body 16px, teks kecil 14px. Line-height body 1.6, lebar baris maksimal sekitar 70 karakter.
- **Aturan Komponen**:
  - Komponen dari shadcn/ui dengan radius bertingkat: tombol dan input 8px, kartu 12px, modal 16px.
  - Bayangan hanya `shadow-sm` untuk kartu. Tombol tanpa bayangan.
  - Hover hanya pada tombol, tautan, dan baris tabel yang bisa diklik.
  - Setiap komponen interaktif punya state hover, focus terlihat (ring brand-600), active, disabled, loading, empty, dan error.
  - Tabel admin di layar kecil berubah menjadi daftar kartu agar tetap terbaca.
- **Nuansa & Vibe**: Toko online lokal yang bersih dan tertata, dengan warna hijau zamrud yang tenang, ruang kosong yang lega, dan tombol yang jelas terlihat.
- **Gambar & Aset**:
  - Gambar produk diunggah admin lewat dashboard dan disimpan di Bunny CDN, lalu ditampilkan dari URL CDN.
  - Produk tanpa gambar memakai placeholder abu-abu netral bertuliskan "Belum ada gambar".
  - Gambar produk wajib memiliki teks alternatif berisi nama produk. Tidak memakai foto stok atau ilustrasi 3D.
  - Ikon memakai Lucide dari shadcn/ui. Tidak ada emoji.
- **Larangan UI**:
  - Jangan memakai gradien ungu-biru, gradien teks, atau glow neon sebagai gaya default. Latar tombol dan judul memakai isi solid.
  - Jangan menambah warna aksen kedua di tiap bagian. Warna lain hanya untuk status.
  - Jangan membuat judul dan body dengan ukuran yang nyaris sama.
  - Jangan menyusun daftar produk sebagai tiga kartu identik dengan ikon kotak di setiap kartu. Gunakan grid produk dengan foto produk nyata dan harga yang jelas.
  - Jangan memakai emoji sebagai ikon, penanda status, atau dekorasi.
  - Jangan membuat dashboard admin palsu dengan div kosong sebagai ilustrasi. Gunakan data dari database.
  - Jangan memaksakan animasi. Animasi pada indikator loading harus memiliki fallback `prefers-reduced-motion`.

---

## 5. Pembagian Hak Akses Pengguna
| Menu / Halaman | Publik (Tanpa Login) | Admin (Login) |
| :--- | :---: | :---: |
| Katalog Produk dan Detail Produk | Ya | Ya |
| Keranjang dan Checkout | Ya | Ya |
| Instruksi Pembayaran | Ya | Ya |
| Cek Riwayat Pesanan | Ya | Ya |
| Login Admin | Ya | Ya |
| Dashboard Admin | Tidak | Ya |
| Kelola Produk dan Stok | Tidak | Ya |
| Kelola Pesanan | Tidak | Ya |
| Kelola Kode Diskon | Tidak | Ya |

Catatan: aplikasi ini memiliki dua tipe akses. Pengunjung tanpa login dapat mengakses seluruh halaman toko. Hanya admin yang dapat mengakses area `/admin`. Akun admin dibuat lewat skrip seed, bukan dari halaman publik.

---

## 6. Alur Kerja dan Fitur Utama

### A. Katalog Produk dan Detail Produk
1. **Cara Kerja**: Pengunjung membuka katalog, memilih produk, lalu di halaman detail memilih varian (ukuran, size, atau berat) dan jumlah yang akan dibeli.
2. **Aturan Sistem**:
   - Produk yang tampil hanya yang berstatus aktif.
   - Produk yang total stok semua varian-nya 0 tetap tampil, tetapi tombol "Tambah ke Keranjang" nonaktif dan bertuliskan "Stok Habis".
   - Pengunjung wajib memilih satu varian sebelum menambah ke keranjang. Varian yang stoknya 0 tampil tidak bisa dipilih.
   - Jumlah pembelian dibatasi antara 1 dan stok tersisa pada varian yang dipilih.
3. **Kriteria Penerimaan**:
   - Saat produk berstatus nonaktif, maka produk tidak tampil di katalog dan halaman detailnya menampilkan "Produk tidak ditemukan".
   - Saat stok semua varian 0, maka tombol "Tambah ke Keranjang" tidak bisa diklik dan menampilkan "Stok Habis".
   - Saat pengunjung memasukkan jumlah lebih besar dari stok varian yang dipilih, maka jumlah otomatis dikembalikan ke nilai stok dan muncul pesan "Stok tersisa hanya {jumlah}".

### B. Keranjang Belanja
1. **Cara Kerja**: Pengunjung menambah varian produk ke keranjang, mengubah jumlah, atau menghapus item. Keranjang tersimpan di browser sehingga tetap ada saat halaman dimuat ulang. Setelah itu pengunjung menekan "Lanjut ke Checkout".
2. **Aturan Sistem**:
   - Keranjang disimpan di LocalStorage dengan kunci `e-storez71-cart` berisi `slug` produk, `variant_id`, dan jumlah. Harga dan label varian tidak disimpan di keranjang.
   - Harga, label varian, berat, dan stok yang tampil di keranjang diambil ulang dari server setiap halaman keranjang dibuka.
   - Satu varian hanya muncul sekali di keranjang. Menambah varian yang sama menambah jumlahnya.
   - Keranjang kosong menampilkan tombol "Kembali ke Katalog".
3. **Kriteria Penerimaan**:
   - Saat pengunjung menutup dan membuka kembali browser, maka isi keranjang tetap sama.
   - Saat harga produk berubah di server, maka keranjang menampilkan harga terbaru sebelum checkout.
   - Saat varian di keranjang sudah dihapus admin atau produknya nonaktif, maka item itu hilang dari keranjang dan muncul pesan "Beberapa produk tidak lagi tersedia dan dihapus dari keranjang".

### C. Kategori Produk
1. **Cara Kerja**: Admin memberi satu kategori pada setiap produk di formulir produk. Admin memilih kategori yang sudah ada atau mengetik nama kategori baru, lalu menyimpan produk.
2. **Aturan Sistem**:
   - Setiap produk wajib memiliki tepat satu kategori.
   - Nama kategori wajib diisi, 2 sampai 50 karakter, dan unik tanpa membedakan huruf besar dan kecil.
   - Kategori yang tidak lagi dipakai produk tetap tersimpan dan tetap bisa dipilih untuk produk lain.
3. **Kriteria Penerimaan**:
   - Saat admin menyimpan produk tanpa memilih kategori, maka formulir menampilkan "Kategori wajib dipilih".
   - Saat admin mengetik nama kategori yang sudah ada dengan huruf berbeda, maka sistem memakai kategori yang sudah ada dan tidak membuat kategori baru.
   - Saat admin menyimpan produk dengan kategori baru, maka kategori tersimpan dan produk tampil dengan kategori itu di daftar produk admin.

### D. Varian Produk (Ukuran, Size, dan Berat)
1. **Cara Kerja**: Admin mengisi satu atau lebih varian di formulir produk. Setiap varian memiliki ukuran, size, berat, dan stok sendiri. Pembeli memilih varian saat membeli.
2. **Aturan Sistem**:
   - Setiap produk wajib memiliki minimal 1 varian. Harga produk berlaku sama untuk semua varian.
   - Setiap varian wajib mengisi berat dalam gram (bilangan bulat minimal 1) dan stok (bilangan bulat minimal 0). Ukuran dan size boleh diisi salah satu atau keduanya, tetapi minimal salah satu wajib diisi.
   - Kombinasi ukuran dan size tidak boleh sama dalam satu produk. Jika sama, varian kedua ditolak dengan pesan "Varian ini sudah ada".
   - Label varian di katalog dan keranjang dibentuk dari ukuran dan size yang diisi, contoh "M / Reguler". Berat ikut dihitung untuk ongkos kirim.
3. **Kriteria Penerimaan**:
   - Saat admin menyimpan produk dengan varian berat 0, maka formulir menampilkan "Berat minimal 1 gram" dan data tidak tersimpan.
   - Saat admin mengisi dua varian dengan ukuran dan size yang sama, maka formulir menampilkan "Varian ini sudah ada" dan data tidak tersimpan.
   - Saat pembeli memilih varian M dengan berat 300 gram, maka total berat keranjang dan perhitungan ongkir memakai 300 gram per item.

### E. Manajemen Stok Produk
1. **Cara Kerja**: Admin mengisi stok awal setiap varian di formulir produk dan dapat mengubahnya kapan saja. Stok varian berkurang otomatis saat pesanan berubah menjadi Dibayar.
2. **Aturan Sistem**:
   - Stok berupa bilangan bulat 0 atau lebih. Nilai negatif ditolak.
   - Stok dikurangi per varian hanya saat status pesanan berubah menjadi Dibayar, di dalam satu transaksi database bersama perubahan status.
   - Stok tidak dikurangi saat pesanan dibuat atau masih Menunggu Pembayaran.
   - Jika stok varian kurang saat pesanan dibayar, stok dibuat 0 dan kekurangannya dicatat di log server. Pesanan tetap berstatus Dibayar.
3. **Kriteria Penerimaan**:
   - Saat pesanan berubah menjadi Dibayar untuk varian M dengan stok 10 dan jumlah beli 3, maka stok varian M menjadi 7 dan stok varian lain tidak berubah.
   - Saat stok varian 2 dan pelanggan membuat pesanan 3 buah, maka checkout ditolak dengan pesan "Stok {nama produk} hanya tersisa 2".
   - Saat admin mengisi stok dengan angka negatif, maka formulir menampilkan "Stok minimal 0" dan data tidak tersimpan.

### F. Pencarian Produk di Dashboard Admin
1. **Cara Kerja**: Admin membuka `/admin/produk`, mengetik kata kunci di kolom pencarian, dan daftar produk menampilkan produk yang namanya atau kategorinya cocok dengan kata kunci.
2. **Aturan Sistem**:
   - Pencocokan tidak membedakan huruf besar dan kecil, dan mencari di nama produk serta nama kategori.
   - Pencarian dijalankan di server dan hanya berlaku untuk daftar produk di dashboard admin. Katalog publik tidak memakai pencarian ini.
   - Jika kolom pencarian dikosongkan, daftar kembali menampilkan semua produk.
3. **Kriteria Penerimaan**:
   - Saat admin mengetik "tumbler", maka hanya produk yang namanya memuat "tumbler" yang tampil, tanpa membedakan huruf besar dan kecil.
   - Saat admin mengetik nama kategori "Aksesoris", maka produk dengan kategori Aksesoris tampil di daftar.
   - Saat tidak ada produk yang cocok, maka tabel menampilkan "Produk tidak ditemukan".

### G. Pembayaran QRIS dan Virtual Account (Payment Gateway)
1. **Cara Kerja**: Pelanggan memilih QRIS atau Virtual Account di checkout, lalu sistem membuat pesanan dan meminta instruksi pembayaran dari gateway. Pelanggan membayar, lalu gateway mengirim notifikasi ke sistem dan status pesanan berubah menjadi Dibayar.
2. **Aturan Sistem**:
   - Sistem membuat pesanan dengan status Menunggu Pembayaran sebelum memanggil gateway.
   - Untuk Virtual Account, pelanggan memilih salah satu bank (BCA, BNI, BRI, atau Mandiri). Untuk QRIS, pelanggan tidak memilih bank.
   - Webhook dari gateway wajib diverifikasi tanda tangannya dengan kunci dari variabel lingkungan sebelum diproses.
   - Webhook dicocokkan dengan nominal total pesanan di database. Jika nominal tidak sama, webhook ditolak dan dicatat di log.
   - Setiap notifikasi disimpan di tabel `payment_events` dengan `gateway_event_id` unik. Notifikasi yang sudah pernah diproses hanya dibalas sukses tanpa mengulang perubahan stok dan email.
   - Jika gateway gagal dipanggil saat checkout, pesanan tetap berstatus Menunggu Pembayaran dan pelanggan melihat pesan "Pembayaran belum bisa dibuat, coba lagi beberapa saat".
3. **Kriteria Penerimaan**:
   - Saat pelanggan memilih VA BCA dan menekan "Buat Pesanan", maka halaman `/pembayaran/[kode]` menampilkan nomor Virtual Account BCA dan total bayar.
   - Saat webhook pembayaran valid dengan nominal sesuai dikirim dua kali, maka status pesanan berubah sekali menjadi Dibayar dan email hanya terkirim sekali.
   - Saat webhook memiliki tanda tangan tidak valid, maka sistem menolak dengan kode 401 dan status pesanan tidak berubah.

### H. Kalkulasi Ongkir Otomatis (RajaOngkir)
1. **Cara Kerja**: Pelanggan mengisi kota tujuan, memilih kurir, dan sistem menghitung ongkos kirim berdasarkan total berat seluruh varian di keranjang. Ongkos kirim tampil di ringkasan checkout.
2. **Aturan Sistem**:
   - Kota tujuan dipilih dari hasil pencarian kota RajaOngkir, lalu sistem menyimpan ID kota tujuan.
   - Total berat adalah jumlah berat tiap varian dikali jumlah beli, dalam gram.
   - Kurir yang tersedia mengikuti variabel `RAJAONGKIR_COURIERS` (jne, jnt, sicepat).
   - Perhitungan ongkir dilakukan di server. Browser hanya menampilkan hasilnya.
   - Ongkos kirim yang dipakai untuk total pesanan adalah harga layanan yang dipilih saat itu.
   - Jika RajaOngkir tidak merespons, checkout menampilkan "Ongkos kirim belum tersedia. Coba lagi beberapa saat." dan tombol "Buat Pesanan" nonaktif.
3. **Kriteria Penerimaan**:
   - Saat pelanggan memilih kota tujuan dan kurir JNE, maka daftar layanan JNE dan harganya muncul di checkout.
   - Saat pelanggan mengubah jumlah item di keranjang, maka ongkos kirim dihitung ulang setelah pemilihan kurir diperbarui.
   - Saat RajaOngkir gagal merespons, maka tombol "Buat Pesanan" nonaktif dan pesan error tampil.

### I. Dashboard Admin
1. **Cara Kerja**: Admin login, melihat ringkasan jumlah pesanan per status di halaman utama, lalu membuka menu produk, pesanan, atau diskon untuk mengelola data.
2. **Aturan Sistem**:
   - Area `/admin/*` hanya dapat diakses setelah login. Akses ke halaman ini tanpa login dialihkan ke `/admin/login`.
   - Pemeriksaan peran dilakukan di server. Peran admin tidak dapat diubah dari browser.
   - Perubahan status pesanan yang diizinkan: Menunggu Pembayaran menjadi Dibatalkan, Dibayar menjadi Dikirim, dan Dikirim menjadi Selesai. Perubahan lain ditolak.
   - Status Dibayar hanya dihasilkan oleh webhook pembayaran dan tidak bisa dipilih manual oleh admin.
   - Pesanan yang sudah Dibayar tidak dapat dibatalkan dari dashboard.
3. **Kriteria Penerimaan**:
   - Saat pengunjung membuka `/admin` tanpa login, maka browser dialihkan ke `/admin/login`.
   - Saat admin mengubah pesanan Dikirim menjadi Selesai, maka status tersimpan dan tampil di daftar pesanan.
   - Saat admin mencoba membatalkan pesanan yang berstatus Dibayar, maka tombol itu tidak tersedia pada detail pesanan.

### J. Riwayat Pesanan untuk Pelanggan
1. **Cara Kerja**: Pelanggan membuka halaman `/pesanan`, memasukkan nomor pesanan dan email, lalu melihat status dan rincian pesanan.
2. **Aturan Sistem**:
   - Pencarian memerlukan kecocokan nomor pesanan dan email sekaligus. Jika salah satu tidak cocok, sistem menampilkan pesan umum "Pesanan tidak ditemukan" tanpa membocorkan data lain.
   - Hasil menampilkan kode pesanan, status, daftar barang beserta varian, ongkos kirim, diskon, total, dan metode pembayaran.
   - Pencarian dibatasi 10 kali per menit per alamat IP untuk mencegah tebakan nomor pesanan.
3. **Kriteria Penerimaan**:
   - Saat nomor pesanan dan email cocok, maka halaman menampilkan status dan rincian pesanan.
   - Saat email tidak cocok dengan nomor pesanan, maka halaman menampilkan "Pesanan tidak ditemukan".
   - Saat pencarian dilakukan lebih dari 10 kali dalam satu menit, maka sistem menampilkan "Terlalu banyak percobaan, coba lagi sebentar".

### K. Notifikasi Email Saat Pesanan Dibayar
1. **Cara Kerja**: Setelah webhook pembayaran valid dan status pesanan berubah menjadi Dibayar, sistem mengirim email konfirmasi ke alamat email pembeli.
2. **Aturan Sistem**:
   - Email dikirim lewat Resend memakai `RESEND_API_KEY` dan alamat pengirim `EMAIL_FROM`.
   - Isi email: kode pesanan, daftar barang beserta varian dan jumlah, ongkos kirim, total bayar, dan alamat pengiriman.
   - Kolom `email_sent_at` diisi setelah email berhasil dikirim. Email tidak dikirim ulang jika kolom ini sudah terisi.
   - Jika pengiriman gagal, error dicatat di log server dan `email_sent_at` tetap kosong. Tidak ada tombol kirim ulang di dashboard.
3. **Kriteria Penerimaan**:
   - Saat status pesanan berubah menjadi Dibayar, maka email konfirmasi terkirim ke alamat pembeli dengan kode pesanan di subjek.
   - Saat webhook yang sama diterima dua kali, maka hanya satu email terkirim.
   - Saat layanan email gagal, maka status pesanan tetap Dibayar dan error tercatat di log server.

### L. Kode Diskon
1. **Cara Kerja**: Admin membuat kode diskon dengan jenis persen atau nominal, nilai, dan tanggal kedaluwarsa. Pelanggan memasukkan kode di checkout, lalu total dihitung ulang.
2. **Aturan Sistem**:
   - Kode disimpan dalam huruf kapital, unik, terdiri dari huruf dan angka (3 sampai 20 karakter).
   - Jenis persen: nilai 1 sampai 100. Jenis nominal: nilai minimal 1 (rupiah).
   - Potongan dibulatkan ke bawah dan tidak boleh melebihi subtotal barang.
   - Kode dianggap valid jika aktif dan tanggal sekarang belum melewati `expires_at`.
   - Setiap pesanan hanya memakai satu kode diskon. Nilai diskon disalin ke pesanan saat dibuat, sehingga perubahan kode setelahnya tidak mengubah pesanan yang sudah ada.
3. **Kriteria Penerimaan**:
   - Saat pelanggan memasukkan kode persen 10 pada subtotal Rp100.000, maka potongan Rp10.000 tampil di ringkasan.
   - Saat kode sudah kedaluwarsa, maka checkout menampilkan "Kode diskon sudah tidak berlaku".
   - Saat admin membuat kode yang sudah ada, maka formulir menampilkan "Kode diskon sudah digunakan".

---

## 7. Alur Navigasi & Arsitektur Layout

### Arsitektur Layout (Persisten)
- **Layout Publik**: Header berisi logo E-Storez71, tautan Katalog, Cek Pesanan, dan ikon keranjang dengan jumlah item. Footer berisi nama toko dan teks hak cipta. Dipakai oleh seluruh halaman di Bagian A Bab 3.
- **Layout Admin**: Sidebar berisi menu Dashboard, Produk, Pesanan, Diskon, dan tombol Keluar. Di layar kecil sidebar menjadi menu hamburger. Dipakai oleh seluruh halaman di Bagian B Bab 3 kecuali Login Admin, yang memakai Layout Publik minimal tanpa menu.

### Bagan Alur (Flowchart)
```mermaid
flowchart TD
    A[Pengunjung] --> B[Katalog Produk]
    B --> C[Detail Produk]
    C --> D[Keranjang]
    D --> E[Checkout: data, kurir, diskon]
    E --> F{Pilih metode bayar}
    F --> G[Buat pesanan: Menunggu Pembayaran]
    G --> H[Instruksi QRIS atau VA]
    H --> I[Webhook gateway terverifikasi]
    I --> J[Status Dibayar, stok berkurang]
    J --> K[Email konfirmasi terkirim]
    J --> L[Admin: Dikirim lalu Selesai]
    A --> M[Cek Riwayat Pesanan]
    A --> N[Login Admin]
    N --> O[Dashboard Admin]
```

---

## 8. Kebutuhan Non-Fungsional (SEO, Keamanan, & Performa)
- **SEO**:
  - Katalog `/`: title "Katalog Produk | E-Storez71", meta description "Belanja produk pilihan dengan pembayaran QRIS atau Virtual Account dan ongkir otomatis di E-Storez71."
  - Detail `/produk/[slug]`: title berisi nama produk, contoh "Tumbler Stainless 500ml | E-Storez71", meta description dibuat dari ringkasan deskripsi produk.
  - Halaman checkout, keranjang, pembayaran, dan cek pesanan diberi `noindex` karena bersifat transaksi pribadi.
  - Area admin diberi `noindex` dan tidak masuk sitemap.
  - Open Graph untuk halaman katalog dan detail produk memakai gambar produk dari CDN.
- **Keamanan**:
  - Validasi input dilakukan di server menggunakan schema Zod untuk setiap server action dan route handler.
  - Harga, stok, ongkir, dan diskon selalu dihitung ulang di server saat membuat pesanan. Nilai dari browser tidak dipercaya.
  - Sesi admin memakai Better Auth dengan cookie httpOnly dan secure.
  - Pemeriksaan peran admin dilakukan di server pada layout `/admin` dan setiap server action admin.
  - Webhook gateway diverifikasi tanda tangannya sebelum diproses.
  - Data pembeli (nama, email, nomor WhatsApp, alamat) hanya tampil kepada admin dan pembeli yang mencocokkan nomor pesanan dan email.
  - Unggahan gambar produk dibatasi tipe JPG, PNG, dan WEBP dengan ukuran maksimal 2 MB, serta diperiksa di server.
- **Larangan Keamanan Palsu**:
  - Jangan memeriksa stok, harga, ongkir, atau diskon hanya di browser. Pemeriksaan wajib dilakukan di server dan database. Validasi di browser hanya untuk kenyamanan.
  - Jangan menaruh `DATABASE_URL`, `BETTER_AUTH_SECRET`, `PAYMENT_GATEWAY_SERVER_KEY`, `RAJAONGKIR_API_KEY`, atau `RESEND_API_KEY` di kode frontend atau repo. Simpan di variabel lingkungan server, `.env` masuk `.gitignore`, dan `.env.example` tanpa nilai.
  - Jangan membiarkan pembeli memilih atau mengubah status pesanan sendiri. Status Dibayar hanya dari webhook yang sudah diverifikasi.
  - Jangan menerima webhook pembayaran tanpa verifikasi tanda tangan, pencocokan nominal, dan pemeriksaan `gateway_event_id` yang sudah diproses.
  - Jangan membuka endpoint pencarian riwayat pesanan tanpa batas percobaan. Terapkan rate limit.
  - Jangan menyimpan password admin dalam teks biasa atau hash cepat. Gunakan hash bawaan Better Auth (scrypt atau bcrypt).
  - Jangan menyimpan gambar produk di penyimpanan publik tanpa batas. Gunakan Bunny Storage zone dengan akses dari admin lewat API key di server.
  - Jangan menulis klaim mutlak seperti "anti-curang", "tidak bisa dibobol", atau "100% aman". Tuliskan perlindungan yang ada dan batasnya.
- **Aksesibilitas**:
  - Kontras teks minimal WCAG AA 4.5:1. Tombol memakai #047857 agar teks putih lolos.
  - Setiap input memiliki label yang terhubung. Pesan error terhubung dengan `aria-describedby`.
  - Navigasi keyboard berfungsi penuh dengan fokus terlihat (ring brand-600).
  - Setiap gambar konten memiliki teks alternatif berisi nama produk.
- **Performa**:
  - Gambar produk dioptimasi lewat `next/image` dan CDN Bunny dengan ukuran sesuai layar.
  - Komponen berat seperti tampilan QR QRIS dimuat dengan lazy loading.
  - Data katalog publik dicache dengan revalidasi saat admin mengubah produk.
  - Halaman admin tidak dicache.
- **Risiko & Perlindungan Data**:
  - Aplikasi menyimpan data pribadi pembeli (nama, email, nomor WhatsApp, alamat). Perlindungan minimum: data hanya diakses admin melalui sesi login, hasil cek pesanan hanya muncul jika nomor pesanan dan email cocok, dan pembatasan percobaan pencarian.
  - Risiko: karena checkout tanpa akun, pemilik email lain bisa menebak nomor pesanan. Perlindungan: nomor pesanan memiliki bagian acak 4 karakter, dan pencarian wajib mencocokkan email. Perlindungan ini tidak menjamin keamanan mutlak.
  - Risiko: webhook palsu dari pihak luar. Perlindungan: verifikasi tanda tangan dan pencocokan nominal.
  - Risiko: cadangan data. Database harus memiliki cadangan otomatis dari penyedia hosting. Pemilik toko perlu memastikan fitur cadangan tersedia di paket yang dipilih.

---

## 9. Panduan Bahasa, Copywriting, & Data Dummy
- **Gaya Bahasa**: Profesional, ramah, dan membumi, menggunakan kata "Anda" untuk pembeli dan "Kami" untuk toko. Kalimat pendek dan langsung.
- **Larangan Copywriting**:
  - Jangan memakai kata pengisi seperti "Revolusioner", "Seamless", "Unlock", "Elevate", "Tingkatkan pengalaman belanjamu", atau "Solusi terbaik".
  - Jangan memakai tanda hubung panjang (em-dash atau en-dash) di judul, tombol, label, atau body. Gunakan tanda hubung biasa, koma, titik dua, atau kalimat baru.
  - Jangan memakai nama generik seperti "John Doe" atau "User 1". Gunakan nama Indonesia yang realistis.
  - Jangan menulis angka palsu seperti "10rb+ pelanggan puas" atau "99% pesanan tepat waktu". Angka di halaman publik hanya dari data asli.
  - Jangan menulis testimoni karangan atau bagian "Dipercaya oleh" tanpa bukti nyata.
  - Jangan menulis tombol generik seperti "Klik di sini" atau "Submit". Gunakan kata kerja konkret seperti "Buat Pesanan" atau "Simpan Produk".
- **Contoh Teks Kunci**:
  - Judul katalog: "Belanja produk pilihan, bayar lewat QRIS atau Virtual Account"
  - Tombol detail produk: "Tambah ke Keranjang"
  - Stok habis: "Stok Habis"
  - Keranjang kosong: "Keranjang Anda masih kosong. Pilih produk dari katalog."
  - Tombol checkout: "Buat Pesanan"
  - Judul instruksi bayar: "Selesaikan pembayaran sebelum total bayar berakhir" (diganti dengan "Selesaikan pembayaran Anda" tanpa batas waktu, sesuai asumsi bab 2)
  - Pesan sukses pembayaran di halaman pembayaran: "Pembayaran diterima. Pesanan Anda sedang kami siapkan."
  - Pesan error ongkir: "Ongkos kirim belum tersedia. Coba lagi beberapa saat."
  - Pesan error stok: "Stok {nama produk} hanya tersisa {jumlah}."
  - Pesan error cek pesanan: "Pesanan tidak ditemukan. Periksa kembali nomor pesanan dan email Anda."
  - Pesan sukses admin: "Produk berhasil disimpan."
- **Instruksi Data Dummy**: JANGAN PERNAH MENGGUNAKAN "Lorem Ipsum". Gunakan data dummy berbahasa Indonesia yang relevan dengan toko.
  - Produk contoh: "Tumbler Stainless 500ml" (harga Rp85.000, berat 350 gram, stok 24), "Totebag Kanvas Polos" (harga Rp45.000, berat 150 gram, stok 60), "Kemeja Flanel Kotak" (harga Rp139.000, berat 400 gram, stok 0).
  - Pembeli contoh: "Dewi Lestari", dewi.lestari@contoh.id, 0812XXXXXXXX, alamat "Jl. Melati No. 12, Bandung".
  - Kode diskon contoh: "HEMAT10" (persen 10, berlaku sampai 31 Desember tahun berjalan), "POTONG20K" (nominal Rp20.000).
  - Nomor VA contoh: 9880XXXXXXXXXXXX (format jelas palsu).
  - Admin contoh: admin@contoh.id (password diatur lewat variabel seed, tidak ditulis di dokumen).

---

## 10. Fondasi Teknis (Untuk Tim Pengembang / Programmer & AI)
- **Bahasa & Framework**: Next.js App Router (versi stabil terbaru) dengan TypeScript, sesuai Standard Eduwebmu Stack. Gunakan Server Components dan Server Actions untuk operasi data. Route handler hanya untuk webhook pembayaran dan endpoint pencarian ongkir jika dibutuhkan.
- **Tampilan Antarmuka (UI)**: Tailwind CSS (v4) dengan token warna dari Bab 4, shadcn/ui untuk komponen (Button, Input, Table, Dialog, Form, Select, Badge, Toast/Sonner), dan Lucide React untuk ikon.
- **Autentikasi**: Better Auth dengan email dan password untuk admin. Pendaftaran publik dinonaktifkan (`emailAndPassword.disableSignUp: true`). Admin dibuat lewat skrip seed. Peran disimpan di kolom `role` pada tabel user dengan nilai `admin`. Pelanggan tidak memiliki akun.
- **Database**: PostgreSQL dengan Drizzle ORM. Skema di `src/db/schema.ts`. Koneksi di `src/db/index.ts`. Migrasi lewat `drizzle-kit`.
- **Penyimpanan Gambar**: Bunny CDN (Bunny Storage zone dan pull zone CDN). Bunny Stream tidak dipakai karena cakupan tidak memuat video.
- **Layanan Pihak Ketiga**:
  - Payment gateway QRIS dan VA: penyedia belum ditentukan (lihat Bab 2 Pertanyaan Terbuka). Integrasi dibuat lewat satu modul adapter di `src/lib/payment/` agar penyedia dapat diganti tanpa mengubah logika pesanan.
  - RajaOngkir: API v2 untuk pencarian kota dan perhitungan biaya.
  - Resend: pengiriman email transaksi.
- **Larangan Kode**:
  - Jangan membuat abstraksi, lapisan, atau file pembantu untuk satu pemakaian. Tulis kode langsung di tempat dipakai.
  - Jangan menambah library bila fitur bisa dibuat dengan bawaan Next.js dan shadcn/ui.
  - Jangan meninggalkan TODO, kode mati, data mock di jalur produksi, console.log debug, atau fungsi palsu yang selalu berhasil.
  - Jangan menelan error (try/catch kosong). Tampilkan pesan error jelas ke pengguna dan catat detail di log server.
  - Jangan memakai tipe `any` atau mematikan aturan lint dan typecheck. Tulis tipe eksplisit untuk data pesanan, produk, dan diskon.
  - Jangan menulis komentar yang mengulang isi kode. Komentar hanya untuk alasan bisnis.
  - Jangan menyalin blok kode yang sama ke banyak tempat. Gunakan satu fungsi bersama bila logikanya sama, misalnya perhitungan total.
- **Keputusan Teknis**:
  - Email dikirim lewat Resend karena memiliki paket gratis untuk volume transaksi kecil dan integrasinya sederhana.
  - Gambar produk di Bunny Storage karena sudah menjadi bagian stack dan memiliki biaya rendah untuk penyimpanan gambar.
  - Pesanan dan total dihitung di server dalam bilangan bulat rupiah (tanpa desimal) untuk menghindari selisih pembulatan.
  - Batas percobaan pencarian pesanan (10 per menit per IP) disimpan di memori server untuk paket sederhana. Jika aplikasi berjalan di banyak instance, batas ini perlu pindah ke database.
  - Hosting belum ditentukan oleh user. Dokumen ini mengasumsikan deploy ke Vercel dengan database PostgreSQL dari penyedia terkelola yang menyediakan paket gratis atau berbayar kecil. Biaya final mengikuti pilihan pemilik toko.
  - Status pesanan disimpan sebagai enum PostgreSQL agar nilai yang tidak valid tertolak di database.
  - Kolom uang disimpan sebagai `integer` karena rupiah tidak memiliki pecahan dalam perhitungan toko ini.

### Struktur Skema Database Nyata
```typescript
// src/db/schema.ts
import {
  pgTable, pgEnum, text, integer, boolean, timestamp, uuid, jsonb, index, uniqueIndex
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

// Enum
export const roleEnum = pgEnum("role", ["admin"]);
export const orderStatusEnum = pgEnum("order_status", [
  "menunggu_pembayaran", "dibayar", "dikirim", "selesai", "dibatalkan",
]);
export const paymentMethodEnum = pgEnum("payment_method", ["qris", "va"]);
export const discountTypeEnum = pgEnum("discount_type", ["persen", "nominal"]);

// Better Auth: tabel user, session, account, verification (dibuat oleh skema Better Auth).
// Pada tabel user, kolom role dipakai untuk peran admin. Pendaftaran publik dinonaktifkan.
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: roleEnum("role").notNull().default("admin"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  price: integer("price").notNull(),                    // rupiah, bilangan bulat >= 1
  weightGram: integer("weight_gram").notNull(),        // gram, >= 1
  stock: integer("stock").notNull().default(0),        // >= 0
  imageUrl: text("image_url"),                         // URL CDN Bunny, null bila belum ada
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("products_is_active_idx").on(t.isActive),
  // CHECK: price >= 1, weight_gram >= 1, stock >= 0 (ditambahkan lewat migrasi SQL)
]);

export const discountCodes = pgTable("discount_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),              // huruf kapital, 3 sampai 20 karakter
  type: discountTypeEnum("type").notNull(),
  value: integer("value").notNull(),                   // persen 1 sampai 100, atau rupiah >= 1
  expiresAt: timestamp("expires_at").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),              // format ES71-YYMMDD-XXXX
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone").notNull(),
  shippingAddress: text("shipping_address").notNull(),
  destinationCityId: text("destination_city_id").notNull(),
  destinationCityName: text("destination_city_name").notNull(),
  courier: text("courier").notNull(),                 // jne, jnt, sicepat
  courierService: text("courier_service").notNull(),
  totalWeightGram: integer("total_weight_gram").notNull(),
  subtotal: integer("subtotal").notNull(),
  discountCode: text("discount_code"),
  discountAmount: integer("discount_amount").notNull().default(0),
  shippingCost: integer("shipping_cost").notNull(),
  total: integer("total").notNull(),                  // subtotal - discount + ongkir
  status: orderStatusEnum("status").notNull().default("menunggu_pembayaran"),
  paymentMethod: paymentMethodEnum("payment_method").notNull(),
  paymentBank: text("payment_bank"),                  // bca, bni, bri, mandiri, null untuk QRIS
  paymentGatewayRef: text("payment_gateway_ref"),     // id transaksi dari gateway
  paymentInstruction: text("payment_instruction"),    // kode QR atau nomor VA dari gateway
  paidAt: timestamp("paid_at"),
  emailSentAt: timestamp("email_sent_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("orders_status_idx").on(t.status),
  index("orders_email_idx").on(t.customerEmail),
]);

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  productName: text("product_name").notNull(),        // salinan nama saat pesanan dibuat
  unitPrice: integer("unit_price").notNull(),         // salinan harga saat pesanan dibuat
  weightGram: integer("weight_gram").notNull(),
  quantity: integer("quantity").notNull(),            // >= 1
});

export const paymentEvents = pgTable("payment_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
  gatewayEventId: text("gateway_event_id").notNull().unique(),
  payload: jsonb("payload").notNull(),
  receivedAt: timestamp("received_at").notNull().defaultNow(),
});

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
}));

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
}));
```

### Variabel Lingkungan (`.env.example`)
```env
# Aplikasi
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Database
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/e_storez71

# Better Auth (login admin)
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000

# Payment gateway QRIS dan VA (penyedia belum ditentukan)
PAYMENT_GATEWAY_BASE_URL=
PAYMENT_GATEWAY_SERVER_KEY=
PAYMENT_GATEWAY_WEBHOOK_SECRET=

# RajaOngkir
RAJAONGKIR_BASE_URL=https://rajaongkir.komerce.id/api/v1
RAJAONGKIR_API_KEY=
RAJAONGKIR_COURIERS=jne,jnt,sicepat
TOKO_ORIGIN_CITY_ID=

# Email transaksi (Resend)
RESEND_API_KEY=
EMAIL_FROM=

# Bunny CDN (gambar produk)
BUNNY_STORAGE_ZONE=
BUNNY_STORAGE_ACCESS_KEY=
BUNNY_STORAGE_REGION=
BUNNY_CDN_URL=

# Seed admin pertama (hanya dipakai skrip seed)
SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=
```

### Panduan README
- Isi README: satu kalimat tentang E-Storez71 sebagai toko online dengan pembayaran QRIS dan VA serta ongkir RajaOngkir, daftar fitur utama (sama dengan Bab 2 Yang Dikerjakan), cara menjalankan lokal dalam 4 sampai 5 langkah (instal, salin `.env.example` ke `.env`, migrasi database, jalankan seed admin, jalankan `npm run dev`), daftar variabel lingkungan dari `.env.example` beserta fungsinya, dan cara deploy.
- Jangan memakai emoji di judul atau daftar, deretan badge, kalimat "Built with love", atau klaim "production-ready", "enterprise-grade", atau "blazing fast".
- Jangan mencantumkan fitur, perintah, atau screenshot yang tidak ada di proyek.
- Screenshot wajib berasal dari aplikasi yang sudah berjalan.

---

## 11. Tahapan Pengerjaan & Daftar Tugas

### Tahap 1: Fondasi Proyek, UI/UX, & Semua Halaman (Dummy Data)
*Tujuan: Membangun seluruh antarmuka visual secara lengkap dan responsif menggunakan data dummy sebelum menyentuh database. Seluruh halaman di Bab 3 dibuat penuh, tanpa halaman placeholder.*
- [ ] **Task 1.1 (Foundations & Design System)**: Setup proyek Next.js App Router dengan TypeScript, Tailwind CSS v4, dan shadcn/ui. Tulis token warna brand-50 sampai brand-900 (Hijau Zamrud #059669) di `globals.css`, font Inter di `layout.tsx`, dan komponen dasar shadcn (Button, Input, Label, Card, Table, Badge, Select, Dialog, Form, Sonner).
- [ ] **Task 1.2 (Layout & Navigasi)**: Buat Layout Publik di `src/app/(store)/layout.tsx` dengan header (logo, Katalog, Cek Pesanan, ikon keranjang beserta jumlah item dummy) dan footer. Buat Layout Admin di `src/app/admin/layout.tsx` dengan sidebar (Dashboard, Produk, Pesanan, Diskon, Keluar) dan versi hamburger untuk layar kecil.
- [ ] **Task 1.3 (Katalog Produk `/`)**: Buat halaman katalog dengan grid produk dummy (Tumbler Stainless 500ml, Totebag Kanvas Polos, Kemeja Flanel Kotak), badge "Stok Habis" untuk produk stok 0, dan placeholder gambar bertuliskan "Belum ada gambar" bila `imageUrl` kosong.
- [ ] **Task 1.4 (Detail Produk `/produk/[slug]`)**: Buat halaman detail dengan gambar, nama, harga, berat, deskripsi, input jumlah (1 sampai stok), tombol "Tambah ke Keranjang", dan kondisi nonaktif "Stok Habis". Sediakan data dummy untuk tiga slug contoh.
- [ ] **Task 1.5 (Keranjang `/keranjang`)**: Buat halaman keranjang dengan daftar item dummy, kontrol ubah jumlah, tombol hapus, subtotal, status keranjang kosong dengan tombol "Kembali ke Katalog", dan tombol "Lanjut ke Checkout".
- [ ] **Task 1.6 (Checkout `/checkout`)**: Buat formulir data pembeli (nama, email, nomor WhatsApp, alamat, pencarian kota tujuan, pilihan kurir, kolom kode diskon), pilihan metode QRIS atau VA beserta pilihan bank VA (BCA, BNI, BRI, Mandiri), ringkasan pesanan dengan ongkir dummy, dan tombol "Buat Pesanan" dengan state loading dan disabled.
- [ ] **Task 1.7 (Instruksi Pembayaran `/pembayaran/[kode]`)**: Buat halaman dengan placeholder kode QR untuk QRIS atau nomor VA dummy, total bayar, status "Menunggu Pembayaran", dan status "Dibayar" sebagai tampilan dummy.
- [ ] **Task 1.8 (Cek Riwayat Pesanan `/pesanan`)**: Buat formulir nomor pesanan dan email, serta tampilan hasil dummy berisi status, daftar barang, ongkir, diskon, total, dan metode pembayaran. Tampilkan pesan "Pesanan tidak ditemukan" untuk state error.
- [ ] **Task 1.9 (Login Admin `/admin/login`)**: Buat formulir email dan password dengan pesan error dan state loading. Belum menyambung ke auth.
- [ ] **Task 1.10 (Dashboard Admin `/admin`)**: Buat halaman ringkasan jumlah pesanan per status dengan data dummy dan tautan ke menu produk, pesanan, dan diskon.
- [ ] **Task 1.11 (Produk Admin `/admin/produk`, `/admin/produk/baru`, `/admin/produk/[id]`)**: Buat tabel daftar produk dengan data dummy, formulir tambah dan ubah produk (nama, slug, deskripsi, harga, berat, stok, unggah gambar dengan preview, status aktif), dan state error validasi.
- [ ] **Task 1.12 (Pesanan Admin `/admin/pesanan`, `/admin/pesanan/[id]`)**: Buat tabel pesanan dummy dengan kolom kode, nama pembeli, total, status, dan tanggal. Buat halaman detail pesanan dengan rincian barang, data pengiriman, pembayaran, dan tombol perubahan status (Dibatalkan, Dikirim, Selesai) sesuai aturan Bab 6.
- [ ] **Task 1.13 (Kode Diskon Admin `/admin/diskon`)**: Buat tabel kode diskon dummy, formulir tambah dan ubah (kode, jenis persen atau nominal, nilai, tanggal kedaluwarsa, status aktif), dan state error validasi.
- [ ] **Task 1.14 (Responsif & Aksesibilitas Tahap 1)**: Periksa seluruh halaman Bab 3 pada layar mobile dan desktop. Pastikan fokus keyboard terlihat, label input terhubung, dan kontras teks memenuhi AA.

### Tahap 2: Database, Autentikasi, & Logika Inti
*Tujuan: Menghidupkan fitur dengan database PostgreSQL dan Drizzle ORM, login admin dengan Better Auth, serta logika stok, keranjang, ongkir, diskon, dan pesanan. Pembayaran dan email dikerjakan di Tahap 3.*
- [ ] **Task 2.1 (Skema & Migrasi Database)**: Tulis `src/db/schema.ts` sesuai Bab 10 (tabel `user`, `session`, `account`, `verification` dari Better Auth, serta `products`, `discount_codes`, `orders`, `order_items`, `payment_events`). Tambahkan CHECK constraint `price >= 1`, `weight_gram >= 1`, `stock >= 0`, dan `quantity >= 1` lewat migrasi SQL. Jalankan `drizzle-kit generate` dan `migrate`.
- [ ] **Task 2.2 (Login Admin & Proteksi `/admin`)**: Konfigurasi Better Auth dengan email dan password, `disableSignUp: true`, dan kolom `role`. Buat skrip seed admin dari `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD`. Sambungkan `/admin/login`, dan lindungi layout `/admin` dengan pemeriksaan sesi dan peran admin di server. Akses tanpa login dialihkan ke `/admin/login`.
- [ ] **Task 2.3 (Manajemen Produk & Stok)**: Buat server actions untuk tambah, ubah, dan nonaktifkan produk di `/admin/produk`. Validasi harga, berat, dan stok di server (stok minimal 0, berat minimal 1). Buat unggah gambar ke Bunny Storage dengan validasi tipe dan ukuran 2 MB. Tampilkan data dari database di katalog dan detail produk.
- [ ] **Task 2.4 (Keranjang Belanja)**: Simpan keranjang di LocalStorage dengan kunci `e-storez71-cart`. Sambungkan halaman `/keranjang` dan ikon jumlah item di header. Ambil harga dan stok terbaru dari server saat halaman dibuka. Hapus produk yang sudah tidak aktif dengan pesan notifikasi.
- [ ] **Task 2.5 (Ongkir RajaOngkir)**: Buat fungsi server untuk pencarian kota tujuan dan perhitungan ongkir per kurir dari `RAJAONGKIR_BASE_URL` memakai `RAJAONGKIR_API_KEY`. Hitung total berat dari item keranjang. Sambungkan ke halaman `/checkout`, dengan tombol "Buat Pesanan" nonaktif bila ongkir gagal.
- [ ] **Task 2.6 (Kode Diskon)**: Buat server actions CRUD di `/admin/diskon` dengan validasi kode (huruf kapital, 3 sampai 20 karakter, unik) dan nilai (persen 1 sampai 100, nominal minimal 1). Buat fungsi validasi diskon di checkout yang mengecek status aktif dan tanggal kedaluwarsa, lalu menghitung potongan dibulatkan ke bawah dan tidak melebihi subtotal.
- [ ] **Task 2.7 (Pembuatan Pesanan)**: Buat server action checkout yang menghitung ulang harga, stok, ongkir, dan diskon di server. Cek stok per item (pesan "Stok {nama produk} hanya tersisa {jumlah}" bila kurang). Simpan `orders` dan `order_items` dengan status `menunggu_pembayaran`, kode pesanan format ES71-YYMMDD-XXXX, dan salinan nama serta harga produk. Stok belum dikurangi.
- [ ] **Task 2.8 (Daftar & Detail Pesanan Admin)**: Sambungkan `/admin/pesanan` dan `/admin/pesanan/[id]` ke database. Implementasikan perubahan status yang diizinkan: menunggu_pembayaran ke dibatalkan, dibayar ke dikirim, dan dikirim ke selesai. Tolak perubahan lain di server dan sembunyikan tombol yang tidak diizinkan.
- [ ] **Task 2.9 (Dashboard Admin Data Nyata)**: Ganti data dummy `/admin` dengan jumlah pesanan per status dari database.
- [ ] **Task 2.10 (Cek Riwayat Pesanan)**: Sambungkan `/pesanan` ke database. Cocokkan nomor pesanan dan email sekaligus, dan tampilkan rincian pesanan. Terapkan rate limit 10 percobaan per menit per IP dengan pesan "Terlalu banyak percobaan, coba lagi sebentar".

### Tahap 3: Integrasi Pembayaran, Email, Uji, & Deploy
*Tujuan: Menyambungkan payment gateway QRIS dan VA, webhook pembayaran, email konfirmasi, pengujian alur, dan rilis.*
- [ ] **Task 3.1 (Integrasi Payment Gateway QRIS dan VA)**: Buat modul adapter di `src/lib/payment/` yang membuat transaksi QRIS atau VA berdasarkan `PAYMENT_GATEWAY_BASE_URL` dan `PAYMENT_GATEWAY_SERVER_KEY`. Simpan `payment_gateway_ref` dan `payment_instruction` ke tabel `orders`. Sambungkan ke Task 2.7 agar pesanan langsung membuat transaksi. Tampilkan instruksi di `/pembayaran/[kode]` dengan status pembayaran yang diperbarui otomatis. Sesuaikan dengan dokumentasi resmi penyedia gateway setelah nama penyedia ditetapkan.
- [ ] **Task 3.2 (Webhook Pembayaran)**: Buat route handler `src/app/api/webhooks/payment/route.ts`. Verifikasi tanda tangan dengan `PAYMENT_GATEWAY_WEBHOOK_SECRET` sebelum memproses. Cocokkan nominal dengan `orders.total`. Simpan setiap notifikasi di `payment_events` dengan `gateway_event_id` unik. Jika sudah pernah diproses, balas sukses tanpa mengulang. Saat valid, ubah status ke `dibayar`, isi `paid_at`, dan kurangi stok setiap item dalam satu transaksi database (stok tidak turun di bawah 0, kekurangan dicatat di log server).
- [ ] **Task 3.3 (Notifikasi Email Pesanan Dibayar)**: Buat pengiriman email konfirmasi lewat Resend dengan `RESEND_API_KEY` dan `EMAIL_FROM`. Isi email berisi kode pesanan, daftar barang, ongkir, total, dan alamat. Kirim hanya jika `email_sent_at` masih kosong, lalu isi kolom tersebut setelah berhasil. Jika gagal, catat error di log server.
- [ ] **Task 3.4 (Uji Alur & Perbaikan)**: Uji setiap fitur di Bab 2 Yang Dikerjakan satu per satu: katalog, detail produk, keranjang, checkout dengan ongkir dan diskon, pembayaran QRIS dan VA lewat sandbox gateway, webhook valid dan tidak valid, webhook ganda, stok habis, login admin, perubahan status pesanan, cek riwayat pesanan, dan email konfirmasi. Perbaiki error dan pastikan tampilan responsif.
- [ ] **Task 3.5 (Bersih-bersih Kode)**: Hapus TODO, kode mati, console.log debug, dan data mock yang tidak dipakai. Pastikan tidak ada kunci rahasia di kode dan `.env` masuk `.gitignore`. Jalankan lint dan typecheck.
- [ ] **Task 3.6 (README)**: Tulis README.md sesuai Panduan README di Bab 10 (apa aplikasinya, screenshot asli, fitur, cara menjalankan lokal, variabel lingkungan, dan cara deploy).
- [ ] **Task 3.7 (Build & Deploy)**: Jalankan build production, konfigurasi variabel lingkungan di hosting, jalankan migrasi dan seed admin di database produksi, serta arahkan webhook gateway ke URL produksi `/api/webhooks/payment`.

---

## 12. Master Starter Prompt (Siap Coding untuk AI Agent)
*Salin prompt di bawah ini ke AI coding assistant seperti Claude Code atau Cursor untuk memulai pengerjaan:*
```markdown
Halo! Kamu berperan sebagai Senior Fullstack Architect dan Lead Developer.
Saya ingin membangun aplikasi E-Storez71 berdasarkan dokumen PRD ini.

Silakan baca file @PRD.md

ATURAN EKSEKUSI (WAJIB DIPATUHI):
1. Pahami dokumen PRD secara menyeluruh sebelum menulis kode apa pun.
2. Eksekusi per FASE secara utuh. Dalam satu putaran, selesaikan SELURUH task dalam satu fase sampai tuntas dan berfungsi. Mulai dari Tahap 1 (Task 1.1 sampai 1.14), lalu berhenti.
3. Setelah Tahap 1 selesai, laporkan hasil kerja, daftar file yang dibuat atau diubah, dan cara menjalankannya. Lalu TUNGGU konfirmasi saya sebelum memulai Tahap 2. Jangan lanjut ke fase berikutnya tanpa izin.
4. Setiap halaman di Bab 3 wajib dibuat lengkap dengan data dummy. Dilarang membuat halaman placeholder atau tulisan "sedang dalam pengembangan".
5. Patuhi tech stack (Next.js App Router, Better Auth, PostgreSQL + Drizzle ORM, Bunny CDN, Tailwind CSS, shadcn/ui), skema database di Bab 10, warna dan token dari Bab 4 (primer #059669, tombol #047857), Keamanan di Bab 8 (validasi di server, verifikasi webhook, tanpa kunci rahasia di kode), Panduan Copywriting di Bab 9, serta Larangan Kode dan Panduan README di Bab 10.
6. Jangan menambah fitur di luar Bab 2 Yang Dikerjakan. Jangan menambah login pelanggan, keranjang di server, atau halaman di luar Bab 3.
7. Untuk integrasi payment gateway, ikuti dokumentasi resmi penyedia yang saya tentukan. Jika penyedia belum ditentukan, tanyakan kepada saya sebelum membuat integrasi di Tahap 3.

Jika kamu sudah membaca dan memahami PRD, berikan ringkasan singkat pemahamanmu, lalu tanyakan kesiapan saya untuk mulai mengerjakan Tahap 1.
```
