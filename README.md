# E-Surat - Sistem Informasi Persuratan PT Karya Utama

Pengelolaan surat masuk, surat keluar, disposisi, dan arsip digital (HTML, CSS, JavaScript, PHP, MySQL; dijalankan dengan VS Code dan XAMPP). Nama database tetap `dokumen_pengadaan` agar database lama tidak perlu dipindah.

Folder datar: halaman HTML, `style.css`, `app.js`, `api.php`, `config.php`, `database_*.sql`, `backup.bat`.

## Pasang (XAMPP)
1. Salin folder ke `C:\xampp\htdocs\NAMA-FOLDER`, Start Apache dan MySQL. Pastikan `mod_headers` aktif (bawaan XAMPP) agar `.htaccess` berlaku.
2. **Instalasi baru**: `"C:\xampp\mysql\bin\mysql.exe" -u root < database_mysql.sql`. **Database lama**: jalankan `migrasi_2026-12-02_mysql.sql` (MariaDB) atau biarkan migrasi otomatis bekerja.
3. **Buat user database khusus** (jangan pakai root): ubah password di `buat_user_db.sql`, jalankan sebagai root. Salin `config.local.php.contoh` menjadi `config.local.php`, isi `DB_USER`, `DB_PASS`, `NAMA_INSTANSI`, `ALAMAT_INSTANSI`.
4. Buka `http://localhost/NAMA-FOLDER/login.html` (akun awal: superadmin / admin123). **Sistem langsung memaksa ganti password** pada login pertama.
5. Setelah database lengkap, set `MIGRASI_OTOMATIS` = `false` di `config.local.php` dan cabut hak `CREATE, ALTER, INDEX` user aplikasi (perintahnya ada di `buat_user_db.sql`).

## Peran
- **Super admin**: menu *Pantau Disposisi* (hanya lihat: seluruh disposisi, progres, dan laporan penerima; tidak bisa membuat/menindaklanjuti/membatalkan), kelola akun/role/kategori, hapus dokumen (belum disetujui), log aktivitas lengkap, Tempat Sampah (pulihkan / hapus permanen).
- **Admin**: upload/edit dokumen, Rekap Surat (Excel), disposisi yang diterima. Dapat melihat dokumen rahasia (atur di `ADMIN_LIHAT_RAHASIA`, `config.php`).
- **Manajer**: setujui/tolak/batal setuju di menu Dokumen (tombol pintas "Menunggu persetujuan", juga dari jendela pratinjau PDF), disposisi surat (masuk maupun keluar, selain draft), Rekap Surat.
- **Karyawan**: lihat dokumen, upload dan edit dokumennya sendiri, disposisi yang diterima, Akun Saya.

## Keamanan
Dokumen *rahasia* terlihat oleh pembuatnya, penerima disposisi, manajer, super admin, dan admin (bila `ADMIN_LIHAT_RAHASIA = true`). Login terkunci 5 menit setelah 5 kali salah per akun, dan dibatasi 15 percobaan gagal per 5 menit per alamat IP; sesi berakhir setelah 30 menit tidak aktif; semua permintaan tulis memakai token CSRF. Password minimal 8 karakter (huruf + angka); akun baru, akun yang passwordnya direset, dan akun yang masih memakai password lemah/bawaan **wajib ganti password** sebelum bisa memakai aplikasi. `.htaccess` memblokir akses browser ke `*.sql`, `*.bat`, `*.md`, `config*.php` dan memasang header keamanan (CSP, nosniff, X-Frame-Options); cookie sesi memakai flag `secure` otomatis bila diakses lewat HTTPS.

## Cadangan
Salin `backup.config.bat.contoh` menjadi `backup.config.bat` (isi user `esurat_backup`), lalu klik ganda `backup.bat` atau jadwalkan:
`schtasks /create /tn "Backup E-Surat" /tr "C:\xampp\htdocs\NAMA-FOLDER\backup.bat" /sc daily /st 20:00`.
Skrip memeriksa hasil dump dan menulis `backup.log`. Pemulihan: `restore.bat "FOLDER-CADANGAN"`. Uji pemulihan secara berkala dan simpan salinan di disk lain.

