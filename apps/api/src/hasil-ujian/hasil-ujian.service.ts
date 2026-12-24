import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  JenisSoal,
  StatusKehadiran,
  StatusPengerjaan,
} from '@prisma/client';
import * as ExcelJS from 'exceljs';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateKehadiranDto } from './dto/hasil-ujian.dto';

export interface DetailSkorItem {
  soalSnapshotId: string;
  jenis: JenisSoal;
  skor: number;
  skorMaksimal: number;
  benarDipilih?: number;
  salahDipilih?: number;
  totalKunci?: number;
  totalPengecoh?: number;
}

@Injectable()
export class HasilUjianService {
  constructor(private readonly prisma: PrismaService) {}

  private formatNilaiDisplay(nilai: number | null): string {
    if (nilai === null || Number.isNaN(nilai)) return '-';
    return nilai.toFixed(2).replace('.', ',');
  }

  /**
   * Hitung skor 1 butir soal snapshot dengan skor maksimal M = 1.
   * - PG & BENAR_SALAH: benar = 1, salah/kosong = 0
   * - PGK: max(0, (B/K - S/P) * 1) dengan presisi internal penuh
   */
  private hitungSkorButir(
    jenis: JenisSoal,
    pilihanSnapshot: { id: string; isBenar: boolean }[],
    pilihanDipilihIds: string[],
  ): DetailSkorItem & { skor: number } {
    if (!pilihanDipilihIds || pilihanDipilihIds.length === 0) {
      return {
        soalSnapshotId: '',
        jenis,
        skor: 0,
        skorMaksimal: 1,
      };
    }

    const chosenSet = new Set(pilihanDipilihIds);

    if (jenis === JenisSoal.PG || jenis === JenisSoal.BENAR_SALAH) {
      const kunci = pilihanSnapshot.find((p) => p.isBenar);
      const isBenar = kunci ? chosenSet.size === 1 && chosenSet.has(kunci.id) : false;
      return {
        soalSnapshotId: '',
        jenis,
        skor: isBenar ? 1 : 0,
        skorMaksimal: 1,
      };
    }

    // PGK
    const totalKunci = pilihanSnapshot.filter((p) => p.isBenar).length;
    const totalPengecoh = pilihanSnapshot.filter((p) => !p.isBenar).length;

    let B = 0;
    let S = 0;
    for (const p of pilihanSnapshot) {
      if (chosenSet.has(p.id)) {
        if (p.isBenar) B++;
        else S++;
      }
    }

    const rawScore =
      totalKunci > 0 && totalPengecoh > 0 ? B / totalKunci - S / totalPengecoh : 0;
    const skor = Math.max(0, rawScore * 1);

    return {
      soalSnapshotId: '',
      jenis,
      skor,
      skorMaksimal: 1,
      benarDipilih: B,
      salahDipilih: S,
      totalKunci,
      totalPengecoh,
    };
  }

