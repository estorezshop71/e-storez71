# E-Storez71

E-Storez71 adalah website toko online tanpa login pelanggan dengan pembayaran QRIS dan Transfer Bank BCA serta perhitungan ongkos kirim otomatis dari RajaOngkir.

## Fitur Utama

- Katalog produk dan detail produk dengan pilihan varian, berat, serta status stok.
- Keranjang belanja di browser yang tersinkron dengan harga dan stok terbaru dari server.
- Checkout tanpa akun dengan kalkulasi ongkos kirim otomatis RajaOngkir (JNE, J&T, SiCepat).
- Penerapan kode diskon persen atau nominal di halaman checkout.
- Pembayaran melalui Transfer Bank BCA langsung (1661869378 a.n. Hendro Wahyudi) atau QRIS statis dengan konfirmasi via WhatsApp ke 085693109917.
- Halaman cek riwayat pesanan menggunakan kode pesanan dan email pembeli.
- Dashboard admin (login email dan kata sandi) untuk mengelola produk, stok varian, pesanan, dan kode diskon.
- Pengurangan stok otomatis saat admin mengonfirmasi pembayaran (status Dibayar) dan pengiriman email konfirmasi lewat Resend.

## Cara Menjalankan di Lokal

1. Instal seluruh dependensi:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env` lalu lengkapi nilainya:
   ```bash
   cp .env.example .env
   ```
3. Terapkan migrasi skema database PostgreSQL:
   ```bash
   npm run db:migrate
   ```
4. Buat akun admin awal dan data produk/diskon contoh:
   ```bash
   npm run db:seed
   ```
5. Jalankan server development:
   ```bash
   npm run dev
   ```

## Variabel Lingkungan

Daftar variabel pada `.env.example`:

| Variabel | Fungsi |
| :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | URL publik aplikasi (contoh: `http://localhost:3000`). |
| `DATABASE_URL` | Connection string database PostgreSQL. |
| `BETTER_AUTH_SECRET` | Kunci rahasia penandatanganan sesi login admin Better Auth. |
| `BETTER_AUTH_URL` | Base URL autentikasi Better Auth sesuai domain aplikasi. |
| `RAJAONGKIR_BASE_URL` | Base URL endpoint API RajaOngkir Komerce. |
| `RAJAONGKIR_API_KEY` | API key RajaOngkir untuk pencarian kota dan hitung ongkir. |
| `RAJAONGKIR_COURIERS` | Daftar kurir yang ditawarkan saat checkout (contoh: `jne,jnt,sicepat`). |
| `TOKO_ORIGIN_CITY_ID` | ID lokasi asal pengiriman toko di RajaOngkir. |
| `EMAIL_FROM` | Alamat email pengirim notifikasi transaksi (Gmail atau domain Resend). |
| `GMAIL_CLIENT_ID` | OAuth Client ID Google Cloud Console untuk pengiriman via Gmail API. |
| `GMAIL_CLIENT_SECRET` | OAuth Client Secret Google Cloud Console untuk Gmail API. |
| `GMAIL_REFRESH_TOKEN` | Refresh token OAuth akun Gmail pengirim notifikasi. |
| `RESEND_API_KEY` | API key Resend (opsional jika tidak memakai Gmail API). |
| `BLOB_READ_WRITE_TOKEN` | Token Vercel Blob untuk unggah dan penayangan gambar produk. |
| `BUNNY_STORAGE_ZONE` | *(Opsional)* Nama Storage Zone Bunny jika memakai Bunny CDN. |
| `BUNNY_STORAGE_ACCESS_KEY` | *(Opsional)* Password / Access Key Storage Zone Bunny. |
| `BUNNY_STORAGE_REGION` | *(Opsional)* Kode region Bunny Storage. |
| `BUNNY_CDN_URL` | *(Opsional)* Hostname Pull Zone Bunny CDN. |
| `SEED_ADMIN_EMAIL` | Email akun admin pertama yang dibuat oleh `npm run db:seed`. |
| `SEED_ADMIN_PASSWORD` | Kata sandi akun admin pertama (minimal 8 karakter) untuk `npm run db:seed`. |

## Perintah Pengujian & Build

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Panduan Deploy ke Vercel

1. Inisialisasi repository Git (bila belum ada) dan push kode ke GitHub/GitLab/Bitbucket (pastikan `.env` tidak ikut ter-commit karena sudah masuk `.gitignore`).
2. Import repository di dashboard Vercel (Framework Preset: **Next.js**, Build Command: `npm run build`, Install Command: `npm install`).
3. Tambahkan seluruh Environment Variables pada **Project Settings -> Environment Variables** di Vercel:
   - `NEXT_PUBLIC_APP_URL` dan `BETTER_AUTH_URL`: isi dengan URL domain HTTPS Vercel/domain toko (misalnya `https://estorez.biz.id`).
   - `DATABASE_URL`: connection string PostgreSQL produksi Anda.
   - `BETTER_AUTH_SECRET`: secret sesi admin (minimal 32 karakter acak).
   - `RAJAONGKIR_BASE_URL`, `RAJAONGKIR_API_KEY`, `RAJAONGKIR_COURIERS`, `TOKO_ORIGIN_CITY_ID`.
   - `EMAIL_FROM`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` (atau `RESEND_API_KEY`).
   - `BUNNY_STORAGE_ZONE`, `BUNNY_STORAGE_ACCESS_KEY`, `BUNNY_STORAGE_REGION`, `BUNNY_CDN_URL`.
4. Jalankan migrasi pada database produksi (bila memakai database baru):
   ```bash
   npm run db:migrate
   ```
5. Trigger deploy di Vercel, lalu uji halaman katalog, checkout, pembayaran, dan login `/admin/login` di URL produksi.
