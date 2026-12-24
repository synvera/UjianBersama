# UjianBersama

**Platform Computer Based Test (CBT) Terintegrasi untuk Sekolah Modern**

UjianBersama adalah platform ujian digital (*Computer Based Test*) berbasis monorepo yang dirancang khusus untuk memenuhi kebutuhan operasional sekolah jenjang SMP, SMA, dan SMK. Sistem ini mengadaptasi prosedur penyelenggaraan ujian konvensional berbasis kertas ke dalam perangkat seluler siswa tanpa mengubah struktur pembagian tugas resmi di sekolah. Dengan arsitektur terisolasi per sekolah, pengamanan perangkat tingkat lanjut, snapshot soal otomatis, serta kapasitas hingga **3.000 siswa aktif bersamaan**, UjianBersama menghadirkan standar keandalan, integritas, dan kerahasiaan setara infrastruktur ujian institusional.

---

## Daftar Isi

1. [Mengapa UjianBersama](#mengapa-ujianbersama)
2. [Model Arsitektur dan Kapasitas](#model-arsitektur-dan-kapasitas)
3. [Tata Kelola Peran dan Pembagian Tugas](#tata-kelola-peran-dan-pembagian-tugas)
4. [Fitur Unggulan Produk](#fitur-unggulan-produk)
5. [Arsitektur Teknis dan Stack Teknologi](#arsitektur-teknis-dan-stack-teknologi)
6. [Desain Skema Database](#desain-skema-database)
7. [Alur Operasional End-to-End](#alur-operasional-end-to-end)
8. [Kebijakan Keamanan, Integritas, dan Penilaian](#kebijakan-keamanan-integritas-dan-penilaian)
9. [Panduan Instalasi dan Deployment](#panduan-instalasi-dan-deployment)
10. [Operasional, Backup, dan Pemulihan Data](#operasional-backup-dan-pemulihan-data)
11. [Lisensi dan Dukungan](#lisensi-dan-dukungan)

---

## Mengapa UjianBersama

Transformasi dari ujian kertas menuju ujian digital sering kali gagal karena dua hal: ketidaksesuaian sistem dengan tata kelola sekolah yang sebenarnya, serta kerentanan teknis saat diakses ribuan siswa secara serentak. UjianBersama menyelesaikan kedua tantangan tersebut melalui empat pilar utama:

| Pilar | Pendekatan Konvensional | Solusi UjianBersama |
|---|---|---|
| **Tata Kelola Peran** | Hak akses bercampur sehingga administrator berpotensi melihat isi soal dan guru melihat rekap nilai. | Pemisahan kewenangan ketat di level API dan database: Admin mengelola pelaksanaan dan hasil tanpa melihat soal; Guru mengelola soal tanpa melihat nilai. |
| **Integritas Pelaksanaan** | Perubahan naskah atau kendala perangkat mengganggu keadilan ujian. | Mekanisme snapshot soal otomatis, timer terpusat di server, *device binding* satu akun satu perangkat, dan penanganan pelanggaran terstruktur. |
| **Efisiensi Koreksi** | Koreksi manual memakan waktu dan rentan kesalahan hitung. | Penilaian otomatis berpresisi tinggi untuk PG, PGK (dengan penalti proporsional), dan Benar/Salah, lengkap dengan ekspor rekap `.xlsx` per kelas. |
| **Kesiapan Skala Sekolah** | Aplikasi berbasis web rentan disalahgunakan dengan berpindah tab atau terputus saat beban puncak. | Aplikasi mobile khusus siswa dengan deteksi keluar aplikasi/notifikasi, *autosave* real-time, dan optimasi untuk 3.000 siswa aktif bersamaan per sekolah. |

---

## Model Arsitektur dan Kapasitas

UjianBersama mengusung model **Single-Codebase, Isolated-Deployment**:

* **Isolasi Data Penuh per Sekolah:** Setiap sekolah mengoperasikan satu server, satu database MariaDB, dan satu direktori penyimpanan media tersendiri. Tidak ada pencampuran data antarsekolah.
* **Satu Basis Kode Terpadu:** Seluruh sekolah menggunakan basis kode monorepo yang sama tanpa perlu melakukan *fork* kode. Identitas sekolah (nama, logo, warna, dan konfigurasi aplikasi mobile) dikelola melalui konfigurasi *branding*.
* **Target Kapasitas Terukur:** Dirancang untuk melayani hingga **3.000 siswa aktif bersamaan** dalam satu instalasi sekolah melalui optimasi indeks database, *connection pooling*, pengacakan stabil di sisi server, *autosave* ringan, serta penyajian aset statis dan gambar soal langsung melalui Nginx.

---

## Tata Kelola Peran dan Pembagian Tugas

Sistem mempertahankan peran resmi penyelenggaraan ujian sekolah. Panitia Ujian dan Pengawas Ruangan tetap menjalankan tugas operasional di lapangan tanpa memerlukan akun aplikasi.

### Matriks Kewenangan Sistem

| Aktivitas / Hak Akses | Admin Ujian | Guru | Siswa |
|---|:---:|:---:|:---:|
| Mengelola data master (Siswa, Guru, Kelas, Jurusan, Mapel) | Ya | Tidak | Tidak |
| Menetapkan penugasan Guru (Mapel + Kelas/Jurusan) | Ya | Tidak | Tidak |
| Melihat penugasan Mata Pelajaran | Seluruhnya | Miliknya sendiri | Tidak |
| Membuat, mengedit, dan menghapus Mata Ujian | Tidak | Miliknya sendiri | Tidak |
| Melihat informasi umum Mata Ujian | Seluruhnya | Miliknya sendiri | Hanya saat verifikasi |
| Mengelola dan melihat isi soal serta kunci jawaban | Tidak | Miliknya sendiri | Hanya soal snapshot (tanpa kunci) |
| Membuat Pelaksanaan Ujian & mengelola Kode Ujian | Ya | Tidak | Tidak |
| Melakukan reset ikatan perangkat (*device binding*) siswa | Ya | Tidak | Tidak |
| Memantau sesi ujian & memutuskan status kelanjutan | Ya | Tidak | Tidak |
| Mencatat kehadiran (`HADIR`, `ALFA`, `SAKIT`, `IZIN`) | Ya | Tidak | Tidak |
| Mengakses rekap nilai dan ekspor `.xlsx` per kelas | Ya | Tidak | Tidak |

*Seluruh pembatasan hak akses dan kepemilikan data diverifikasi secara ketat pada layer backend untuk setiap permintaan API, tidak hanya pada antarmuka frontend.*

### Fleksibilitas Penugasan Lintas Jenjang

* **SMP / SMA:** Penugasan Guru dibedakan berdasarkan kombinasi **Mata Pelajaran** dan **Kelas** (tanpa memerlukan Jurusan).
* **SMK:** Penugasan Guru mendukung kombinasi **Mata Pelajaran**, **Kelas**, dan **Jurusan** (misalnya Matematika untuk RPL, TKJ, dan DKV oleh Guru berbeda).
* **Aturan Keunikan:** Satu kombinasi Mata Pelajaran dan Kelas/Jurusan hanya dapat ditugaskan kepada satu Guru dalam satu sekolah. Perubahan penugasan oleh Admin tidak otomatis memindahkan kepemilikan Mata Ujian yang sudah dibuat sebelumnya.

---

## Fitur Unggulan Produk

### 1. Portal Website Admin
* **Manajemen Data Terpadu:** Input manual maupun impor massal data siswa menggunakan template Excel dengan validasi format, deteksi duplikat, dan laporan baris berhasil/gagal.
* **Pembuatan Pelaksanaan Ujian:** Pemilihan Mata Ujian yang layak (minimal 1 soal), pemilihan banyak kelas peserta sekaligus (*multi-select*), jadwal buka-tutup, dan durasi pengerjaan.
* **Pengelolaan Kode Ujian Bersama:** Penerbitan satu kode 6 digit unik untuk seluruh kelas peserta dalam satu Pelaksanaan Ujian, lengkap dengan tombol salin dan opsi **Hapus Kode** manual.
* **Monitoring Sesi Real-Time:** Pemantauan status pengerjaan, sisa waktu, jumlah soal terjawab, jumlah pelanggaran, dan kendala teknis secara otomatis tanpa perlu *refresh* manual, dilengkapi aksi **Setujui** atau **Tolak** (beserta alasan).
* **Rekapitulasi & Ekspor `.xlsx`:** Penyajian nilai terkelompok per kelas (`Satu tabel = satu kelas`) yang mencakup seluruh siswa peserta beserta status kehadiran dan pengerjaan, siap diunduh dalam format `.xlsx` dengan pembulatan maksimal dua desimal berkoma.

### 2. Portal Website Guru
* **Ruang Kerja Penyusunan Soal:** Antarmuka terfokus yang memisahkan formulir input soal (bagian atas) dan daftar soal tersimpan (bagian bawah).
* **Dukungan Konten Kaya:** Mendukung teks berformat (*Bold*, *Italic*, *Underline*), tabel HTML dasar, notasi rumus matematika/sains, serta unggah dan hapus foto soal yang disimpan pada volume persisten server.
* **Tiga Format Soal Tervalidasi:** Pilihan Ganda (PG), Pilihan Ganda Kompleks (PGK) dengan validasi otomatis minimal 2 kunci benar dan minimal 1 pengecoh, serta Benar/Salah.
* **Bank Soal Internal:** Setiap Mata Ujian memiliki bank soal terisolasi yang tidak bercampur dengan Mata Pelajaran atau Guru lain.

### 3. Aplikasi Mobile Siswa
* **Keamanan Satu Akun Satu Perangkat (*Device Binding*):** Mengikat akun siswa ke satu perangkat fisik saat login pertama untuk mencegah joki atau akses ganda.
* **Verifikasi Pra-Ujian:** Menampilkan rincian penting sebelum ujian dimulai (Mata Pelajaran, Nama Ujian, Kelas, Jumlah Soal, dan Durasi) beserta peringatan tata tertib perangkat.
* **Pengerjaan Fokus Satu Soal per Halaman:** Navigasi lompat nomor soal dengan penanda ragu-ragu, *timer* mengacu pada waktu server, pemuatan gambar soal langsung dari server Nginx, serta pemformatan rumus matematika ke notasi visual yang rapi.
* **Penyimpanan Otomatis (*Autosave*):** Setiap pilihan jawaban dikirim dan disimpan otomatis ke server sehingga aman dari gangguan koneksi sesaat.

---

## Arsitektur Teknis dan Stack Teknologi

### Stack Teknologi

| Lapisan | Teknologi | Peran |
|---|---|---|
| Backend API | NestJS | Logika bisnis, autentikasi/otorisasi JWT, validasi, snapshot, penilaian, SSE monitoring |
| ORM | Prisma (`provider = "mysql"`) | Pemodelan skema database, migrasi, dan akses data bertipe aman |
| Database | MariaDB | Penyimpanan data relasional transaksional |
| Website Admin & Guru | React + TypeScript | Antarmuka manajemen sekolah, penyusunan soal, monitoring, dan ekspor laporan |
| Aplikasi Mobile Siswa | React Native + Expo + TypeScript | Aplikasi ujian mobile lintas platform untuk perangkat siswa |
| Navigasi Mobile | React Navigation | Pengelolaan alur layar dari login hingga penyelesaian ujian |
| Orkestrasi & Deployment | Docker + Docker Compose | Kemasan lingkungan terisolasi yang konsisten untuk setiap sekolah |
| Reverse Proxy & Media | Nginx | Perutean trafik `/`, `/api`, dan penyajian cepat file gambar statis `/uploads/` |

### Struktur Monorepo

```text
UjianBersama/
├── apps/
│   ├── api/                  # Backend NestJS, modul domain, dan skema Prisma
│   ├── web/                  # Website Admin dan Guru (React + TypeScript + Vite)
│   └── mobile/               # Aplikasi Mobile Siswa (React Native + Expo + TypeScript)
├── packages/                 # Paket dan konfigurasi bersama (bila diperlukan)
├── docker/
│   └── nginx/                # Konfigurasi reverse proxy Nginx dan caching media
├── uploads/
│   └── soal/                 # Volume persisten untuk aset gambar soal
├── docker-compose.yml        # Orkestrasi layanan db, api, web, dan nginx
└── README.md
```

### Diagram Arsitektur Sistem

```mermaid
flowchart LR
    subgraph Client[Perangkat Pengguna]
        WebClient[Browser Admin dan Guru]
        MobileClient[Aplikasi Mobile Siswa]
    end

    Nginx[Nginx Reverse Proxy]

    subgraph DockerNetwork[Infrastruktur Sekolah - Docker Compose]
        WebService[Service Web - React SPA]
        ApiService[Service API - NestJS]
        UploadsVol[(Volume Persisten /uploads)]
        Database[(MariaDB)]
    end

    WebClient -->|HTTP / HTTPS| Nginx
    MobileClient -->|HTTP / HTTPS| Nginx

    Nginx -->|/| WebService
    Nginx -->|/api| ApiService
    Nginx -->|/uploads| UploadsVol

    ApiService -->|Prisma ORM| Database
    ApiService -->|Tulis & Validasi Media| UploadsVol
```

---

## Desain Skema Database

Database relasional MariaDB dirancang untuk menjaga konsistensi kepemilikan data, keutuhan snapshot ujian, serta auditabilitas sesi siswa.

### Ringkasan Entitas Utama

| Kelompok | Entitas | Peran dalam Sistem |
|---|---|---|
| Pengguna & Organisasi | `User`, `Admin`, `Guru`, `Siswa`, `Jurusan`, `Kelas`, `MataPelajaran` | Kredensial akun, peran, struktur akademik sekolah (Jurusan opsional), dan metadata *device binding* siswa. |
| Penugasan & Bank Soal | `GuruMataPelajaran`, `MataUjian`, `Soal`, `PilihanJawaban` | Ruang lingkup penugasan Guru, kepemilikan Mata Ujian, serta penyimpanan soal asli beserta kunci jawaban. |
| Pelaksanaan & Snapshot | `PelaksanaanUjian`, `KodeUjian`, `PelaksanaanUjianKelas`, `SoalSnapshot`, `PilihanJawabanSnapshot` | Jadwal ujian, kode 6 digit bersama, relasi kelas peserta, dan salinan statis soal untuk menjamin integritas ujian. |
| Sesi & Evaluasi | `SesiUjian`, `JawabanSiswa`, `HasilUjian` | Pelacakan waktu server, urutan acak stabil, jawaban *autosave*, catatan pelanggaran/kendala, kehadiran, dan skor akhir. |

### Diagram Relasi Entitas (ERD)

```mermaid
erDiagram
    User ||--o| Admin : memiliki
    User ||--o| Guru : memiliki
    User ||--o| Siswa : memiliki

    Jurusan ||--o{ Kelas : mengelompokkan
    Kelas ||--o{ Siswa : menampung

    Guru ||--o{ GuruMataPelajaran : ditugaskan
    MataPelajaran ||--o{ GuruMataPelajaran : cakupan
    Kelas ||--o{ GuruMataPelajaran : cakupan
    Jurusan ||--o{ GuruMataPelajaran : cakupan_opsional

    Guru ||--o{ MataUjian : memiliki
    MataPelajaran ||--o{ MataUjian : kategori
    MataUjian ||--o{ Soal : berisi
    Soal ||--o{ PilihanJawaban : memiliki

    MataUjian ||--o{ PelaksanaanUjian : digunakan
    PelaksanaanUjian ||--|| KodeUjian : menerbitkan
    PelaksanaanUjian ||--o{ PelaksanaanUjianKelas : peserta
    Kelas ||--o{ PelaksanaanUjianKelas : mengikuti

    PelaksanaanUjian ||--o{ SoalSnapshot : membekukan
    SoalSnapshot ||--o{ PilihanJawabanSnapshot : memiliki

    PelaksanaanUjian ||--o{ SesiUjian : mencatat
    Siswa ||--o{ SesiUjian : mengerjakan
    SesiUjian ||--o{ JawabanSiswa : menyimpan
    SoalSnapshot ||--o{ JawabanSiswa : dijawab

    PelaksanaanUjian ||--o{ HasilUjian : merekap
    Siswa ||--o{ HasilUjian : memperoleh
```

---

## Alur Operasional End-to-End

### 1. Alur Admin Ujian
1. Login ke portal website dan kelola data master (Siswa via input manual/impor Excel, Guru, Kelas, Jurusan opsional, dan Mata Pelajaran).
2. Tetapkan penugasan Guru berdasarkan kombinasi Mata Pelajaran dan Kelas/Jurusan (sistem menolak penugasan ganda).
3. Tinjau informasi umum Mata Ujian yang telah dibuat Guru tanpa membuka isi soal atau kunci jawaban.
4. Buat Pelaksanaan Ujian dengan memilih Mata Ujian yang layak dan kelas peserta; sistem otomatis membuat snapshot soal dan menerbitkan satu kode ujian 6 digit bersama.
5. Serahkan kode ujian kepada Pengawas Ruangan dan pantau sesi secara real-time melalui halaman Monitoring Sesi.
6. Berikan keputusan **Setujui** atau **Tolak** pada sesi terkunci, lakukan reset perangkat bila diperlukan, dan catat status kehadiran siswa berdasarkan laporan Pengawas.
7. Tinjau rekap nilai per kelas dan unduh laporan dalam format `.xlsx`.

### 2. Alur Guru
1. Login ke portal website dan tinjau daftar penugasan Mata Pelajaran serta Kelas/Jurusan yang menjadi tanggung jawabnya.
2. Buat Mata Ujian sesuai ruang lingkup penugasan yang tersedia.
3. Susun soal PG, PGK, dan Benar/Salah lengkap dengan format teks, tabel, notasi rumus, foto soal opsional, dan kunci jawaban.
4. Sistem memvalidasi kelengkapan soal (khususnya ketentuan PGK) sebelum menyimpan ke bank soal internal Mata Ujian.
5. Setelah Admin membuat Pelaksanaan Ujian, seluruh soal otomatis di-snapshot sehingga perubahan lanjutan pada soal asli tidak mengganggu ujian yang berjalan.

### 3. Alur Siswa
1. Login melalui aplikasi mobile menggunakan akun dari Admin (sistem mengikat akun ke perangkat yang digunakan).
2. Masukkan kode ujian 6 digit yang diberikan Pengawas Ruangan.
3. Backend memvalidasi keberadaan kode, status kode, jadwal aktif, dan keanggotaan kelas siswa.
4. Periksa rincian ujian pada halaman Verifikasi Ujian dan tekan **Siap Ujian**.
5. Kerjakan satu soal per halaman dengan pengacakan stabil, timer server, dan penyimpanan jawaban otomatis (*autosave*).
6. Akhiri ujian melalui modal konfirmasi, atau biarkan sesi berakhir otomatis saat batas waktu server tercapai.

### Diagram Alur Terpadu

```mermaid
flowchart TD
    subgraph AdminFlow[Alur Admin]
        A1[Kelola Master Data & Penugasan] --> A2[Buat Pelaksanaan Ujian]
        A2 --> A3[Snapshot Soal & Kode 6 Digit]
        A3 --> A4[Monitoring Real-Time & Keputusan]
        A4 --> A5[Catat Kehadiran & Ekspor .xlsx]
    end

    subgraph GuruFlow[Alur Guru]
        G1[Lihat Penugasan Mapel & Kelas] --> G2[Buat Mata Ujian]
        G2 --> G3[Input Soal, Gambar, Rumus & Kunci]
        G3 --> A2
    end

    subgraph SiswaFlow[Alur Siswa]
        S1[Login & Device Binding] --> S2[Input Kode Ujian 6 Digit]
        S2 --> S3[Validasi Kode, Jadwal & Kelas]
        S3 --> S4[Verifikasi Informasi Ujian]
        S4 --> S5[Kerjakan Soal dengan Autosave]
        S5 --> S6[Selesai / Batas Waktu Server]
        S6 --> A5
    end
```

---

## Kebijakan Keamanan, Integritas, dan Penilaian

### 1. Device Binding (Satu Akun Satu Perangkat)
* Setiap akun siswa hanya dapat diikat pada satu identitas perangkat (`deviceId`) pada satu waktu.
* Percobaan login dari perangkat lain ditolak langsung di backend.
* Reset ikatan perangkat hanya dapat dilakukan oleh Admin melalui halaman data siswa untuk alasan sah (seperti perangkat rusak atau hilang), dan seluruh aktivitas dicatat untuk kebutuhan audit.

### 2. Pelanggaran, Kendala Teknis, dan Status Sesi
Aktivitas yang dihitung sebagai pelanggaran selama sesi berlangsung meliputi berpindah aplikasi, panggilan telepon (masuk maupun keluar), munculnya notifikasi sistem (termasuk baterai lemah dan pesan masuk), membuka panel notifikasi/pusat kontrol, serta mengunci layar perangkat.

| Kejadian | Tindakan Sistem | Status Pengerjaan |
|---|---|---|
| Pelanggaran pertama | Menampilkan peringatan dan mencatat pelanggaran ke-1. | `SEDANG_MENGERJAKAN` |
| Pelanggaran kedua | Mengunci sesi sambil mempertahankan jawaban tersimpan. Timer server tetap berjalan tanpa dijeda. | `BELUM_SELESAI` |
| Kendala teknis (koneksi/HP restart) | Sesi dihentikan sementara hingga Admin meninjau bukti laporan siswa. | `BELUM_SELESAI` |
| Admin menyetujui kelanjutan | Siswa melanjutkan pengerjaan menggunakan sisa waktu server. | `SEDANG_MENGERJAKAN` |
| Admin menolak kelanjutan | Sesi diakhiri dan dinilai berdasarkan jawaban yang tersimpan (alasan penolakan wajib dicatat). | `BELUM_SELESAI` |
| Selesai normal / waktu habis | Sesi ditutup dan nilai dihitung otomatis. | `SELESAI` |

*Penghapusan kode ujian secara manual oleh Admin hanya mencegah siswa baru masuk dan tidak menghentikan sesi siswa yang sedang aktif.*

### 3. Timer Server dan Jadwal
Batas akhir pengerjaan setiap siswa ditentukan sepenuhnya oleh waktu server:

```text
batasAkhirSesi = min(waktuMulaiSesi + durasiUjian, waktuSelesaiPelaksanaan)
```

### 4. Standar Penilaian Otomatis
Seluruh jenis soal memiliki bobot maksimal seragam (`M = 1`) tanpa pembobotan manual per butir.

* **Nilai Akhir:**
  ```text
  Nilai Akhir = (Total Skor Diperoleh / Total Skor Maksimal) x 100
  ```
* **Pilihan Ganda (PG) dan Benar/Salah:** Benar = `1`, Salah = `0`, Tidak dijawab = `0`.
* **Pilihan Ganda Kompleks (PGK):** Wajib memiliki 4 atau 5 pilihan, minimal 2 kunci benar (`K >= 2`), dan minimal 1 pengecoh (`P >= 1`).
  ```text
  Skor PGK = max(0, ((B / K) - (S / P)) x 1)
  ```
  Dengan `B` = jawaban benar dipilih, `K` = total kunci benar, `S` = pilihan pengecoh dipilih, dan `P` = total pilihan pengecoh. Skor minimum adalah `0`. Perhitungan menggunakan presisi penuh secara internal dan dibulatkan maksimal dua angka desimal berkoma pada tampilan maupun ekspor `.xlsx`.

---

## Panduan Instalasi dan Deployment

### Prasyarat
* Node.js versi 20 atau 22 dan `pnpm`.
* Docker dan Docker Compose.
* Git.
* Expo Go atau emulator Android/iOS untuk pengujian aplikasi mobile siswa.

### Konfigurasi Environment (`.env`)

Contoh variabel lingkungan untuk layanan server / Docker Compose:

```env
# Database MariaDB
MYSQL_ROOT_PASSWORD=root_password_kuat
MYSQL_DATABASE=ujianbersama
MYSQL_USER=ujianbersama
MYSQL_PASSWORD=password_db_kuat
DATABASE_URL="mysql://ujianbersama:password_db_kuat@db:3306/ujianbersama"

# Backend NestJS
PORT=3000
JWT_SECRET=secret_jwt_yang_panjang_dan_acak
JWT_EXPIRES_IN=1d

# Port Akses Nginx pada Host
APP_PORT=8090
```

Contoh variabel lingkungan untuk aplikasi mobile (`apps/mobile/.env`):

```env
EXPO_PUBLIC_API_BASE_URL=http://<IP_SERVER_SEKOLAH>:8090/api
```

*Gunakan alamat IP lokal/domain server sekolah yang dapat dijangkau oleh perangkat siswa, bukan `localhost`.*

### Deployment dengan Docker Compose

```bash
# 1. Siapkan direktori volume persisten untuk foto soal
mkdir -p uploads/soal

# 2. Build dan jalankan seluruh layanan (db, api, web, nginx)
docker compose up -d --build

# 3. Verifikasi status container
docker compose ps

# 4. Pantau log backend API
docker compose logs -f api
```

Website Admin dan Guru dapat diakses melalui `http://localhost:8090` (atau IP server pada port yang dikonfigurasi). Apabila terdapat perubahan konfigurasi volume pada `docker-compose.yml`, jalankan `docker compose up -d --force-recreate nginx` agar mount volume baru terpasang ke dalam container.

### Menjalankan Mode Development

```bash
# Backend API (apps/api)
cd apps/api
pnpm install
npx prisma generate
npx prisma migrate dev
pnpm run start:dev

# Website Admin dan Guru (apps/web)
cd apps/web
pnpm install
pnpm run dev

# Aplikasi Mobile Siswa (apps/mobile)
cd apps/mobile
pnpm install
npx expo start -c
```

---

## Operasional, Backup, dan Pemulihan Data

Untuk menjaga keberlangsungan data sekolah, lakukan pencadangan berkala terhadap **dua komponen utama**:

1. **Database MariaDB:** Lakukan *dump* rutin menggunakan `mariadb-dump` / `mysqldump` dari container `db` ke penyimpanan eksternal yang aman.
2. **Volume Media Soal (`./uploads/soal/`):** Sertakan direktori `./uploads/` dalam jadwal backup agar seluruh foto soal tetap tersedia saat dilakukan pemulihan server.

---

## Lisensi dan Dukungan

### Lisensi
Informasi lisensi komersial dan distribusi resmi UjianBersama mengikuti ketentuan pemilik proyek (belum dipublikasikan).

### Kebijakan Kontribusi dan Pengembangan
Pengembangan internal wajib mengacu penuh pada dokumen spesifikasi resmi **`spesifikasi-ujianbersama.md`** (*Single Source of Truth*), menjaga konsistensi antara skema database MariaDB/Prisma, API NestJS, website Admin/Guru, dan aplikasi mobile siswa, serta memprioritaskan keamanan hak akses dan stabilitas untuk kapasitas 3.000 siswa aktif bersamaan per sekolah.