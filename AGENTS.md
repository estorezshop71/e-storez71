# AGENTS.md: SDM Absensi Payroll

Aplikasi web internal untuk HRD dan karyawan yang mencatat absensi selfie berbasis GPS, mengelola pengajuan cuti dan lembur berjenjang, serta menghitung payroll bulanan termasuk PPh 21 (TER PMK 168/2023) dan BPJS.

## Ringkasan Proyek
- Tujuan: menggantikan absensi yang sulit diverifikasi, pengajuan lewat chat atau kertas, dan perhitungan gaji manual.
- Pengguna: Karyawan, Atasan Langsung, dan HRD. Peran ditetapkan HRD, tidak dipilih pengguna.
- Fitur inti (MVP): absensi selfie + GPS, pengajuan cuti, pengajuan lembur, payroll otomatis, PPh 21, BPJS, ekspor slip gaji PDF, riwayat absensi, notifikasi status pengajuan di dalam aplikasi.
- Masuk hanya dengan Google. Akun yang emailnya belum terdaftar sebagai karyawan aktif ditolak.
- Di luar lingkup MVP: login selain Google, pendaftaran mandiri, notifikasi email atau pesan singkat, dan saldo cuti.

## Tech Stack
- Next.js App Router (versi stabil terbaru), TypeScript
- Better Auth (satu penyedia: Google OAuth)
- PostgreSQL + Drizzle ORM, drizzle-kit untuk migrasi
- Bunny (Storage privat untuk foto selfie, CDN/Stream sesuai PRD)
- Tailwind CSS, shadcn/ui, lucide-react
- Aturan: jangan mengganti atau menambah stack di luar daftar ini tanpa persetujuan.

## Perintah
```bash
pnpm install                # install dependensi (sesuaikan jika memakai npm/yarn)
pnpm dev                    # jalankan server development
pnpm build                  # build production, wajib lolos sebelum rilis
pnpm typecheck              # tsc --noEmit, cek tipe TypeScript
pnpm lint                   # lint dan format check (sesuaikan nama script)
pnpm test                   # unit test logika payroll, PPh 21, BPJS, dan jarak GPS
pnpm drizzle-kit generate   # buat file migration dari perubahan skema (sesuaikan)
pnpm drizzle-kit migrate    # terapkan migration ke database (sesuaikan)
```

## Struktur Proyek
```
app/
  (publik)/masuk/           # halaman login Google
  (app)/                    # area login: absensi, cuti, lembur, slip-gaji, notifikasi
  (app)/persetujuan/        # khusus Atasan Langsung dan HRD
  (app)/karyawan/           # khusus HRD
  (app)/payroll/            # khusus HRD
  api/auth/                 # route handler Better Auth
  api/slip/[id]/pdf/        # route handler unduhan PDF
components/ui/              # komponen shadcn/ui (jangan diedit kecuali perlu)
components/                 # komponen bersama aplikasi
config/payroll.ts           # tarif BPJS, batas upah, tarif lembur, aturan Desember
config/ter.ts               # tabel TER PMK 168/2023
config/ptkp.ts              # PTKP tahun berjalan dan tarif progresif Desember
db/schema.ts                # skema Drizzle
db/migrations/              # hasil migration, jangan diedit manual
lib/payroll/                # logika perhitungan gaji, PPh 21, BPJS
lib/geo/                    # rumus Haversine
lib/auth/                   # konfigurasi Better Auth dan pengecekan peran
```
- Logika perhitungan hanya di `lib/payroll/`. Jangan menaruhnya di komponen atau halaman.
- Angka tarif, batas PTKP, dan tabel TER hanya di `config/`.
- Kode server (server action, query database) tidak boleh diimpor ke komponen client.

