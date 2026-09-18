# Webapp Laporan Kas Kelas

Aplikasi laporan keuangan kas kelas (satu kelas) yang bisa dibuka siapa saja tanpa login, dengan area khusus admin (guru kelas) yang masuk lewat Google.

## Halaman

**1. Dashboard (`/`) — publik, tanpa login**
- Ringkasan: Saldo saat ini, Total Pemasukan, Total Pengeluaran (kartu besar, mudah dibaca di HP).
- Grafik sederhana pemasukan vs pengeluaran per bulan.
- Tabel/daftar riwayat transaksi (tanggal, keterangan, jenis, jumlah, saldo berjalan), dengan filter bulan dan jenis. Di HP tampil sebagai kartu, di laptop sebagai tabel.
- Tombol "Lihat Nota" pada tiap transaksi yang punya nota → membuka popup (dialog) berisi gambar/PDF nota, tanpa pindah halaman. Transaksi tanpa nota menampilkan tanda "Tidak ada nota".
- Tombol "Masuk Admin" kecil di pojok header → login Google. Jika sudah masuk, header menampilkan nama guru, tombol ke halaman admin, dan tombol keluar.

**2. Halaman Pemasukan & Pengeluaran (`/admin`) — hanya admin**
- Form tambah transaksi: jenis (pemasukan/pengeluaran), tanggal, keterangan, jumlah (format Rupiah), unggah nota (foto/PDF, opsional).
- Daftar transaksi dengan aksi ubah dan hapus, serta ganti/hapus nota.
- Pengguna yang login Google tapi bukan admin akan melihat pesan "Akun ini tidak terdaftar sebagai admin" dan tidak bisa menyimpan apa pun.

## Akses & Keamanan
- Login hanya lewat Google (untuk guru). Wali murid dan murid tidak perlu akun.
- Hanya akun yang terdaftar sebagai admin yang bisa menambah/mengubah/menghapus data dan nota. Akun admin pertama didaftarkan berdasarkan email guru yang Anda berikan; jika belum ada, saya akan tanyakan setelah Anda mencoba login pertama kali.
- Data dan nota tersimpan di Lovable Cloud.

## Tampilan
- Bersih & ramah: latar terang hangat, aksen hijau (pemasukan) dan merah muda/koral (pengeluaran), kartu membulat, font ramah dan mudah dibaca.
- Responsif penuh: HP, tablet, laptop.
- Semua teks antarmuka dalam Bahasa Indonesia, angka dalam format Rupiah.

## Detail Teknis
- Aktifkan Lovable Cloud; login Google melalui broker Lovable (`lovable.auth.signInWithOAuth("google")`) + konfigurasi provider Google.
- Tabel `transactions` (id, type enum income/expense, date, description, amount, receipt_path, created_by, timestamps) dengan GRANT + RLS: SELECT untuk anon/authenticated; INSERT/UPDATE/DELETE hanya jika `has_role(auth.uid(),'admin')`.
- Tabel `user_roles` + enum `app_role` + fungsi `has_role` (security definer), sesuai pola peran terpisah.
- Storage bucket `receipts` (publik baca, tulis/hapus hanya admin lewat policy `has_role`).
- Dashboard: route publik SSR, memuat data lewat server function publik (klien publishable) + TanStack Query; popup nota memakai komponen Dialog shadcn.
- Halaman admin di `src/routes/_authenticated/admin.tsx` dengan gate `_authenticated/route.tsx` yang dikelola integrasi; operasi tulis via server function `requireSupabaseAuth` yang memverifikasi peran admin.
- Halaman `/auth` untuk tombol Google; `onAuthStateChange` sekali di `__root.tsx`.
- Head metadata unik untuk `/`, `/admin`, `/auth`; font web via `<link>` di root.
