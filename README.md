# UjianBersama

UjianBersama adalah platform Computer Based Test (CBT) berbasis monorepo untuk lingkungan sekolah (SMP, SMA, dan SMK) yang mengadaptasi proses ujian konvensional berbasis kertas ke dalam media digital menggunakan perangkat seluler siswa. Sistem ini dirancang untuk menjawab tantangan penyelenggaraan ujian sekolah berskala besar—seperti keamanan kerahasiaan soal, pemisahan kewenangan antarperan, pencegahan kecurangan perangkat, konsistensi penilaian otomatis, serta monitoring sesi secara real-time—dalam satu instalasi server dan database terpisah untuk setiap sekolah.

---

## Daftar Isi

1. [Tentang Proyek](#tentang-proyek)
2. [Fitur Utama](#fitur-utama)
3. [Arsitektur dan Teknologi](#arsitektur-dan-teknologi)
4. [Skema Database](#skema-database)
5. [Alur Pengguna](#alur-pengguna)
6. [Aturan Penting Sistem](#aturan-penting-sistem)
7. [Cara Menjalankan Proyek](#cara-menjalankan-proyek)
8. [Lisensi dan Kontribusi](#lisensi-dan-kontribusi)

---

## Tentang Proyek

### Latar Belakang

Penyelenggaraan ujian konvensional berbasis kertas membutuhkan biaya cetak, distribusi, pengawasan administrasi manual, serta waktu koreksi yang panjang. Selain itu, transisi menuju ujian digital sering kali menemui kendala operasional apabila sistem tidak mematuhi pembagian tugas sekolah yang sebenarnya, seperti bercampurnya hak akses antara administrator sistem dan guru mata pelajaran.

### Tujuan

UjianBersama bertujuan menyediakan platform ujian digital yang:

- Mempertahankan struktur pembagian tugas sekolah antara Admin Ujian, Guru, Siswa, Panitia Ujian (non-akun), dan Pengawas Ruangan (non-akun).
- Menjaga kerahasiaan naskah soal dan kunci jawaban dari pihak yang tidak berwenang.
- Menjamin integritas data ujian melalui mekanisme snapshot soal otomatis dan timer terpusat pada server.
- Mendukung kapasitas hingga 3.000 siswa aktif bersamaan untuk setiap instalasi sekolah.

### Gambaran Umum Cara Kerja

Setiap sekolah menjalankan satu server, satu database MariaDB, dan satu basis kode aplikasi yang sama tanpa perlu melakukan fork kode per sekolah. Website digunakan oleh Admin dan Guru sesuai peran masing-masing, sedangkan aplikasi mobile berbasis Expo digunakan oleh Siswa untuk mengerjakan ujian. Seluruh komunikasi API dan penyajian media soal dipusatkan melalui reverse proxy Nginx.

---

## Fitur Utama

### Admin

- Mengelola data master: Siswa (input manual dan impor Excel), Guru, Kelas, Jurusan (opsional), Mata Pelajaran, serta status akun pengguna.
- Menetapkan penugasan Guru berdasarkan kombinasi Mata Pelajaran, Kelas, dan Jurusan (jika digunakan), dengan validasi pencegahan penugasan ganda.
- Melihat informasi umum Mata Ujian (nama, guru pemilik, mata pelajaran, kelas/jurusan, jumlah soal, status) tanpa akses ke daftar soal, isi soal, maupun kunci jawaban.
- Membuat Pelaksanaan Ujian dengan memilih Mata Ujian yang telah memiliki minimal satu soal dan satu atau beberapa kelas peserta.
- Mengelola kode ujian 6 digit bersama, termasuk menyalin kode, memantau status, dan menghapus kode secara manual.
- Melakukan reset ikatan perangkat (device binding) siswa apabila siswa mengganti perangkat karena rusak, hilang, atau alasan sah lainnya.
- Memantau jalannya ujian, sisa waktu, jumlah soal terjawab, pelanggaran, dan kendala teknis secara real-time.
- Memberikan keputusan Setujui atau Tolak (disertai alasan) terhadap sesi yang terkunci atau mengalami kendala teknis.
- Mencatat status kehadiran siswa (`HADIR`, `ALFA`, `SAKIT`, `IZIN`) berdasarkan laporan Pengawas Ruangan.
- Mengakses seluruh hasil ujian yang dikelompokkan per kelas dan mengekspornya ke format `.xlsx`.

### Guru

- Melihat daftar penugasan Mata Pelajaran beserta Kelas/Jurusan yang ditetapkan oleh Admin.
- Membuat, melihat, mengedit, dan menghapus Mata Ujian berdasarkan penugasan miliknya sendiri.
- Mengelola bank soal internal per Mata Ujian untuk tiga jenis soal: Pilihan Ganda (PG), Pilihan Ganda Kompleks (PGK), dan Benar/Salah.
- Menyisipkan teks berformat (Bold, Italic, Underline), tabel HTML dasar, notasi rumus matematika, serta mengunggah dan menghapus gambar/foto soal (disimpan pada volume persisten server dan disajikan melalui Nginx).
- Mengelola pilihan jawaban dan kunci jawaban dengan validasi otomatis khusus soal PGK.

### Siswa

- Login menggunakan akun yang diberikan Admin pada satu perangkat terdaftar (device binding).
- Memasukkan kode ujian 6 digit bersama dan melakukan verifikasi informasi ujian (nama mata pelajaran, nama ujian, kelas, jumlah soal, dan durasi).
- Mengerjakan soal satu per halaman dengan navigasi lompat nomor soal dan penanda ragu-ragu.
- Melihat tampilan gambar soal yang dimuat langsung dari server serta notasi rumus yang telah diformat.
- Menyimpan jawaban secara otomatis (autosave) selama sesi berlangsung dengan timer yang mengacu pada waktu server.
- Menyelesaikan ujian melalui modal konfirmasi atau berakhir otomatis saat batas waktu tercapai.

### Sorotan Fitur Teknis

| Fitur | Deskripsi Ringkas |
|---|---|
| Snapshot Soal Otomatis | Seluruh soal, opsi, dan kunci jawaban disalin saat Pelaksanaan Ujian dibuat agar perubahan soal asli tidak memengaruhi ujian yang berjalan. |
| Kode Ujian 6 Digit Bersama | Satu Pelaksanaan Ujian menggunakan satu kode 6 digit unik untuk seluruh kelas peserta. |
| Pengacakan Stabil | Urutan soal dan opsi jawaban (PG/PGK) diacak satu kali saat sesi dimulai dan tetap konsisten selama sesi berlangsung. |
| Autosave | Jawaban siswa dikirim dan disimpan otomatis ke backend setiap kali terjadi perubahan. |
| Penilaian Otomatis | Mendukung perhitungan otomatis untuk PG, PGK (dengan penalti proporsional dan batas minimum nol), serta Benar/Salah. |
| Device Binding | Setiap akun siswa hanya terikat pada satu perangkat pada satu waktu; reset hanya dapat dilakukan oleh Admin. |
| Penanganan Pelanggaran | Aktivitas keluar aplikasi, panggilan masuk, dan notifikasi sistem dicatat sebagai pelanggaran. |
| Monitoring Real-Time | Admin memantau status pengerjaan, sisa waktu, pelanggaran, dan kendala teknis secara otomatis tanpa refresh manual. |
| Ekspor Nilai `.xlsx` | Rekap nilai disajikan dan diunduh per kelas peserta dalam format Microsoft Excel (`.xlsx`). |

---

## Arsitektur dan Teknologi

### Stack Teknologi

| Komponen | Teknologi |
|---|---|
| Backend API | NestJS |
| ORM | Prisma (`provider = "mysql"`) |
| Database | MariaDB |
| Website Admin dan Guru | React + TypeScript |
| Aplikasi Mobile Siswa | React Native + Expo + TypeScript |
| Navigasi Mobile | React Navigation |
| Deployment | Docker + Docker Compose |
| Reverse Proxy | Nginx |

### Struktur Monorepo

```text
UjianBersama/
├── apps/
│   ├── api/                  # Backend NestJS, skema Prisma, controller, service
│   ├── web/                  # Website Admin dan Guru (React + TypeScript)
│   └── mobile/               # Aplikasi Mobile Siswa (React Native + Expo + TypeScript)
├── packages/                 # Paket atau konfigurasi bersama (bila diperlukan)
├── docker/
│   └── nginx/                # Konfigurasi reverse proxy Nginx
├── uploads/
│   └── soal/                 # Volume persisten untuk gambar soal yang diunggah Guru
├── docker-compose.yml        # Orkestrasi layanan db, api, web, dan nginx
└── README.md
```

### Diagram Arsitektur

```mermaid
flowchart LR
    subgraph Client
        WebClient[Browser Admin dan Guru]
        MobileClient[Aplikasi Mobile Siswa]
    end

    Nginx[Nginx Reverse Proxy]

    subgraph DockerNetwork[Jaringan Docker Compose]
        WebService[Service Web - React Build]
        ApiService[Service API - NestJS]
        UploadsVol[(Volume Persisten /uploads)]
        Database[(MariaDB)]
    end

    WebClient -->|HTTP/HTTPS| Nginx
    MobileClient -->|HTTP/HTTPS| Nginx

    Nginx -->|/ - Aset Statis| WebService
    Nginx -->|/api - REST & SSE| ApiService
    Nginx -->|/uploads - Gambar Soal| UploadsVol

    ApiService -->|Prisma ORM| Database
    ApiService -->|Baca/Tulis Gambar| UploadsVol
```

---

## Skema Database

Database menggunakan MariaDB yang dikelola melalui Prisma ORM. Entitas utama dibagi menjadi lima kelompok fungsional:

### Daftar Entitas dan Peran Tabel

| Entitas | Peran Utama |
|---|---|
| `User` | Menyimpan kredensial login, peran (`ADMIN`, `GURU`, `SISWA`), dan status aktif akun. |
| `Admin` | Profil akun administrator ujian. |
| `Guru` | Profil akun guru pembuat Mata Ujian dan soal. |
| `Siswa` | Profil siswa, relasi kelas, serta metadata device binding (`deviceId`, `deviceBoundAt`). |
| `Jurusan` | Data jurusan sekolah (opsional, umumnya digunakan pada jenjang SMK). |
| `Kelas` | Data rombongan belajar yang dapat terhubung dengan `Jurusan`. |
| `MataPelajaran` | Master data mata pelajaran sekolah. |
| `GuruMataPelajaran` | Tabel penghubung penugasan Guru terhadap kombinasi Mata Pelajaran, Kelas, dan Jurusan (opsional). |
| `MataUjian` | Wadah kumpulan soal yang dibuat dan dimiliki oleh seorang Guru berdasarkan penugasannya. |
| `Soal` | Data pertanyaan asli, jenis soal (`PG`, `PGK`, `BENAR_SALAH`), dan URL gambar opsional. |
| `PilihanJawaban` | Opsi jawaban asli beserta penanda kunci jawaban benar. |
| `PelaksanaanUjian` | Jadwal pelaksanaan ujian (`waktuMulai`, `waktuSelesai`, `durasiMenit`) yang dibuat oleh Admin. |
| `KodeUjian` | Menyimpan kode ujian 6 digit bersama dan status aktif/penghapusan manual untuk satu `PelaksanaanUjian`. |
| `PelaksanaanUjianKelas` | Tabel penghubung many-to-many antara `PelaksanaanUjian` dan `Kelas` peserta. |
| `SoalSnapshot` | Salinan statis soal pada saat `PelaksanaanUjian` dibuat. |
| `PilihanJawabanSnapshot` | Salinan statis opsi jawaban dan kunci jawaban dari `SoalSnapshot`. |
| `SesiUjian` | Menyimpan sesi aktif siswa, urutan acak stabil, batas waktu server, status pengerjaan, pelanggaran, kendala teknis, keputusan Admin, dan `deviceId`. |
| `JawabanSiswa` | Menyimpan jawaban siswa per `SoalSnapshot` beserta penanda ragu-ragu. |
| `HasilUjian` | Menyimpan status kehadiran, keterangan Admin, nilai akhir, dan detail skor per soal. |

### Ringkasan Relasi Antarentitas

- Setiap `User` memiliki satu peran yang berelasi dengan `Admin`, `Guru`, atau `Siswa`.
- `Siswa` berada pada satu `Kelas`, dan `Kelas` dapat berelasi dengan satu `Jurusan` (opsional).
- `GuruMataPelajaran` menghubungkan `Guru`, `MataPelajaran`, `Kelas`, dan `Jurusan` (opsional) dengan batasan satu kombinasi Mata Pelajaran dan Kelas/Jurusan hanya boleh dimiliki satu Guru.
- `MataUjian` dimiliki oleh satu `Guru` dan mengacu pada `MataPelajaran` serta cakupan `Kelas`/`Jurusan` sesuai penugasan.
- Satu `MataUjian` memiliki banyak `Soal`, dan setiap `Soal` memiliki banyak `PilihanJawaban`.
- Satu `PelaksanaanUjian` mengacu pada satu `MataUjian`, memiliki tepat satu `KodeUjian`, berelasi ke banyak `Kelas` melalui `PelaksanaanUjianKelas`, serta membekukan soal ke dalam `SoalSnapshot` dan `PilihanJawabanSnapshot`.
- `SesiUjian` mengaitkan `Siswa` dengan `PelaksanaanUjian`, mencatat `JawabanSiswa` yang mengacu pada `SoalSnapshot`.
- `HasilUjian` menyimpan rekap nilai dan status kehadiran untuk setiap pasangan `Siswa` dan `PelaksanaanUjian`.

### Diagram ERD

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

## Alur Pengguna

### Alur Admin

1. Admin login ke Website UjianBersama.
2. Mengelola data master (Siswa, Guru, Kelas, Jurusan opsional, dan Mata Pelajaran).
3. Menetapkan penugasan Guru berdasarkan Mata Pelajaran dan Kelas/Jurusan.
4. Melihat informasi Mata Ujian yang telah dibuat Guru (tanpa melihat isi soal dan kunci jawaban).
5. Membuat Pelaksanaan Ujian dengan memilih Mata Ujian yang memenuhi syarat dan kelas peserta; sistem membuat snapshot soal dan menerbitkan satu kode ujian 6 digit bersama.
6. Membagikan kode ujian kepada Pengawas Ruangan dan mengelola status kode (termasuk opsi Hapus Kode jika diperlukan).
7. Memantau sesi ujian secara real-time, memproses keputusan Setujui/Tolak untuk pelanggaran atau kendala teknis, serta melakukan reset perangkat jika diperlukan.
8. Mencatat status kehadiran siswa berdasarkan laporan Pengawas Ruangan.
9. Mengakses rekap hasil ujian per kelas dan mengekspornya ke format `.xlsx`.

### Alur Guru

1. Guru login ke Website UjianBersama.
2. Melihat daftar penugasan Mata Pelajaran dan Kelas/Jurusan yang diberikan Admin.
3. Membuat Mata Ujian berdasarkan penugasan yang tersedia.
4. Menginput soal (PG, PGK, atau Benar/Salah) beserta pilihan jawaban, kunci jawaban, notasi rumus, dan gambar opsional.
5. Sistem memvalidasi kelengkapan soal (khususnya ketentuan PGK) dan menyimpan soal ke dalam bank soal internal Mata Ujian.
6. Saat Admin membuat Pelaksanaan Ujian menggunakan Mata Ujian tersebut, sistem menyalin seluruh soal ke dalam tabel snapshot secara otomatis.

### Alur Siswa

1. Siswa membuka Aplikasi Mobile UjianBersama dan login menggunakan akun dari Admin (sistem mengikat akun ke perangkat yang digunakan).
2. Memasukkan kode ujian 6 digit yang diberikan Pengawas Ruangan.
3. Backend memvalidasi keberadaan kode, status kode, jadwal pelaksanaan, serta keanggotaan kelas siswa.
4. Siswa memeriksa informasi ujian pada halaman Verifikasi Ujian dan menekan tombol Siap Ujian.
5. Sistem memulai sesi, mengacak urutan soal dan opsi jawaban (PG/PGK) satu kali secara stabil, dan menjalankan timer server.
6. Siswa mengerjakan satu soal per halaman dengan penyimpanan jawaban otomatis (autosave).
7. Siswa menyelesaikan ujian melalui modal konfirmasi, atau sesi berakhir otomatis saat batas waktu server tercapai.

### Diagram Alur Pengguna

```mermaid
flowchart TD
    subgraph AdminFlow[Alur Admin]
        A1[Kelola Master Data & Penugasan Guru] --> A2[Buat Pelaksanaan Ujian]
        A2 --> A3[Sistem Buat Snapshot & Kode 6 Digit]
        A3 --> A4[Monitoring Real-Time & Keputusan Sesi]
        A4 --> A5[Catat Kehadiran & Ekspor Hasil .xlsx]
    end

    subgraph GuruFlow[Alur Guru]
        G1[Lihat Penugasan Mapel & Kelas/Jurusan] --> G2[Buat Mata Ujian]
        G2 --> G3[Input Soal, Gambar, Rumus & Kunci]
        G3 --> A2
    end

    subgraph SiswaFlow[Alur Siswa]
        S1[Login & Device Binding] --> S2[Input Kode Ujian 6 Digit]
        S2 --> S3[Validasi Kode, Jadwal & Kelas]
        S3 --> S4[Verifikasi Ujian]
        S4 --> S5[Kerjakan Soal dengan Autosave]
        S5 --> S6[Selesai / Timer Habis]
        S6 --> A5
    end
```

---

## Aturan Penting Sistem

### Hak Akses dan Kepemilikan Data

| Ketentuan | Admin | Guru | Siswa |
|---|---|---|---|
| Melihat informasi umum Mata Ujian | Ya (seluruhnya) | Ya (miliknya sendiri) | Hanya saat verifikasi ujian |
| Melihat daftar soal, isi soal, dan kunci jawaban | Tidak | Ya (miliknya sendiri) | Hanya soal snapshot tanpa kunci |
| Membuat dan mengelola Pelaksanaan Ujian | Ya | Tidak | Tidak |
| Mengelola penugasan dan reset perangkat siswa | Ya | Tidak | Tidak |
| Monitoring sesi dan keputusan kelanjutan | Ya | Tidak | Tidak |
| Melihat dan mengekspor hasil ujian (`.xlsx`) | Ya | Tidak | Tidak |

Validasi peran dan kepemilikan wajib diterapkan di backend pada setiap endpoint, tidak hanya melalui penyembunyian tampilan di frontend.

### Device Binding (Satu Akun Satu Perangkat)

1. Saat siswa login pertama kali, backend mengikat akun dengan identitas perangkat (`deviceId`) dan mencatat waktu pengikatan (`deviceBoundAt`).
2. Login dari perangkat lain ditolak oleh backend selama ikatan perangkat masih aktif.
3. Backend memvalidasi kecocokan perangkat pada setiap permintaan yang berkaitan dengan sesi ujian.
4. Reset ikatan perangkat hanya dapat dilakukan oleh Admin melalui website untuk alasan sah (seperti HP rusak atau hilang).

### Definisi Pelanggaran dan Sanksi

Aktivitas yang dihitung sebagai pelanggaran selama sesi ujian meliputi:

- Berpindah ke aplikasi lain atau membuka tab/layar beranda.
- Menerima atau melakukan panggilan telepon (masuk maupun keluar).
- Munculnya notifikasi sistem, termasuk notifikasi baterai lemah, pesan masuk, dan notifikasi aplikasi lain.
- Membuka panel notifikasi atau pusat kontrol.
- Mematikan layar atau mengunci perangkat saat sesi berlangsung.

Sanksi pelanggaran:

- **Pelanggaran pertama:** Sistem menampilkan peringatan dan mencatat pelanggaran pertama.
- **Pelanggaran kedua:** Sesi dikunci, status pengerjaan berubah menjadi `BELUM_SELESAI`, jawaban tetap tersimpan, dan timer server tetap berjalan tanpa dijeda sambil menunggu keputusan Admin (`Setujui` untuk melanjutkan sisa waktu atau `Tolak` untuk mengakhiri sesi).

### Aturan Jadwal dan Timer Server

Batas akhir sesi setiap siswa dihitung oleh server menggunakan rumus:

```text
batasAkhirSesi = min(waktuMulaiSesi + durasiUjian, waktuSelesaiPelaksanaan)
```

Penghapusan kode ujian secara manual hanya mencegah siswa baru memulai ujian dan tidak menghentikan sesi siswa yang sedang aktif.

### Rumus Penilaian

Seluruh jenis soal memiliki skor maksimal yang sama (`M = 1`). Tidak ada pembobotan manual per soal.

**Nilai Akhir:**

```text
Nilai Akhir = (Total Skor Diperoleh / Total Skor Maksimal) x 100
```

**PG dan Benar/Salah:**

- Jawaban benar: `1`
- Jawaban salah: `0`
- Tidak dijawab: `0`

**Pilihan Ganda Kompleks (PGK):**

Soal PGK wajib memiliki 4 atau 5 pilihan, minimal 2 kunci jawaban benar (`K >= 2`), dan minimal 1 pilihan pengecoh (`P >= 1`).

```text
Skor PGK = max(0, ((B / K) - (S / P)) x 1)
```

Keterangan:
- `B` = jumlah jawaban benar yang dipilih siswa.
- `K` = total kunci jawaban benar pada soal.
- `S` = jumlah pilihan pengecoh yang dipilih siswa.
- `P` = total pilihan pengecoh pada soal.

Skor minimum adalah `0` (tidak boleh negatif). Nilai akhir ditampilkan dan diekspor maksimal dua angka desimal dengan koma sebagai pemisah desimal.

---

## Cara Menjalankan Proyek

### Prasyarat

- Node.js versi 20 atau 22 (direkomendasikan sesuai image container).
- Package manager `pnpm`.
- Docker dan Docker Compose.
- Git.
- Expo Go atau emulator Android/iOS untuk menguji aplikasi mobile siswa.

### Konfigurasi Environment (`.env`)

Siapkan file `.env` pada root proyek maupun pada masing-masing aplikasi sesuai kebutuhan lingkungan:

Contoh variabel untuk backend / Docker Compose:

```env
# Database MariaDB
MYSQL_ROOT_PASSWORD=root_password_anda
MYSQL_DATABASE=ujianbersama
MYSQL_USER=ujianbersama
MYSQL_PASSWORD=password_db_anda
DATABASE_URL="mysql://ujianbersama:password_db_anda@db:3306/ujianbersama"

# Backend NestJS
PORT=3000
JWT_SECRET=ganti_dengan_secret_yang_kuat
JWT_EXPIRES_IN=1d

# Nginx / Host Port
APP_PORT=8090
```

Contoh variabel untuk aplikasi mobile (`apps/mobile/.env`):

```env
EXPO_PUBLIC_API_BASE_URL=http://<IP_SERVER_SEKOLAH>:8090/api
```

Catatan: Ganti `<IP_SERVER_SEKOLAH>` dengan alamat IP lokal server sekolah (jangan gunakan `localhost` saat menguji melalui perangkat fisik).

### Menjalankan dengan Docker Compose

Jalankan perintah berikut dari root proyek `UjianBersama`:

```bash
# 1. Buat folder volume persisten untuk gambar soal (jika belum ada)
mkdir -p uploads/soal

# 2. Build dan jalankan seluruh layanan (db, api, web, nginx)
docker compose up -d --build

# 3. Periksa status seluruh container
docker compose ps

# 4. Periksa log layanan API
docker compose logs -f api
```

Setelah seluruh layanan berjalan, akses website Admin dan Guru melalui:

```text
http://localhost:8090
```

Apabila terdapat perubahan konfigurasi volume pada `docker-compose.yml`, gunakan perintah berikut agar mount baru terpasang pada container:

```bash
docker compose up -d --force-recreate nginx
```

### Menjalankan Mode Development

#### 1. Backend (`apps/api`)

```bash
cd apps/api
pnpm install
npx prisma generate
npx prisma migrate dev
pnpm run start:dev
```

#### 2. Website Admin dan Guru (`apps/web`)

```bash
cd apps/web
pnpm install
pnpm run dev
```

#### 3. Aplikasi Mobile Siswa (`apps/mobile`)

```bash
cd apps/mobile
pnpm install
npx expo start -c
```

Opsi `-c` digunakan untuk membersihkan cache Metro bundler saat terdapat perubahan kode atau variabel environment.

---

## Lisensi dan Kontribusi

### Lisensi

Informasi lisensi resmi proyek UjianBersama belum ditetapkan (placeholder). Seluruh hak cipta dan ketentuan distribusi mengikuti kebijakan pemilik proyek.

### Kontribusi

Panduan kontribusi eksternal belum dibuka (placeholder). Untuk pengembangan internal, setiap perubahan wajib mengikuti urutan tahapan implementasi, menjaga konsistensi antara database, backend, website, dan aplikasi mobile, serta mengacu pada dokumen spesifikasi resmi `spesifikasi-ujianbersama.md`.