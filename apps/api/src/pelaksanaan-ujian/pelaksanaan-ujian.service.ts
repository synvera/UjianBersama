import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StatusKode } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePelaksanaanUjianDto,
  ValidasiKodeUjianDto,
} from './dto/pelaksanaan-ujian.dto';

@Injectable()
export class PelaksanaanUjianService {
  constructor(private readonly prisma: PrismaService) {}

  // =========================
  // HELPER: GENERATE KODE 6 DIGIT UNIK
  // =========================
  private async generateUniqueKode(): Promise<string> {
    for (let attempt = 0; attempt < 20; attempt++) {
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const kode = String(randomNum);
      const existing = await this.prisma.kodeUjian.findUnique({
        where: { kode },
        select: { id: true },
      });
      if (!existing) return kode;
    }
    throw new BadRequestException(
      'Gagal membuat kode ujian unik. Silakan coba kembali.',
    );
  }

  private computeKodeStatus(
    waktuMulai: Date,
    waktuSelesai: Date,
    status: StatusKode,
  ): string {
    if (status === StatusKode.DIHAPUS) return 'DIHAPUS';
    const now = new Date();
    if (now < waktuMulai) return 'BELUM_AKTIF';
    if (now > waktuSelesai) return 'KEDALUWARSA';
    return 'AKTIF';
  }