## Konvensi Kode
- Penamaan: file dan folder kebab-case, komponen PascalCase, fungsi dan variabel camelCase.
- Data: ambil data di Server Components, mutasi lewat Server Actions, unduhan PDF lewat Route Handler.
- Jangan membuat abstraksi, repository, atau service layer untuk satu pemakaian. Tulis langsung di server action atau `lib/payroll/`.
- Validasi semua input di server dengan schema (Zod atau sejenisnya) sebelum menyentuh database.
- Error: tampilkan pesan yang jelas ke pengguna dan catat di log server. Jangan memakai try/catch kosong.
- Query database selalu terparameter lewat Drizzle. Jangan merangkai SQL dari string.
- Tipe: dilarang `any`. Jangan mematikan aturan lint atau typecheck dengan komentar pengecualian tanpa alasan tertulis.
- Komentar hanya untuk alasan keputusan (mis. dasar regulasi), bukan mengulang isi kode.
- Format dan lint mengikuti konfigurasi proyek. Jalankan sebelum menyatakan selesai.

## Aturan UI/UX
- Warna primer: #2563EB. Pakai untuk tombol utama, link aktif, aksen, dan fokus input. Turunkan skala terang (latar lembut, badge) dan gelap (hover) dari hue yang sama, dimasukkan ke `globals.css` dan `tailwind.config`.
- Teks di atas latar #2563EB wajib #FFFFFF. Kontras minimal 4.5:1 (WCAG AA).
- Warna lain hanya untuk status fungsional: sukses, peringatan, error.
- Pakai token warna, spacing, dan radius yang sudah ada. Dilarang hex hardcode di komponen.
- Pakai ulang komponen shadcn/ui (Button, Input, Table, Dialog, Badge, Sheet, Toast) sebelum membuat komponen baru.
- Satu skala radius dan satu set ikon (lucide-react).
- Layout responsif, mobile-first. Halaman absensi wajib nyaman di ponsel.
- Teks UI seluruhnya Bahasa Indonesia baku. Rupiah ditulis `Rp 150.000`, tanggal format Indonesia, nomor telepon `+62`.
- Data dummy realistis dengan nama orang dan bisnis Indonesia.

### Aturan anti-slop UI
#### Warna
- Jangan pakai gradien ungu-biru, gradien teks (bg-clip-text), atau glow neon sebagai gaya default. Ganti dengan isi solid dari warna brand proyek; gradien hanya bila memang bagian identitas brand.
- Jangan menambah warna aksen kedua atau warna berbeda di tiap section. Ganti dengan satu warna brand proyek beserta skala turunannya (50 sampai 900); warna lain hanya untuk status nyata (sukses, peringatan, error).

#### Tipografi
- Jangan pakai ukuran judul dan body yang nyaris sama atau terlalu banyak ukuran. Ganti dengan lompatan ukuran tegas (H1 desktop sekitar 3x body), body 16-18px, line-height sekitar 1.6, maksimal sekitar 70 karakter per baris.

#### Layout
- Jangan menyusun fitur sebagai 3 kartu identik (ikon dalam kotak, judul, 2 baris teks) di grid sama besar. Ganti dengan grid asimetris (1 besar + 2 kecil), daftar tanpa kartu, atau kartu berisi screenshot atau output nyata.

#### Komponen & Ikon
- Jangan pakai emoji atau ikon sparkle sebagai ikon fitur atau penanda 'AI'. Ganti dengan satu set ikon yang konsisten (lucide-react) dengan makna yang sesuai.
- Jangan membuat terminal, editor kode, atau dashboard palsu dari div kosong sebagai ilustrasi. Ganti dengan screenshot asli, komponen yang benar-benar berfungsi, atau placeholder netral yang jelas terlihat sebagai placeholder.

#### Copy & Konten
- Jangan pakai kata pengisi seperti Revolusioner, Seamless, Unlock, Elevate, Unleash, atau 'Tingkatkan produktivitasmu'. Ganti dengan kata kerja konkret dan hasil spesifik (mis. 'Ajukan cuti dalam 3 langkah').
- Jangan pakai em-dash atau en-dash di teks UI (judul, tombol, label, body). Ganti dengan tanda hubung biasa, koma, titik dua, kurung, atau pecah jadi dua kalimat.
- Jangan pakai Lorem Ipsum, nama generik (John Doe), avatar inisial, atau angka palsu yang terlalu presisi (99,99%, 10k+). Ganti dengan data dummy realistis dan beragam sesuai pengguna proyek; angka di halaman publik hanya dari data asli.