## Fitur tambahan (versi 2026-11-19)
- Lonceng notifikasi di header: klik lonceng, lalu klik notifikasi untuk menuju menu terkait (Dokumen, Disposisi).
- Nomor surat otomatis `001/PO-IM/X/2026`: 001 = urut (surat keluar: melanjutkan nomor terbesar yang sudah diinput (termasuk draft) pada tahun yang sama; surat masuk: urut per bulan), PO = kode kategori (inisial nama kategori), IM = kode perusahaan yang dibaca dari kop surat PDF (surat masuk dan keluar; bisa diketik manual bila PDF hasil scan), X = bulan, 2026 = tahun. Nomor wajib lengkap agar surat bisa disimpan.
- Rekap Surat, Dokumen, dan Log Aktivitas memakai halaman (pagination).
- Dokumen berstatus draft hanya dapat dilihat dan diubah oleh pembuatnya; super admin tetap dapat melihat seluruh surat.

## Disposisi lengkap (versi 2026-11-27)
- **Manajer** membuat disposisi dari tombol *Disposisi* di menu Dokumen (atau jendela pratinjau PDF): pilih **satu atau beberapa penerima** (admin/karyawan), **instruksi** (Untuk diketahui, ditindaklanjuti, diverifikasi kelengkapan dokumen, dikoordinasikan dengan vendor/pemasok, dibuatkan konsep balasan, diproses pengadaannya, diarsipkan, dst.), **sifat** (Biasa / Segera / Sangat Segera), **batas waktu**, dan catatan. Berlaku untuk surat masuk dan surat keluar; dokumen draft belum bisa didisposisikan.
- Setiap penerima punya status sendiri: **Baru -> Dibaca (otomatis saat PDF dibuka) -> Diproses -> Selesai**. Untuk Selesai, penerima wajib menulis laporan tindak lanjut.
- Manajer memantau progres tiap penerima dalam satu kartu, dan dapat **membatalkan** disposisi yang belum selesai (akses khusus ke dokumen rahasia ikut dicabut).
- Penerima disposisi otomatis dapat melihat dokumen *rahasia* tersebut selama disposisinya tidak dibatalkan.
- Lonceng: penerima mendapat notifikasi disposisi baru (ikon berbeda untuk Segera/Sangat Segera); manajer mendapat notifikasi saat penerima menyelesaikan disposisi.
- Kolom baru tabel `disposisi` (grup, instruksi, sifat, batas_waktu, tanggapan, dibaca_pada, selesai_pada) dibuat otomatis saat pertama kali dibuka; disposisi lama tetap terbaca.

## Menu Arsip dan pemisahan Surat Masuk / Surat Keluar (versi 2026-12-01)
- Sidebar: grup bertingkat **Surat** (Surat Masuk, Surat Keluar) dan satu menu **Arsip** (tanpa submenu; ada filter jenis surat). Surat Masuk/Keluar menggantikan menu Dokumen (halaman `surat-masuk.html`, `surat-keluar.html`). Halaman `dokumen.html` (semua dokumen) tetap ada untuk pencarian di header dan notifikasi.
- Menu **Arsip** (`arsip.html`) menampilkan arsip surat masuk dan keluar dengan filter jenis.
- **Admin** mengarsipkan dokumen, mengubah lokasi simpan / masa retensi / keterangan, dan mengeluarkan dokumen dari arsip. **Karyawan, manajer, dan super admin** hanya dapat melihat dan membuka PDF. Hak akses dijaga di `api.php` (`arsipsimpan`, `arsiphapus`).
- Arsip mengikuti aturan visibilitas dokumen (draft dan dokumen rahasia milik orang lain tidak tampil). Tabel `arsip` dibuat otomatis saat pertama dibuka.