  // =========================
  // ADMIN: BUAT PELAKSANAAN UJIAN + SNAPSHOT + KODE 6 DIGIT
  // =========================
  async create(dto: CreatePelaksanaanUjianDto) {
    const waktuMulai = new Date(dto.waktuMulai);
    const waktuSelesai = new Date(dto.waktuSelesai);

    if (waktuSelesai <= waktuMulai) {
      throw new BadRequestException(
        'Waktu selesai harus lebih akhir dari waktu mulai.',
      );
    }

    const uniqueKelasIds = Array.from(new Set(dto.kelasIds));
    const kelasList = await this.prisma.kelas.findMany({
      where: { id: { in: uniqueKelasIds } },
      select: { id: true, nama: true },
    });
    if (kelasList.length !== uniqueKelasIds.length) {
      throw new NotFoundException(
        'Satu atau lebih kelas peserta tidak ditemukan.',
      );
    }

    const mataUjian = await this.prisma.mataUjian.findUnique({
      where: { id: dto.mataUjianId },
      include: {
        mataPelajaran: { select: { id: true, nama: true, kode: true } },
        guru: { select: { id: true, user: { select: { nama: true } } } },
        kelas: { select: { id: true, nama: true } },
        soal: {
          include: {
            pilihan: { orderBy: { urutan: 'asc' } },
          },
          orderBy: [{ urutan: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!mataUjian) {
      throw new NotFoundException('Mata ujian tidak ditemukan.');
    }

    if (mataUjian.soal.length < 1) {
      throw new BadRequestException(
        'Mata ujian belum memiliki soal. Minimal harus ada 1 soal untuk membuat Pelaksanaan Ujian.',
      );
    }

    const kode = await this.generateUniqueKode();

    const pelaksanaan = await this.prisma.$transaction(async (tx) => {
      // 1. Buat PelaksanaanUjian
      const created = await tx.pelaksanaanUjian.create({
        data: {
          nama: dto.nama,
          mataUjianId: mataUjian.id,
          waktuMulai,
          waktuSelesai,
          durasiMenit: dto.durasiMenit,
        },
      });

      // 2. Hubungkan multi-select Kelas Peserta
      await tx.pelaksanaanUjianKelas.createMany({
        data: uniqueKelasIds.map((kelasId) => ({
          pelaksanaanUjianId: created.id,
          kelasId,
        })),
      });

      // 3. Buat 1 Kode Ujian 6 digit bersama
      const kodeUjian = await tx.kodeUjian.create({
        data: {
          pelaksanaanUjianId: created.id,
          kode,
          status: StatusKode.AKTIF,
        },
      });

      // 4. Snapshot otomatis SELURUH soal & pilihan jawaban
      for (const soal of mataUjian.soal) {
        const soalSnap = await tx.soalSnapshot.create({
          data: {
            pelaksanaanUjianId: created.id,
            soalAsliId: soal.id,
            jenis: soal.jenis,
            pertanyaan: soal.pertanyaan,
            gambarUrl: soal.gambarUrl,
            gambarPosisi: soal.gambarPosisi,
            urutanAsli: soal.urutan,
          },
        });

        await tx.pilihanJawabanSnapshot.createMany({
          data: soal.pilihan.map((p) => ({
            soalSnapshotId: soalSnap.id,
            teks: p.teks,
            gambarUrl: p.gambarUrl,
            isBenar: p.isBenar,
            urutanAsli: p.urutan,
          })),
        });
      }

      return { created, kodeUjian };
    });

    return {
      id: pelaksanaan.created.id,
      nama: pelaksanaan.created.nama,
      mataUjian: {
        id: mataUjian.id,
        nama: mataUjian.nama,
        mataPelajaran: mataUjian.mataPelajaran,
        guru: mataUjian.guru.user,
        kelasAsal: mataUjian.kelas,
      },
      kelasPeserta: kelasList,
      jumlahSoalSnapshot: mataUjian.soal.length,
      waktuMulai: pelaksanaan.created.waktuMulai,
      waktuSelesai: pelaksanaan.created.waktuSelesai,
      durasiMenit: pelaksanaan.created.durasiMenit,
      kodeUjian: {
        kode: pelaksanaan.kodeUjian.kode,
        status: this.computeKodeStatus(
          pelaksanaan.created.waktuMulai,
          pelaksanaan.created.waktuSelesai,
          pelaksanaan.kodeUjian.status,
        ),
      },
      createdAt: pelaksanaan.created.createdAt,
    };
  }

  // =========================
  // ADMIN: LIHAT DAFTAR & DETAIL PELAKSANAAN (TANPA SOAL & KUNCI)
  // =========================
  async findAllForAdmin() {
    const list = await this.prisma.pelaksanaanUjian.findMany({
      select: {
        id: true,
        nama: true,
        waktuMulai: true,
        waktuSelesai: true,
        durasiMenit: true,
        createdAt: true,
        mataUjian: {
          select: {
            id: true,
            nama: true,
            mataPelajaran: { select: { id: true, nama: true, kode: true } },
            guru: { select: { user: { select: { nama: true } } } },
          },
        },
        kelasPeserta: {
          select: {
            kelas: { select: { id: true, nama: true } },
          },
        },
        kodeUjian: {
          select: {
            kode: true,
            status: true,
            deletedAt: true,
          },
        },
        _count: {
          select: {
            soalSnapshot: true,
            sesiUjian: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return list.map((item) => ({
      id: item.id,
      nama: item.nama,
      mataUjian: {
        id: item.mataUjian.id,
        nama: item.mataUjian.nama,
        mataPelajaran: item.mataUjian.mataPelajaran,
        guru: item.mataUjian.guru.user,
      },
      kelasPeserta: item.kelasPeserta.map((kp) => kp.kelas),
      jumlahSoalSnapshot: item._count.soalSnapshot,
      jumlahSesi: item._count.sesiUjian,
      waktuMulai: item.waktuMulai,
      waktuSelesai: item.waktuSelesai,
      durasiMenit: item.durasiMenit,
      kodeUjian: item.kodeUjian
        ? {
            kode: item.kodeUjian.kode,
            status: this.computeKodeStatus(
              item.waktuMulai,
              item.waktuSelesai,
              item.kodeUjian.status,
            ),
            deletedAt: item.kodeUjian.deletedAt,
          }
        : null,
      createdAt: item.createdAt,
    }));
  }

  async findOneForAdmin(id: string) {
    const item = await this.prisma.pelaksanaanUjian.findUnique({
      where: { id },
      select: {
        id: true,
        nama: true,
        waktuMulai: true,
        waktuSelesai: true,
        durasiMenit: true,
        createdAt: true,
        mataUjian: {
          select: {
            id: true,
            nama: true,
            mataPelajaran: { select: { id: true, nama: true, kode: true } },
            guru: { select: { user: { select: { nama: true } } } },
          },
        },
        kelasPeserta: {
          select: {
            kelas: { select: { id: true, nama: true } },
          },
        },
        kodeUjian: {
          select: {
            kode: true,
            status: true,
            deletedAt: true,
          },
        },
        _count: {
          select: {
            soalSnapshot: true,
            sesiUjian: true,
          },
        },
      },
    });

    if (!item) {
      throw new NotFoundException('Pelaksanaan ujian tidak ditemukan.');
    }

    return {
      id: item.id,
      nama: item.nama,
      mataUjian: {
        id: item.mataUjian.id,
        nama: item.mataUjian.nama,
        mataPelajaran: item.mataUjian.mataPelajaran,
        guru: item.mataUjian.guru.user,
      },
      kelasPeserta: item.kelasPeserta.map((kp) => kp.kelas),
      jumlahSoalSnapshot: item._count.soalSnapshot,
      jumlahSesi: item._count.sesiUjian,
      waktuMulai: item.waktuMulai,
      waktuSelesai: item.waktuSelesai,
      durasiMenit: item.durasiMenit,
      kodeUjian: item.kodeUjian
        ? {
            kode: item.kodeUjian.kode,
            status: this.computeKodeStatus(
              item.waktuMulai,
              item.waktuSelesai,
              item.kodeUjian.status,
            ),
            deletedAt: item.kodeUjian.deletedAt,
          }
        : null,
      createdAt: item.createdAt,
    };
  }

  // =========================
  // ADMIN: HAPUS KODE UJIAN MANUAL
  // Hanya mencegah siswa baru masuk; sesi aktif tetap berjalan
  // =========================
  async hapusKodeManual(pelaksanaanUjianId: string) {
    const kodeUjian = await this.prisma.kodeUjian.findUnique({
      where: { pelaksanaanUjianId },
    });
    if (!kodeUjian) {
      throw new NotFoundException(
        'Kode ujian untuk pelaksanaan ini tidak ditemukan.',
      );
    }

    if (kodeUjian.status === StatusKode.DIHAPUS) {
      return {
        message: 'Kode ujian sudah dihapus sebelumnya.',
        kode: kodeUjian.kode,
        status: kodeUjian.status,
        deletedAt: kodeUjian.deletedAt,
      };
    }

    const updated = await this.prisma.kodeUjian.update({
      where: { pelaksanaanUjianId },
      data: {
        status: StatusKode.DIHAPUS,
        deletedAt: new Date(),
      },
    });

    return {
      message:
        'Kode ujian berhasil dihapus. Siswa baru tidak dapat masuk, namun sesi aktif tetap berjalan.',
      kode: updated.kode,
      status: updated.status,
      deletedAt: updated.deletedAt,
    };
  }

  // =========================
  // SISWA: VALIDASI KODE UJIAN (UNTUK EXAM VERIFICATION PAGE)
  // =========================
  async validasiKodeForSiswa(userId: string, dto: ValidasiKodeUjianDto) {
    const siswa = await this.prisma.siswa.findUnique({
      where: { userId },
      include: { kelas: true },
    });
    if (!siswa) {
      throw new ForbiddenException('Profil siswa tidak ditemukan.');
    }

    const kodeRecord = await this.prisma.kodeUjian.findUnique({
      where: { kode: dto.kode },
      include: {
        pelaksanaanUjian: {
          include: {
            mataUjian: {
              include: {
                mataPelajaran: { select: { nama: true } },
              },
            },
            kelasPeserta: {
              select: { kelasId: true },
            },
            _count: {
              select: { soalSnapshot: true },
            },
          },
        },
      },
    });

    if (!kodeRecord) {
      throw new NotFoundException('Kode ujian tidak ditemukan.');
    }

    if (kodeRecord.status === StatusKode.DIHAPUS) {
      throw new BadRequestException(
        'Kode ujian sudah dihapus oleh Admin dan tidak dapat digunakan untuk masuk.',
      );
    }

    const pu = kodeRecord.pelaksanaanUjian;
    const now = new Date();

    if (now < pu.waktuMulai) {
      throw new BadRequestException(
        'Ujian belum dimulai. Silakan tunggu hingga waktu mulai tercapai.',
      );
    }

    if (now > pu.waktuSelesai) {
      throw new BadRequestException(
        'Waktu pelaksanaan ujian telah berakhir. Kode ujian sudah tidak berlaku.',
      );
    }

    const isKelasTerdaftar = pu.kelasPeserta.some(
      (kp) => kp.kelasId === siswa.kelasId,
    );
    if (!isKelasTerdaftar) {
      throw new ForbiddenException(
        `Kelas Anda (${siswa.kelas.nama}) tidak terdaftar sebagai peserta pada pelaksanaan ujian ini.`,
      );
    }

    return {
      pelaksanaanUjianId: pu.id,
      kode: kodeRecord.kode,
      namaMataPelajaran: pu.mataUjian.mataPelajaran.nama,
      namaUjian: pu.nama,
      kelasUjian: siswa.kelas.nama,
      jumlahSoal: pu._count.soalSnapshot,
      durasiMenit: pu.durasiMenit,
      waktuMulai: pu.waktuMulai,
      waktuSelesai: pu.waktuSelesai,
    };
  }
}