#### Animasi
- Jangan memaksakan animasi ke semua pengguna. Ganti dengan setiap animasi punya fallback prefers-reduced-motion yang tampil statis atau instan.

#### State & Interaksi
- Jangan hanya mendesain kondisi ideal saat data lengkap. Ganti dengan setiap komponen interaktif punya state hover, focus yang terlihat, active, disabled, loading, empty, dan error.

## Aturan Kerja Agent
- Baca file terkait sebelum mengubah. Jangan mengubah kode di luar lingkup tugas.
- Perubahan kecil dan fokus. Jangan refactor, rename, atau merapikan kode yang tidak diminta.
- Ikuti pola kode yang sudah ada di repo.
- Untuk perubahan besar, tulis rencana singkat dan tunggu persetujuan sebelum mengeksekusi.
- Bertanya bila kebutuhan ambigu atau aksi bersifat merusak.
- Ubah atau tambah test setiap kali mengubah logika, terutama payroll, PPh 21, BPJS, dan validasi jarak GPS.
- Sebelum menyatakan selesai, jalankan `typecheck`, `lint`, dan `test` yang relevan. Laporkan perintah yang dijalankan dan hasilnya. Jangan mengklaim berhasil tanpa menjalankan.
- Git: dilarang `git commit` atau `git push` kecuali diminta eksplisit. Dilarang force push, `reset --hard`, menghapus branch, atau menulis ulang history. Jangan commit file `.env` atau secret.
- Di akhir tugas, laporkan daftar file yang berubah.

## Keamanan & Data
- Secret hanya di environment variable. Jangan kirim ke client, jangan tulis di kode, jangan di-log.
- Cek otorisasi di server untuk setiap aksi. Jangan percaya data dari client (harga, role, user id, status).
- Peran dicek di server berdasarkan data `employees`. Akun Google yang tidak terdaftar sebagai karyawan aktif ditolak di hook `signIn` Better Auth.
- Foto selfie disimpan di Bunny Storage privat dan hanya diakses lewat URL bertanda tangan dari server.
- Perubahan skema hanya lewat migration. Perubahan harus kompatibel mundur (tambah kolom nullable dulu).
- Dilarang DROP, TRUNCATE, atau DELETE massal, serta mengubah data production, tanpa konfirmasi eksplisit.
- Perubahan multi-langkah (mis. finalisasi payroll) wajib memakai transaksi.
- Slip gaji yang sudah difinalisasi tidak boleh diubah. Perubahan hanya lewat periode baru.

## Larangan
- DILARANG menyimpan tarif, batas PTKP, atau tabel TER langsung di komponen. Gunakan `config/`.
- DILARANG membuat TODO, data mock, `console.log` debug, atau fungsi yang selalu mengembalikan sukses di jalur produksi.
- DILARANG menelan error (try/catch kosong).
- DILARANG memakai tipe `any` atau mematikan lint dan typecheck.
- DILARANG memakai fitur, layanan, atau library di luar PRD tanpa persetujuan.
- DILARANG memberi peran sendiri ke pengguna. Peran hanya diubah HRD.
- DILARANG menampilkan data karyawan lain kepada pengguna yang tidak berwenang.
- DILARANG mengirim notifikasi lewat email atau pesan singkat pada versi ini.

## Definition of Done
- [ ] Perubahan sesuai lingkup tugas dan tidak menyentuh kode di luar lingkup.
- [ ] Input divalidasi di server dan otorisasi peran dicek di server.
- [ ] `typecheck`, `lint`, `test`, dan `build` dijalankan dan lolos (atau dilaporkan jika gagal beserta alasannya).
- [ ] Teks UI berbahasa Indonesia, format Rupiah dan tanggal sesuai, serta tidak ada em-dash atau en-dash.
- [ ] State loading, empty, dan error sudah ada untuk komponen yang diubah.
- [ ] Migration dibuat bila skema berubah dan bersifat kompatibel mundur.
- [ ] Laporan akhir berisi daftar file yang berubah, perintah yang dijalankan, dan hasilnya.