## Versi 2026-12-02 (penyempurnaan)
- **Data surat lengkap (buku agenda)**: asal surat (masuk) / tujuan surat (keluar), lampiran, tanggal diterima, dan **No. Agenda otomatis** (M-0001/2026 untuk masuk, K-0001/2026 untuk keluar, urut per jenis dan tahun). Semuanya tampil di daftar dokumen dan Rekap Excel.
- **Lembar disposisi cetak** (A4, siap simpan PDF): tombol *Cetak lembar* pada kartu disposisi. Kop memakai `NAMA_INSTANSI` dan `ALAMAT_INSTANSI`.
- **Audit log lengkap**: login/logout, login gagal (dengan IP), upload, edit, setujui/tolak/batal setuju, disposisi (buat, proses, selesai, batal), cetak disposisi, arsip, hapus/pulihkan/hapus permanen, serta tambah/ubah/hapus/nonaktifkan akun dan ganti password. Super admin dapat memfilter log.
- **Riwayat revisi**: mengganti file PDF tidak lagi menghapus file lama; versi lama dapat dibuka dari jendela pratinjau (pilihan "Versi lama ke-N").
- **Tempat Sampah**: hapus dokumen = soft delete; super admin dapat memulihkan atau menghapus permanen (beserta file, revisi, disposisi, arsip).
- **Pencarian**: filter rentang tanggal surat, dan pencarian **isi teks PDF** (nomor, judul, asal/tujuan, keterangan, isi PDF). Dokumen lama diindeks lewat tombol *Indeks sekarang* di menu Log Aktivitas. PDF hasil scan (gambar) tidak punya teks sehingga isinya tidak bisa dicari (butuh OCR).
- **Pengingat disposisi terlambat** di lonceng notifikasi (penerima dan manajer pembuat disposisi).
- Migrasi: `database_*.sql` kini berisi skema lengkap, tersedia `migrasi_2026-12-02_mysql.sql`, `buat_user_db.sql`, dan `perbaikan_data_contoh.sql` (opsional, perapian data uji).

## Versi 2026-12-03
- **Cetak buku agenda** (tombol di Rekap Surat, memakai filter yang aktif): lembar A4 landscape berkop `NAMA_INSTANSI`, dipisah per jenis (masuk/keluar), dengan nomor agenda, asal/tujuan, perihal, lampiran, dan kolom tanda tangan. Draft tidak dimasukkan. Tabel Rekap juga menampilkan kolom Asal/Tujuan.
- **Pengingat retensi arsip**: di menu Arsip tampil daftar arsip yang masa retensinya (tanggal diarsipkan + retensi tahun) sudah lewat.
- Kategori bawaan diganti ke jenis surat umum; untuk database lama jalankan `kategori_surat.sql` (menambah tanpa menghapus kategori lama). `NAMA_INSTANSI` bawaan: PT Karya Utama.
- **Status pengiriman surat keluar**: admin mencatat belum dikirim / dikirim / diterima tujuan (tanggal, keterangan/resi) pada surat keluar yang sudah disetujui; tercatat di log. Kolom baru dibuat otomatis, atau jalankan `migrasi_2026-12-03_mysql.sql`.
- **Hapus disposisi**: manajer pembuat disposisi dapat menghapus permanen disposisi (seluruh penerima, status apa pun) lewat tombol 🗑 Hapus pada kartu disposisi; tercatat di log aktivitas. Surat aslinya tidak terhapus.
- Folder `uploads/` berisi PDF dokumen yang sudah ada; jangan diubah namanya.

## Keterbatasan yang diketahui
- Daftar dokumen masih dimuat sekaligus ke browser (tanpa pagination di sisi server). Nyaman sampai kira-kira beberapa ribu dokumen; di atas itu perlu perombakan alur data.
- Pengingat hanya di dalam aplikasi (lonceng). Belum ada email/WhatsApp karena butuh server SMTP atau API pihak ketiga.
- Tanda tangan digital / QR verifikasi belum ada.