  // =========================
  // 1. HITUNG / REKALKULASI NILAI OTOMATIS
  // =========================
  async hitungNilaiPelaksanaan(pelaksanaanUjianId: string) {
    const pelaksanaan = await this.prisma.pelaksanaanUjian.findUnique({
      where: { id: pelaksanaanUjianId },
      include: {
        kelasPeserta: {
          include: {
            kelas: {
              include: {
                siswa: { select: { id: true, nis: true } },
              },
            },
          },
        },
        soalSnapshot: {
          include: {
            pilihan: { select: { id: true, isBenar: true } },
          },
        },
        sesiUjian: {
          include: {
            jawabanSiswa: true,
          },
        },
      },
    });

    if (!pelaksanaan) {
      throw new NotFoundException('Pelaksanaan ujian tidak ditemukan.');
    }

    const skorMaksimalTotal = pelaksanaan.soalSnapshot.length;
    if (skorMaksimalTotal === 0) {
      throw new BadRequestException(
        'Pelaksanaan ujian belum memiliki snapshot soal untuk dinilai.',
      );
    }

    const sesiBySiswa = new Map(
      pelaksanaan.sesiUjian.map((s) => [s.siswaId, s]),
    );

    const allSiswaIds = Array.from(
      new Set(
        pelaksanaan.kelasPeserta.flatMap((kp) =>
          kp.kelas.siswa.map((s) => s.id),
        ),
      ),
    );

    let jumlahDiproses = 0;

    for (const siswaId of allSiswaIds) {
      const sesi = sesiBySiswa.get(siswaId);

      // Status pengerjaan TIDAK BOLEH diubah oleh proses hitung nilai (SSOT 7.6)
      const statusPengerjaan: StatusPengerjaan = sesi
        ? sesi.status
        : StatusPengerjaan.BELUM_MENGIKUTI;

      const jawabanMap = new Map(
        (sesi?.jawabanSiswa ?? []).map((j) => [
          j.soalSnapshotId,
          (j.pilihanIdsJson as string[]) || [],
        ]),
      );

      let totalSkor = 0;
      const detailSkor: DetailSkorItem[] = [];

      for (const soal of pelaksanaan.soalSnapshot) {
        const chosen = jawabanMap.get(soal.id) ?? [];
        const hasilButir = this.hitungSkorButir(soal.jenis, soal.pilihan, chosen);
        hasilButir.soalSnapshotId = soal.id;
        totalSkor += hasilButir.skor;
        detailSkor.push(hasilButir);
      }

      const nilaiAkhir =
        skorMaksimalTotal > 0 ? (totalSkor / skorMaksimalTotal) * 100 : 0;

      // Simpan hasil; pertahankan statusKehadiran & keteranganAdmin jika sudah ada
      await this.prisma.hasilUjian.upsert({
        where: {
          pelaksanaanUjianId_siswaId: {
            pelaksanaanUjianId: pelaksanaan.id,
            siswaId,
          },
        },
        update: {
          statusPengerjaan,
          totalSkor: totalSkor.toFixed(6),
          skorMaksimal: skorMaksimalTotal,
          nilaiAkhir: nilaiAkhir.toFixed(4),
          detailSkorJson: detailSkor as unknown as object,
        },
        create: {
          pelaksanaanUjianId: pelaksanaan.id,
          siswaId,
          statusKehadiran: StatusKehadiran.HADIR,
          statusPengerjaan,
          totalSkor: totalSkor.toFixed(6),
          skorMaksimal: skorMaksimalTotal,
          nilaiAkhir: nilaiAkhir.toFixed(4),
          detailSkorJson: detailSkor as unknown as object,
        },
      });

      jumlahDiproses++;
    }

    return {
      message: 'Perhitungan nilai otomatis selesai.',
      pelaksanaanUjianId: pelaksanaan.id,
      jumlahSiswaDiproses: jumlahDiproses,
      skorMaksimal: skorMaksimalTotal,
    };
  }

  // =========================
  // 2. AMBIL HASIL UJIAN DIKELOMPOKKAN PER KELAS
  // =========================
  async getHasilPerKelas(pelaksanaanUjianId: string) {
    const pelaksanaan = await this.prisma.pelaksanaanUjian.findUnique({
      where: { id: pelaksanaanUjianId },
      include: {
        mataUjian: {
          include: { mataPelajaran: { select: { nama: true } } },
        },
        kelasPeserta: {
          include: {
            kelas: {
              include: {
                siswa: {
                  include: { user: { select: { nama: true, username: true } } },
                  orderBy: { user: { nama: 'asc' } },
                },
              },
            },
          },
        },
        sesiUjian: { select: { siswaId: true, status: true } },
        hasilUjian: true,
      },
    });

    if (!pelaksanaan) {
      throw new NotFoundException('Pelaksanaan ujian tidak ditemukan.');
    }

    const hasilBySiswa = new Map(
      pelaksanaan.hasilUjian.map((h) => [h.siswaId, h]),
    );
    const sesiBySiswa = new Map(
      pelaksanaan.sesiUjian.map((s) => [s.siswaId, s]),
    );

    const tabelKelas = pelaksanaan.kelasPeserta.map((kp) => {
      const kelas = kp.kelas;
      const rows = kelas.siswa.map((siswa) => {
        const hasil = hasilBySiswa.get(siswa.id);
        const sesi = sesiBySiswa.get(siswa.id);

        const nilaiNum =
          hasil?.nilaiAkhir !== null && hasil?.nilaiAkhir !== undefined
            ? Number(hasil.nilaiAkhir)
            : null;

        return {
          siswaId: siswa.id,
          nis: siswa.nis ?? '-',
          namaSiswa: siswa.user.nama,
          statusKehadiran: hasil?.statusKehadiran ?? StatusKehadiran.HADIR,
          keteranganAdmin: hasil?.keteranganAdmin ?? null,
          statusPengerjaan:
            hasil?.statusPengerjaan ??
            sesi?.status ??
            StatusPengerjaan.BELUM_MENGIKUTI,
          totalSkor:
            hasil?.totalSkor !== null && hasil?.totalSkor !== undefined
              ? Number(hasil.totalSkor)
              : null,
          skorMaksimal: hasil?.skorMaksimal ?? null,
          nilaiAkhir: nilaiNum,
          nilaiDisplay: this.formatNilaiDisplay(nilaiNum),
        };
      });

      return {
        kelasId: kelas.id,
        namaKelas: kelas.nama,
        judulTabel: `${kelas.nama} — ${pelaksanaan.nama}`,
        totalSiswa: rows.length,
        siswa: rows,
      };
    });

    return {
      pelaksanaanUjianId: pelaksanaan.id,
      namaUjian: pelaksanaan.nama,
      namaMataPelajaran: pelaksanaan.mataUjian.mataPelajaran.nama,
      kelas: tabelKelas,
    };
  }

