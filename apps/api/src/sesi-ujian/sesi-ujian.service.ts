import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  KeputusanAdmin,
  StatusKode,
  StatusPengerjaan,
} from '@prisma/client';
import { HasilUjianService } from '../hasil-ujian/hasil-ujian.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  LaporKendalaTeknisDto,
  LaporPelanggaranDto,
  MulaiSesiDto,
  SimpanJawabanDto,
} from './dto/sesi-ujian.dto';

@Injectable()
export class SesiUjianService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hasilUjianService: HasilUjianService,
  ) {}

  // Fisher-Yates shuffle
  private shuffleArray<T>(items: T[]): T[] {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  private async ensureSesiMilikSiswaDanDeviceCocok(
    sesiId: string,
    userId: string,
    deviceIdHeader?: string | null,
  ) {
    const siswa = await this.prisma.siswa.findUnique({ where: { userId } });
    if (!siswa) {
      throw new ForbiddenException('Profil siswa tidak ditemukan.');
    }

    const sesi = await this.prisma.sesiUjian.findUnique({
      where: { id: sesiId },
      include: {
        pelaksanaanUjian: {
          include: {
            mataUjian: {
              include: { mataPelajaran: { select: { nama: true } } },
            },
          },
        },
      },
    });

    if (!sesi) {
      throw new NotFoundException('Sesi ujian tidak ditemukan.');
    }
    if (sesi.siswaId !== siswa.id) {
      throw new ForbiddenException('Sesi ujian ini bukan milik Anda.');
    }
    if (deviceIdHeader && sesi.deviceId !== deviceIdHeader) {
      throw new ForbiddenException(
        'Perangkat tidak sesuai dengan perangkat yang terikat pada sesi ini.',
      );
    }

    // Jika waktu server melewati batasAkhir dan status masih SEDANG_MENGERJAKAN -> otomatis SELESAI
    const now = new Date();
    if (
      sesi.status === StatusPengerjaan.SEDANG_MENGERJAKAN &&
      now >= sesi.batasAkhir
    ) {
      const updated = await this.prisma.sesiUjian.update({
        where: { id: sesi.id },
        data: {
          status: StatusPengerjaan.SELESAI,
          waktuSelesai: sesi.batasAkhir,
        },
        include: {
          pelaksanaanUjian: {
            include: {
              mataUjian: {
                include: { mataPelajaran: { select: { nama: true } } },
              },
            },
          },
        },
      });
      return { sesi: updated, siswa, expired: true };
    }

    return { sesi, siswa, expired: false };
  }

  // =========================
  // 1. MULAI / LANJUTKAN SESI UJIAN
  // =========================
  async mulaiSesi(userId: string, dto: MulaiSesiDto) {
    const siswa = await this.prisma.siswa.findUnique({
      where: { userId },
      include: { kelas: true },
    });
    if (!siswa) {
      throw new ForbiddenException('Profil siswa tidak ditemukan.');
    }

    // Validasi device binding siswa
    if (siswa.deviceId && siswa.deviceId !== dto.deviceId) {
      throw new ForbiddenException(
        'Perangkat tidak sesuai dengan akun yang terikat. Hubungi Admin untuk reset perangkat.',
      );
    }

    const kodeRecord = await this.prisma.kodeUjian.findUnique({
      where: { kode: dto.kode },
      include: {
        pelaksanaanUjian: {
          include: {
            kelasPeserta: { select: { kelasId: true } },
            soalSnapshot: {
              include: {
                pilihan: { orderBy: { urutanAsli: 'asc' } },
              },
              orderBy: { urutanAsli: 'asc' },
            },
          },
        },
      },
    });

    if (!kodeRecord) {
      throw new NotFoundException('Kode ujian tidak ditemukan.');
    }

    const pu = kodeRecord.pelaksanaanUjian;

    const isKelasTerdaftar = pu.kelasPeserta.some(
      (kp) => kp.kelasId === siswa.kelasId,
    );
    if (!isKelasTerdaftar) {
      throw new ForbiddenException(
        `Kelas Anda (${siswa.kelas.nama}) tidak terdaftar pada pelaksanaan ujian ini.`,
      );
    }

    // Cek apakah siswa sudah punya sesi pada pelaksanaan ini
    const existingSesi = await this.prisma.sesiUjian.findUnique({
      where: {
        pelaksanaanUjianId_siswaId: {
          pelaksanaanUjianId: pu.id,
          siswaId: siswa.id,
        },
      },
    });

    const now = new Date();

    if (existingSesi) {
      if (existingSesi.deviceId !== dto.deviceId) {
        throw new ForbiddenException(
          'Perangkat tidak sesuai dengan perangkat awal sesi ujian.',
        );
      }

      if (
        existingSesi.status === StatusPengerjaan.SEDANG_MENGERJAKAN &&
        now >= existingSesi.batasAkhir
      ) {
        await this.prisma.sesiUjian.update({
          where: { id: existingSesi.id },
          data: {
            status: StatusPengerjaan.SELESAI,
            waktuSelesai: existingSesi.batasAkhir,
          },
        });
        throw new BadRequestException('Waktu ujian Anda telah berakhir.');
      }

      if (existingSesi.status === StatusPengerjaan.SELESAI) {
        throw new BadRequestException('Anda sudah menyelesaikan ujian ini.');
      }

      if (existingSesi.status === StatusPengerjaan.BELUM_SELESAI) {
        throw new ForbiddenException(
          'Sesi ujian Anda sedang terkunci (BELUM_SELESAI). Silakan hubungi Admin untuk persetujuan melanjutkan.',
        );
      }

      // Sesi aktif tetap boleh dilanjutkan meskipun kode dihapus manual (SSOT 7.1)
      return this.getDetailSesiForSiswa(existingSesi.id, userId, dto.deviceId);
    }

    // Jika belum punya sesi -> validasi kode aktif & jadwal
    if (kodeRecord.status === StatusKode.DIHAPUS) {
      throw new BadRequestException(
        'Kode ujian sudah dihapus oleh Admin dan tidak dapat digunakan untuk memulai sesi baru.',
      );
    }
    if (now < pu.waktuMulai) {
      throw new BadRequestException('Ujian belum dimulai.');
    }
    if (now > pu.waktuSelesai) {
      throw new BadRequestException('Waktu pelaksanaan ujian telah berakhir.');
    }
    if (pu.soalSnapshot.length === 0) {
      throw new BadRequestException(
        'Pelaksanaan ujian belum memiliki snapshot soal.',
      );
    }

    // Hitung batas akhir: min(waktuMulaiSesi + durasiMenit, waktuSelesaiPelaksanaan)
    const batasDurasi = new Date(now.getTime() + pu.durasiMenit * 60 * 1000);
    const batasAkhir =
      batasDurasi < pu.waktuSelesai ? batasDurasi : pu.waktuSelesai;

    // Pengacakan 1x dan stabil: urutan soal & urutan pilihan PG/PGK (BENAR_SALAH tidak diacak)
    const soalAcak = this.shuffleArray(pu.soalSnapshot);
    const urutanSoalJson = soalAcak.map((s) => s.id);
    const urutanPilihanJson: Record<string, string[]> = {};

    for (const s of soalAcak) {
      if (s.jenis === 'BENAR_SALAH') {
        urutanPilihanJson[s.id] = s.pilihan.map((p) => p.id);
      } else {
        urutanPilihanJson[s.id] = this.shuffleArray(s.pilihan).map((p) => p.id);
      }
    }

    const created = await this.prisma.sesiUjian.create({
      data: {
        pelaksanaanUjianId: pu.id,
        siswaId: siswa.id,
        deviceId: dto.deviceId,
        status: StatusPengerjaan.SEDANG_MENGERJAKAN,
        waktuMulai: now,
        batasAkhir,
        urutanSoalJson,
        urutanPilihanJson,
      },
    });

    return this.getDetailSesiForSiswa(created.id, userId, dto.deviceId);
  }

  // =========================
  // 2. AMBIL SOAL & STATE SESI (TANPA KUNCI JAWABAN)
  // =========================
  async getDetailSesiForSiswa(
    sesiId: string,
    userId: string,
    deviceIdHeader?: string | null,
  ) {
    const { sesi } = await this.ensureSesiMilikSiswaDanDeviceCocok(
      sesiId,
      userId,
      deviceIdHeader,
    );

    const [soalList, jawabanList] = await Promise.all([
      this.prisma.soalSnapshot.findMany({
        where: { pelaksanaanUjianId: sesi.pelaksanaanUjianId },
        include: {
          pilihan: {
            select: {
              id: true,
              teks: true,
              gambarUrl: true,
              urutanAsli: true,
              // isBenar SENGAJA tidak dikirim ke aplikasi siswa (SSOT 7.5)
            },
          },
        },
      }),
      this.prisma.jawabanSiswa.findMany({
        where: { sesiUjianId: sesi.id },
      }),
    ]);

    const soalMap = new Map(soalList.map((s) => [s.id, s]));
    const jawabanMap = new Map(jawabanList.map((j) => [j.soalSnapshotId, j]));

    const urutanSoal = (sesi.urutanSoalJson as string[]) || [];
    const urutanPilihan =
      (sesi.urutanPilihanJson as Record<string, string[]>) || {};

    const soalTerurut = urutanSoal
      .map((soalId, index) => {
        const s = soalMap.get(soalId);
        if (!s) return null;

        const pilihanMap = new Map(s.pilihan.map((p) => [p.id, p]));
        const orderPilihan = urutanPilihan[soalId] || s.pilihan.map((p) => p.id);
        const pilihanTerurut = orderPilihan
          .map((pid) => pilihanMap.get(pid))
          .filter(Boolean);

        const jawaban = jawabanMap.get(soalId);

        return {
          nomor: index + 1,
          id: s.id,
          jenis: s.jenis,
          pertanyaan: s.pertanyaan,
          gambarUrl: s.gambarUrl,
          pilihan: pilihanTerurut,
          jawabanTersimpan: (jawaban?.pilihanIdsJson as string[]) || [],
          raguRagu: jawaban?.raguRagu ?? false,
        };
      })
      .filter(Boolean);

    const now = new Date();
    const sisaDetik = Math.max(
      0,
      Math.floor((sesi.batasAkhir.getTime() - now.getTime()) / 1000),
    );

    return {
      sesiId: sesi.id,
      namaUjian: sesi.pelaksanaanUjian.nama,
      namaMataPelajaran: sesi.pelaksanaanUjian.mataUjian.mataPelajaran.nama,
      status: sesi.status,
      waktuMulai: sesi.waktuMulai,
      batasAkhir: sesi.batasAkhir,
      waktuServerSekarang: now,
      sisaDetik,
      jumlahPelanggaran: sesi.jumlahPelanggaran,
      adaKendalaTeknis: sesi.adaKendalaTeknis,
      totalSoal: soalTerurut.length,
      soal: soalTerurut,
    };
  }

  // =========================
  // 3. AUTOSAVE JAWABAN & RAGU-RAGU
  // =========================
  async simpanJawaban(
    sesiId: string,
    userId: string,
    dto: SimpanJawabanDto,
    deviceIdHeader?: string | null,
  ) {
    const { sesi, expired } = await this.ensureSesiMilikSiswaDanDeviceCocok(
      sesiId,
      userId,
      deviceIdHeader,
    );

    if (expired) {
      throw new BadRequestException(
        'Waktu ujian telah habis. Jawaban baru tidak dapat disimpan.',
      );
    }
    if (sesi.status !== StatusPengerjaan.SEDANG_MENGERJAKAN) {
      throw new ForbiddenException(
        `Tidak dapat menyimpan jawaban pada sesi berstatus ${sesi.status}.`,
      );
    }

    const soal = await this.prisma.soalSnapshot.findFirst({
      where: {
        id: dto.soalSnapshotId,
        pelaksanaanUjianId: sesi.pelaksanaanUjianId,
      },
      include: { pilihan: { select: { id: true } } },
    });

    if (!soal) {
      throw new NotFoundException('Soal tidak ditemukan pada sesi ujian ini.');
    }

    const validPilihanIds = new Set(soal.pilihan.map((p) => p.id));
    const uniquePilihanIds = Array.from(new Set(dto.pilihanIds));
    for (const pid of uniquePilihanIds) {
      if (!validPilihanIds.has(pid)) {
        throw new BadRequestException('Pilihan jawaban tidak valid untuk soal ini.');
      }
    }

    if (
      (soal.jenis === 'PG' || soal.jenis === 'BENAR_SALAH') &&
      uniquePilihanIds.length > 1
    ) {
      throw new BadRequestException(
        `Soal ${soal.jenis} hanya boleh memilih maksimal 1 jawaban.`,
      );
    }

    const saved = await this.prisma.jawabanSiswa.upsert({
      where: {
        sesiUjianId_soalSnapshotId: {
          sesiUjianId: sesi.id,
          soalSnapshotId: soal.id,
        },
      },
      update: {
        pilihanIdsJson: uniquePilihanIds,
        raguRagu: dto.raguRagu ?? false,
      },
      create: {
        sesiUjianId: sesi.id,
        soalSnapshotId: soal.id,
        pilihanIdsJson: uniquePilihanIds,
        raguRagu: dto.raguRagu ?? false,
      },
    });

    return {
      message: 'Jawaban tersimpan.',
      soalSnapshotId: saved.soalSnapshotId,
      pilihanIds: saved.pilihanIdsJson,
      raguRagu: saved.raguRagu,
      updatedAt: saved.updatedAt,
    };
  }

  // =========================
  // 4. LAPOR PELANGGARAN
  // Pelanggaran ke-1: peringatan
  // Pelanggaran ke-2: kunci sesi (BELUM_SELESAI), menunggu Admin
  // =========================
  async laporPelanggaran(
    sesiId: string,
    userId: string,
    dto: LaporPelanggaranDto,
    deviceIdHeader?: string | null,
  ) {
    const { sesi, expired } = await this.ensureSesiMilikSiswaDanDeviceCocok(
      sesiId,
      userId,
      deviceIdHeader,
    );

    if (expired || sesi.status !== StatusPengerjaan.SEDANG_MENGERJAKAN) {
      return {
        status: sesi.status,
        jumlahPelanggaran: sesi.jumlahPelanggaran,
        terkunci: sesi.status === StatusPengerjaan.BELUM_SELESAI,
        message: 'Sesi sudah tidak aktif.',
      };
    }

    const pelanggaranKe = sesi.jumlahPelanggaran + 1;
    const isTerkunci = pelanggaranKe >= 2;

    await this.prisma.$transaction(async (tx) => {
      await tx.riwayatPelanggaran.create({
        data: {
          sesiUjianId: sesi.id,
          jenis: dto.jenis,
          pelanggaranKe,
          keterangan: dto.keterangan || null,
          keputusanAdmin: isTerkunci ? KeputusanAdmin.MENUNGGU : null,
        },
      });

      await tx.sesiUjian.update({
        where: { id: sesi.id },
        data: {
          jumlahPelanggaran: pelanggaranKe,
          ...(isTerkunci
            ? {
                status: StatusPengerjaan.BELUM_SELESAI,
                keputusanAdmin: KeputusanAdmin.MENUNGGU,
              }
            : {}),
        },
      });
    });

    return {
      pelanggaranKe,
      terkunci: isTerkunci,
      status: isTerkunci
        ? StatusPengerjaan.BELUM_SELESAI
        : StatusPengerjaan.SEDANG_MENGERJAKAN,
      message: isTerkunci
        ? 'Pelanggaran kedua terdeteksi. Sesi ujian dikunci dan menunggu keputusan Admin.'
        : 'Peringatan: pelanggaran pertama tercatat. Pelanggaran berikutnya akan mengunci sesi ujian.',
    };
  }

  // =========================
  // 5. LAPOR KENDALA TEKNIS
  // =========================
  async laporKendalaTeknis(
    sesiId: string,
    userId: string,
    dto: LaporKendalaTeknisDto,
    deviceIdHeader?: string | null,
  ) {
    const { sesi, expired } = await this.ensureSesiMilikSiswaDanDeviceCocok(
      sesiId,
      userId,
      deviceIdHeader,
    );

    if (expired || sesi.status !== StatusPengerjaan.SEDANG_MENGERJAKAN) {
      return {
        status: sesi.status,
        message: 'Sesi sudah tidak aktif.',
      };
    }

    await this.prisma.sesiUjian.update({
      where: { id: sesi.id },
      data: {
        status: StatusPengerjaan.BELUM_SELESAI,
        adaKendalaTeknis: true,
        keputusanAdmin: KeputusanAdmin.MENUNGGU,
        alasanKeputusan: dto.keterangan || null,
      },
    });

    return {
      status: StatusPengerjaan.BELUM_SELESAI,
      adaKendalaTeknis: true,
      message:
        'Kendala teknis tercatat. Sesi ujian menunggu persetujuan Admin untuk dilanjutkan.',
    };
  }

  // =========================
  // 6. SELESAIKAN UJIAN
  // =========================
  async selesaikanSesi(
    sesiId: string,
    userId: string,
    deviceIdHeader?: string | null,
  ) {
    const { sesi, expired } = await this.ensureSesiMilikSiswaDanDeviceCocok(
      sesiId,
      userId,
      deviceIdHeader,
    );

    if (expired || sesi.status === StatusPengerjaan.SELESAI) {
      await this.hasilUjianService.hitungNilaiPelaksanaan(
        sesi.pelaksanaanUjianId,
      );
      return {
        sesiId: sesi.id,
        status: StatusPengerjaan.SELESAI,
        waktuSelesai: sesi.waktuSelesai ?? sesi.batasAkhir,
        message: 'Ujian telah selesai.',
      };
    }

    if (sesi.status !== StatusPengerjaan.SEDANG_MENGERJAKAN) {
      throw new ForbiddenException(
        `Tidak dapat menyelesaikan sesi berstatus ${sesi.status}.`,
      );
    }

    const updated = await this.prisma.sesiUjian.update({
      where: { id: sesi.id },
      data: {
        status: StatusPengerjaan.SELESAI,
        waktuSelesai: new Date(),
      },
    });

    await this.hasilUjianService.hitungNilaiPelaksanaan(
      sesi.pelaksanaanUjianId,
    );

    return {
      sesiId: updated.id,
      status: updated.status,
      waktuSelesai: updated.waktuSelesai,
      message: 'Ujian berhasil diselesaikan.',
    };
  }
}