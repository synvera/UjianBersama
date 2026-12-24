-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `role` ENUM('ADMIN', 'GURU', 'SISWA') NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_username_key`(`username`),
    INDEX `User_role_isActive_idx`(`role`, `isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Admin` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `Admin_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Guru` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `nip` VARCHAR(191) NULL,

    UNIQUE INDEX `Guru_userId_key`(`userId`),
    UNIQUE INDEX `Guru_nip_key`(`nip`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Jurusan` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `kode` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Jurusan_nama_key`(`nama`),
    UNIQUE INDEX `Jurusan_kode_key`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Kelas` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `tingkat` VARCHAR(191) NULL,
    `jurusanId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Kelas_nama_key`(`nama`),
    INDEX `Kelas_jurusanId_idx`(`jurusanId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Siswa` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `nis` VARCHAR(191) NOT NULL,
    `nisn` VARCHAR(191) NULL,
    `kelasId` VARCHAR(191) NOT NULL,
    `deviceId` VARCHAR(191) NULL,
    `deviceBoundAt` DATETIME(3) NULL,
    `isDeviceBound` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `Siswa_userId_key`(`userId`),
    UNIQUE INDEX `Siswa_nis_key`(`nis`),
    UNIQUE INDEX `Siswa_nisn_key`(`nisn`),
    INDEX `Siswa_kelasId_idx`(`kelasId`),
    INDEX `Siswa_deviceId_idx`(`deviceId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ResetPerangkatLog` (
    `id` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `adminId` VARCHAR(191) NOT NULL,
    `oldDevice` VARCHAR(191) NULL,
    `alasan` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ResetPerangkatLog_siswaId_idx`(`siswaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MataPelajaran` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `kode` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `MataPelajaran_nama_key`(`nama`),
    UNIQUE INDEX `MataPelajaran_kode_key`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GuruMataPelajaran` (
    `id` VARCHAR(191) NOT NULL,
    `guruId` VARCHAR(191) NOT NULL,
    `mataPelajaranId` VARCHAR(191) NOT NULL,
    `kelasId` VARCHAR(191) NOT NULL,
    `jurusanId` VARCHAR(191) NULL,
    `kombinasiKey` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `GuruMataPelajaran_kombinasiKey_key`(`kombinasiKey`),
    INDEX `GuruMataPelajaran_guruId_idx`(`guruId`),
    INDEX `GuruMataPelajaran_mataPelajaranId_kelasId_idx`(`mataPelajaranId`, `kelasId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MataUjian` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `guruId` VARCHAR(191) NOT NULL,
    `mataPelajaranId` VARCHAR(191) NOT NULL,
    `kelasId` VARCHAR(191) NOT NULL,
    `jurusanId` VARCHAR(191) NULL,
    `status` ENUM('DRAFT', 'SIAP') NOT NULL DEFAULT 'DRAFT',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `MataUjian_guruId_idx`(`guruId`),
    INDEX `MataUjian_mataPelajaranId_kelasId_idx`(`mataPelajaranId`, `kelasId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Soal` (
    `id` VARCHAR(191) NOT NULL,
    `mataUjianId` VARCHAR(191) NOT NULL,
    `jenis` ENUM('PG', 'PGK', 'BENAR_SALAH') NOT NULL,
    `pertanyaan` LONGTEXT NOT NULL,
    `gambarUrl` VARCHAR(191) NULL,
    `urutan` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Soal_mataUjianId_idx`(`mataUjianId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PilihanJawaban` (
    `id` VARCHAR(191) NOT NULL,
    `soalId` VARCHAR(191) NOT NULL,
    `teks` LONGTEXT NOT NULL,
    `gambarUrl` VARCHAR(191) NULL,
    `isBenar` BOOLEAN NOT NULL DEFAULT false,
    `urutan` INTEGER NOT NULL DEFAULT 0,

    INDEX `PilihanJawaban_soalId_idx`(`soalId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PelaksanaanUjian` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `mataUjianId` VARCHAR(191) NOT NULL,
    `waktuMulai` DATETIME(3) NOT NULL,
    `waktuSelesai` DATETIME(3) NOT NULL,
    `durasiMenit` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `PelaksanaanUjian_waktuMulai_waktuSelesai_idx`(`waktuMulai`, `waktuSelesai`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `KodeUjian` (
    `id` VARCHAR(191) NOT NULL,
    `pelaksanaanUjianId` VARCHAR(191) NOT NULL,
    `kode` CHAR(6) NOT NULL,
    `status` ENUM('AKTIF', 'DIHAPUS', 'KEDALUWARSA') NOT NULL DEFAULT 'AKTIF',
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `KodeUjian_pelaksanaanUjianId_key`(`pelaksanaanUjianId`),
    UNIQUE INDEX `KodeUjian_kode_key`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PelaksanaanUjianKelas` (
    `id` VARCHAR(191) NOT NULL,
    `pelaksanaanUjianId` VARCHAR(191) NOT NULL,
    `kelasId` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `PelaksanaanUjianKelas_pelaksanaanUjianId_kelasId_key`(`pelaksanaanUjianId`, `kelasId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SoalSnapshot` (
    `id` VARCHAR(191) NOT NULL,
    `pelaksanaanUjianId` VARCHAR(191) NOT NULL,
    `soalAsliId` VARCHAR(191) NULL,
    `jenis` ENUM('PG', 'PGK', 'BENAR_SALAH') NOT NULL,
    `pertanyaan` LONGTEXT NOT NULL,
    `gambarUrl` VARCHAR(191) NULL,
    `urutanAsli` INTEGER NOT NULL DEFAULT 0,

    INDEX `SoalSnapshot_pelaksanaanUjianId_idx`(`pelaksanaanUjianId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PilihanJawabanSnapshot` (
    `id` VARCHAR(191) NOT NULL,
    `soalSnapshotId` VARCHAR(191) NOT NULL,
    `teks` LONGTEXT NOT NULL,
    `gambarUrl` VARCHAR(191) NULL,
    `isBenar` BOOLEAN NOT NULL DEFAULT false,
    `urutanAsli` INTEGER NOT NULL DEFAULT 0,

    INDEX `PilihanJawabanSnapshot_soalSnapshotId_idx`(`soalSnapshotId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SesiUjian` (
    `id` VARCHAR(191) NOT NULL,
    `pelaksanaanUjianId` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `deviceId` VARCHAR(191) NOT NULL,
    `status` ENUM('BELUM_MENGIKUTI', 'SEDANG_MENGERJAKAN', 'BELUM_SELESAI', 'SELESAI') NOT NULL DEFAULT 'SEDANG_MENGERJAKAN',
    `waktuMulai` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `batasAkhir` DATETIME(3) NOT NULL,
    `waktuSelesai` DATETIME(3) NULL,
    `urutanSoalJson` JSON NOT NULL,
    `urutanPilihanJson` JSON NOT NULL,
    `jumlahPelanggaran` INTEGER NOT NULL DEFAULT 0,
    `adaKendalaTeknis` BOOLEAN NOT NULL DEFAULT false,
    `keputusanAdmin` ENUM('MENUNGGU', 'DISETUJUI', 'DITOLAK') NULL,
    `alasanKeputusan` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `SesiUjian_status_idx`(`status`),
    INDEX `SesiUjian_pelaksanaanUjianId_status_idx`(`pelaksanaanUjianId`, `status`),
    UNIQUE INDEX `SesiUjian_pelaksanaanUjianId_siswaId_key`(`pelaksanaanUjianId`, `siswaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `JawabanSiswa` (
    `id` VARCHAR(191) NOT NULL,
    `sesiUjianId` VARCHAR(191) NOT NULL,
    `soalSnapshotId` VARCHAR(191) NOT NULL,
    `pilihanIdsJson` JSON NOT NULL,
    `raguRagu` BOOLEAN NOT NULL DEFAULT false,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `JawabanSiswa_sesiUjianId_soalSnapshotId_key`(`sesiUjianId`, `soalSnapshotId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RiwayatPelanggaran` (
    `id` VARCHAR(191) NOT NULL,
    `sesiUjianId` VARCHAR(191) NOT NULL,
    `jenis` ENUM('PINDAH_APLIKASI', 'BACKGROUND', 'SPLIT_SCREEN', 'LAINNYA') NOT NULL,
    `pelanggaranKe` INTEGER NOT NULL,
    `keterangan` TEXT NULL,
    `keputusanAdmin` ENUM('MENUNGGU', 'DISETUJUI', 'DITOLAK') NULL,
    `adminId` VARCHAR(191) NULL,
    `alasanKeputusan` TEXT NULL,
    `waktuKejadian` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `waktuKeputusan` DATETIME(3) NULL,

    INDEX `RiwayatPelanggaran_sesiUjianId_idx`(`sesiUjianId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PerpanjanganWaktuLog` (
    `id` VARCHAR(191) NOT NULL,
    `sesiUjianId` VARCHAR(191) NOT NULL,
    `adminId` VARCHAR(191) NOT NULL,
    `durasiMenit` INTEGER NOT NULL,
    `batasAkhirLama` DATETIME(3) NOT NULL,
    `batasAkhirBaru` DATETIME(3) NOT NULL,
    `alasan` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PerpanjanganWaktuLog_sesiUjianId_idx`(`sesiUjianId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `HasilUjian` (
    `id` VARCHAR(191) NOT NULL,
    `pelaksanaanUjianId` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `statusKehadiran` ENUM('HADIR', 'ALFA', 'SAKIT', 'IZIN') NOT NULL DEFAULT 'HADIR',
    `statusPengerjaan` ENUM('BELUM_MENGIKUTI', 'SEDANG_MENGERJAKAN', 'BELUM_SELESAI', 'SELESAI') NOT NULL DEFAULT 'BELUM_MENGIKUTI',
    `keteranganAdmin` TEXT NULL,
    `totalSkor` DECIMAL(10, 6) NULL,
    `skorMaksimal` INTEGER NULL,
    `nilaiAkhir` DECIMAL(8, 4) NULL,
    `detailSkorJson` JSON NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `HasilUjian_pelaksanaanUjianId_idx`(`pelaksanaanUjianId`),
    UNIQUE INDEX `HasilUjian_pelaksanaanUjianId_siswaId_key`(`pelaksanaanUjianId`, `siswaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Admin` ADD CONSTRAINT `Admin_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Guru` ADD CONSTRAINT `Guru_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Kelas` ADD CONSTRAINT `Kelas_jurusanId_fkey` FOREIGN KEY (`jurusanId`) REFERENCES `Jurusan`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Siswa` ADD CONSTRAINT `Siswa_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Siswa` ADD CONSTRAINT `Siswa_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ResetPerangkatLog` ADD CONSTRAINT `ResetPerangkatLog_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ResetPerangkatLog` ADD CONSTRAINT `ResetPerangkatLog_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `Admin`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GuruMataPelajaran` ADD CONSTRAINT `GuruMataPelajaran_guruId_fkey` FOREIGN KEY (`guruId`) REFERENCES `Guru`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GuruMataPelajaran` ADD CONSTRAINT `GuruMataPelajaran_mataPelajaranId_fkey` FOREIGN KEY (`mataPelajaranId`) REFERENCES `MataPelajaran`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GuruMataPelajaran` ADD CONSTRAINT `GuruMataPelajaran_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GuruMataPelajaran` ADD CONSTRAINT `GuruMataPelajaran_jurusanId_fkey` FOREIGN KEY (`jurusanId`) REFERENCES `Jurusan`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MataUjian` ADD CONSTRAINT `MataUjian_guruId_fkey` FOREIGN KEY (`guruId`) REFERENCES `Guru`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MataUjian` ADD CONSTRAINT `MataUjian_mataPelajaranId_fkey` FOREIGN KEY (`mataPelajaranId`) REFERENCES `MataPelajaran`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MataUjian` ADD CONSTRAINT `MataUjian_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MataUjian` ADD CONSTRAINT `MataUjian_jurusanId_fkey` FOREIGN KEY (`jurusanId`) REFERENCES `Jurusan`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Soal` ADD CONSTRAINT `Soal_mataUjianId_fkey` FOREIGN KEY (`mataUjianId`) REFERENCES `MataUjian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PilihanJawaban` ADD CONSTRAINT `PilihanJawaban_soalId_fkey` FOREIGN KEY (`soalId`) REFERENCES `Soal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PelaksanaanUjian` ADD CONSTRAINT `PelaksanaanUjian_mataUjianId_fkey` FOREIGN KEY (`mataUjianId`) REFERENCES `MataUjian`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `KodeUjian` ADD CONSTRAINT `KodeUjian_pelaksanaanUjianId_fkey` FOREIGN KEY (`pelaksanaanUjianId`) REFERENCES `PelaksanaanUjian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PelaksanaanUjianKelas` ADD CONSTRAINT `PelaksanaanUjianKelas_pelaksanaanUjianId_fkey` FOREIGN KEY (`pelaksanaanUjianId`) REFERENCES `PelaksanaanUjian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PelaksanaanUjianKelas` ADD CONSTRAINT `PelaksanaanUjianKelas_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SoalSnapshot` ADD CONSTRAINT `SoalSnapshot_pelaksanaanUjianId_fkey` FOREIGN KEY (`pelaksanaanUjianId`) REFERENCES `PelaksanaanUjian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PilihanJawabanSnapshot` ADD CONSTRAINT `PilihanJawabanSnapshot_soalSnapshotId_fkey` FOREIGN KEY (`soalSnapshotId`) REFERENCES `SoalSnapshot`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SesiUjian` ADD CONSTRAINT `SesiUjian_pelaksanaanUjianId_fkey` FOREIGN KEY (`pelaksanaanUjianId`) REFERENCES `PelaksanaanUjian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SesiUjian` ADD CONSTRAINT `SesiUjian_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JawabanSiswa` ADD CONSTRAINT `JawabanSiswa_sesiUjianId_fkey` FOREIGN KEY (`sesiUjianId`) REFERENCES `SesiUjian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JawabanSiswa` ADD CONSTRAINT `JawabanSiswa_soalSnapshotId_fkey` FOREIGN KEY (`soalSnapshotId`) REFERENCES `SoalSnapshot`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RiwayatPelanggaran` ADD CONSTRAINT `RiwayatPelanggaran_sesiUjianId_fkey` FOREIGN KEY (`sesiUjianId`) REFERENCES `SesiUjian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RiwayatPelanggaran` ADD CONSTRAINT `RiwayatPelanggaran_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `Admin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PerpanjanganWaktuLog` ADD CONSTRAINT `PerpanjanganWaktuLog_sesiUjianId_fkey` FOREIGN KEY (`sesiUjianId`) REFERENCES `SesiUjian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PerpanjanganWaktuLog` ADD CONSTRAINT `PerpanjanganWaktuLog_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `Admin`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HasilUjian` ADD CONSTRAINT `HasilUjian_pelaksanaanUjianId_fkey` FOREIGN KEY (`pelaksanaanUjianId`) REFERENCES `PelaksanaanUjian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `HasilUjian` ADD CONSTRAINT `HasilUjian_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