  // =========================
  // 3. PERBARUI STATUS KEHADIRAN & KETERANGAN ADMIN
  // =========================
  async updateKehadiran(
    pelaksanaanUjianId: string,
    siswaId: string,
    dto: UpdateKehadiranDto,
  ) {
    const pelaksanaan = await this.prisma.pelaksanaanUjian.findUnique({
      where: { id: pelaksanaanUjianId },
      select: { id: true },
    });
    if (!pelaksanaan) {
      throw new NotFoundException('Pelaksanaan ujian tidak ditemukan.');
    }

    const siswa = await this.prisma.siswa.findUnique({
      where: { id: siswaId },
      select: { id: true },
    });
    if (!siswa) {
      throw new NotFoundException('Siswa tidak ditemukan.');
    }

    const sesi = await this.prisma.sesiUjian.findUnique({
      where: {
        pelaksanaanUjianId_siswaId: { pelaksanaanUjianId, siswaId },
      },
      select: { status: true },
    });

    const updated = await this.prisma.hasilUjian.upsert({
      where: {
        pelaksanaanUjianId_siswaId: { pelaksanaanUjianId, siswaId },
      },
      update: {
        statusKehadiran: dto.statusKehadiran,
        keteranganAdmin:
          dto.keteranganAdmin !== undefined ? dto.keteranganAdmin : undefined,
      },
      create: {
        pelaksanaanUjianId,
        siswaId,
        statusKehadiran: dto.statusKehadiran,
        statusPengerjaan: sesi?.status ?? StatusPengerjaan.BELUM_MENGIKUTI,
        keteranganAdmin: dto.keteranganAdmin ?? null,
      },
    });

    return {
      message: 'Status kehadiran berhasil diperbarui.',
      pelaksanaanUjianId: updated.pelaksanaanUjianId,
      siswaId: updated.siswaId,
      statusKehadiran: updated.statusKehadiran,
      statusPengerjaan: updated.statusPengerjaan,
      keteranganAdmin: updated.keteranganAdmin,
    };
  }

  // =========================
  // 4. EKSPOR .XLSX SATU TABEL KELAS
  // =========================
  async exportKelasToExcel(pelaksanaanUjianId: string, kelasId: string) {
    const rekap = await this.getHasilPerKelas(pelaksanaanUjianId);
    const dataKelas = rekap.kelas.find((k) => k.kelasId === kelasId);

    if (!dataKelas) {
      throw new NotFoundException(
        'Kelas tidak terdaftar sebagai peserta pada pelaksanaan ujian ini.',
      );
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(dataKelas.namaKelas.slice(0, 31));

    // Judul tabel
    sheet.addRow([dataKelas.judulTabel]);
    sheet.mergeCells('A1:E1');
    sheet.getRow(1).font = { bold: true, size: 14 };
    sheet.addRow([]);

    // Header kolom sesuai SSOT 8.4
    const headerRow = sheet.addRow([
      'NIS/NISN',
      'Nama Siswa',
      'Status Kehadiran',
      'Status Pengerjaan',
      'Nilai Ujian',
    ]);
    headerRow.font = { bold: true };

    for (const s of dataKelas.siswa) {
      sheet.addRow([
        s.nis,
        s.namaSiswa,
        s.statusKehadiran,
        s.statusPengerjaan,
        s.nilaiDisplay,
      ]);
    }

    sheet.columns = [
      { width: 18 },
      { width: 32 },
      { width: 20 },
      { width: 22 },
      { width: 14 },
    ];

    const buffer = await workbook.xlsx.writeBuffer();
    const safeFilename = `${dataKelas.namaKelas}-${rekap.namaUjian}`
      .replace(/[^a-zA-Z0-9-_ ]/g, '')
      .trim()
      .replace(/\s+/g, '_');

    return {
      filename: `Hasil_${safeFilename}.xlsx`,
      buffer: Buffer.from(buffer),
    };
  }
}