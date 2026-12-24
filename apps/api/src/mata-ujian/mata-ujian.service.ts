import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JenisSoal, StatusMataUjian } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateMataUjianDto,
  CreateSoalDto,
  PilihanJawabanDto,
  UpdateMataUjianDto,
  UpdateSoalDto,
} from './dto/mata-ujian.dto';

@Injectable()
export class MataUjianService {
  constructor(private readonly prisma: PrismaService) {}

  // =========================
  // HELPER VALIDASI
  // =========================
  private async validatePenugasanGuru(
    guruId: string,
    mataPelajaranId: string,
    kelasId: string,
    jurusanId?: string | null,
  ) {
    const kelas = await this.prisma.kelas.findUnique({
      where: { id: kelasId },
    });
    if (!kelas) {
      throw new NotFoundException('Kelas tidak ditemukan.');
    }

    const effectiveJurusanId =
      jurusanId !== undefined ? jurusanId : (kelas.jurusanId ?? null);

    const penugasan = await this.prisma.guruMataPelajaran.findFirst({
      where: {
        guruId,
        mataPelajaranId,
        kelasId,
        jurusanId: effectiveJurusanId,
      },
    });

    if (!penugasan) {
      throw new ForbiddenException(
        'Anda tidak memiliki penugasan untuk kombinasi Mata Pelajaran, Kelas, dan Jurusan tersebut.',
      );
    }

    return effectiveJurusanId;
  }

  private async ensureGuruOwnsMataUjian(mataUjianId: string, guruId: string) {
    const mataUjian = await this.prisma.mataUjian.findUnique({
      where: { id: mataUjianId },
    });
    if (!mataUjian) {
      throw new NotFoundException('Mata ujian tidak ditemukan.');
    }
    if (mataUjian.guruId !== guruId) {
      throw new ForbiddenException(
        'Anda tidak memiliki akses ke Mata Ujian milik guru lain.',
      );
    }
    return mataUjian;
  }

  private validatePilihanByJenis(jenis: JenisSoal, pilihan: PilihanJawabanDto[]) {
    const jumlahPilihan = pilihan.length;
    const jumlahBenar = pilihan.filter((p) => p.isBenar === true).length;
    const jumlahPengecoh = jumlahPilihan - jumlahBenar;

    if (jenis === 'PG') {
      if (jumlahPilihan !== 4 && jumlahPilihan !== 5) {
        throw new BadRequestException(
          'Soal Pilihan Ganda (PG) wajib memiliki 4 atau 5 pilihan jawaban.',
        );
      }
      if (jumlahBenar !== 1) {
        throw new BadRequestException(
          'Soal Pilihan Ganda (PG) wajib memiliki tepat 1 jawaban benar.',
        );
      }
      return;
    }

    if (jenis === 'PGK') {
      if (jumlahPilihan !== 4 && jumlahPilihan !== 5) {
        throw new BadRequestException(
          'Soal Pilihan Ganda Kompleks (PGK) wajib memiliki 4 atau 5 pilihan jawaban.',
        );
      }
      if (jumlahBenar < 2) {
        throw new BadRequestException(
          'Soal Pilihan Ganda Kompleks (PGK) wajib memiliki lebih dari 1 jawaban benar (K >= 2).',
        );
      }
      if (jumlahPengecoh < 1) {
        throw new BadRequestException(
          'Soal Pilihan Ganda Kompleks (PGK) wajib memiliki minimal 1 pilihan pengecoh (P >= 1).',
        );
      }
      return;
    }

    if (jenis === 'BENAR_SALAH') {
      if (jumlahPilihan !== 2) {
        throw new BadRequestException(
          'Soal Benar/Salah wajib memiliki tepat 2 pilihan jawaban.',
        );
      }
      if (jumlahBenar !== 1) {
        throw new BadRequestException(
          'Soal Benar/Salah wajib memiliki tepat 1 jawaban benar.',
        );
      }
      return;
    }

    throw new BadRequestException('Jenis soal tidak didukung.');
  }

  private async syncStatusMataUjian(mataUjianId: string) {
    const jumlahSoal = await this.prisma.soal.count({
      where: { mataUjianId },
    });
    const status: StatusMataUjian = jumlahSoal > 0 ? 'SIAP' : 'DRAFT';
    await this.prisma.mataUjian.update({
      where: { id: mataUjianId },
      data: { status },
    });
  }

  // =========================
  // ADMIN: INFORMASI MATA UJIAN SAJA (TANPA SOAL & KUNCI)
  // =========================
  async findAllInfoForAdmin() {
    const list = await this.prisma.mataUjian.findMany({
      select: {
        id: true,
        nama: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        mataPelajaran: { select: { id: true, nama: true, kode: true } },
        guru: {
          select: {
            id: true,
            user: { select: { nama: true, username: true } },
          },
        },
        kelas: { select: { id: true, nama: true } },
        jurusan: { select: { id: true, nama: true, kode: true } },
        _count: { select: { soal: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return list.map((item) => ({
      id: item.id,
      nama: item.nama,
      mataPelajaran: item.mataPelajaran,
      guru: item.guru.user,
      kelas: item.kelas,
      jurusan: item.jurusan,
      jumlahSoal: item._count.soal,
      status: item.status,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));
  }

  // =========================
  // GURU: CRUD MATA UJIAN MILIK SENDIRI
  // =========================
  async findAllForGuru(guruId: string) {
    const list = await this.prisma.mataUjian.findMany({
      where: { guruId },
      include: {
        mataPelajaran: { select: { id: true, nama: true, kode: true } },
        kelas: { select: { id: true, nama: true } },
        jurusan: { select: { id: true, nama: true, kode: true } },
        _count: { select: { soal: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return list.map((item) => ({
      ...item,
      jumlahSoal: item._count.soal,
    }));
  }

  async findOneForGuru(mataUjianId: string, guruId: string) {
    await this.ensureGuruOwnsMataUjian(mataUjianId, guruId);
    const data = await this.prisma.mataUjian.findUnique({
      where: { id: mataUjianId },
      include: {
        mataPelajaran: true,
        kelas: true,
        jurusan: true,
        _count: { select: { soal: true } },
      },
    });
    return { ...data, jumlahSoal: data?._count.soal ?? 0 };
  }

  async createForGuru(guruId: string, dto: CreateMataUjianDto) {
    const effectiveJurusanId = await this.validatePenugasanGuru(
      guruId,
      dto.mataPelajaranId,
      dto.kelasId,
      dto.jurusanId,
    );

    return this.prisma.mataUjian.create({
      data: {
        nama: dto.nama,
        guruId,
        mataPelajaranId: dto.mataPelajaranId,
        kelasId: dto.kelasId,
        jurusanId: effectiveJurusanId,
        status: 'DRAFT',
      },
      include: {
        mataPelajaran: true,
        kelas: true,
        jurusan: true,
      },
    });
  }

  async updateForGuru(
    mataUjianId: string,
    guruId: string,
    dto: UpdateMataUjianDto,
  ) {
    const existing = await this.ensureGuruOwnsMataUjian(mataUjianId, guruId);

    const mataPelajaranId = dto.mataPelajaranId ?? existing.mataPelajaranId;
    const kelasId = dto.kelasId ?? existing.kelasId;
    const jurusanId =
      dto.jurusanId !== undefined ? dto.jurusanId : existing.jurusanId;

    const effectiveJurusanId = await this.validatePenugasanGuru(
      guruId,
      mataPelajaranId,
      kelasId,
      jurusanId,
    );

    return this.prisma.mataUjian.update({
      where: { id: mataUjianId },
      data: {
        nama: dto.nama ?? existing.nama,
        mataPelajaranId,
        kelasId,
        jurusanId: effectiveJurusanId,
      },
      include: {
        mataPelajaran: true,
        kelas: true,
        jurusan: true,
      },
    });
  }

  async removeForGuru(mataUjianId: string, guruId: string) {
    await this.ensureGuruOwnsMataUjian(mataUjianId, guruId);
    try {
      await this.prisma.mataUjian.delete({ where: { id: mataUjianId } });
      return { message: 'Mata ujian berhasil dihapus.' };
    } catch {
      throw new BadRequestException(
        'Mata ujian tidak dapat dihapus karena sudah digunakan pada pelaksanaan ujian.',
      );
    }
  }

  // =========================
  // GURU: CRUD SOAL (KHUSUS PEMILIK)
  // =========================
  async findAllSoalForGuru(mataUjianId: string, guruId: string) {
    await this.ensureGuruOwnsMataUjian(mataUjianId, guruId);
    return this.prisma.soal.findMany({
      where: { mataUjianId },
      include: {
        pilihan: {
          orderBy: { urutan: 'asc' },
        },
      },
      orderBy: [{ urutan: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async createSoalForGuru(
    mataUjianId: string,
    guruId: string,
    dto: CreateSoalDto,
  ) {
    await this.ensureGuruOwnsMataUjian(mataUjianId, guruId);
    this.validatePilihanByJenis(dto.jenis, dto.pilihan);

    const lastSoal = await this.prisma.soal.findFirst({
      where: { mataUjianId },
      orderBy: { urutan: 'desc' },
      select: { urutan: true },
    });
    const nextUrutan = dto.urutan ?? (lastSoal ? lastSoal.urutan + 1 : 1);

    const soal = await this.prisma.soal.create({
      data: {
        mataUjianId,
        jenis: dto.jenis,
        pertanyaan: dto.pertanyaan,
        gambarUrl: dto.gambarUrl || null,
        gambarPosisi: dto.gambarPosisi || 'center',
        urutan: nextUrutan,
        pilihan: {
          create: dto.pilihan.map((p, index) => ({
            teks: p.teks,
            gambarUrl: p.gambarUrl || null,
            isBenar: p.isBenar,
            urutan: p.urutan ?? index + 1,
          })),
        },
      },
      include: {
        pilihan: { orderBy: { urutan: 'asc' } },
      },
    });

    await this.syncStatusMataUjian(mataUjianId);
    return soal;
  }

  async updateSoalForGuru(
    mataUjianId: string,
    soalId: string,
    guruId: string,
    dto: UpdateSoalDto,
  ) {
    await this.ensureGuruOwnsMataUjian(mataUjianId, guruId);

    const existing = await this.prisma.soal.findFirst({
      where: { id: soalId, mataUjianId },
      include: { pilihan: true },
    });
    if (!existing) {
      throw new NotFoundException('Soal tidak ditemukan pada mata ujian ini.');
    }

    const jenisFinal = dto.jenis ?? existing.jenis;
    if (dto.pilihan) {
      this.validatePilihanByJenis(jenisFinal, dto.pilihan);
    } else if (dto.jenis && dto.jenis !== existing.jenis) {
      const existingPilihan: PilihanJawabanDto[] = existing.pilihan.map((p) => ({
        teks: p.teks,
        gambarUrl: p.gambarUrl,
        isBenar: p.isBenar,
        urutan: p.urutan,
      }));
      this.validatePilihanByJenis(jenisFinal, existingPilihan);
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.pilihan) {
        await tx.pilihanJawaban.deleteMany({ where: { soalId } });
      }
      return tx.soal.update({
        where: { id: soalId },
        data: {
          jenis: jenisFinal,
          pertanyaan: dto.pertanyaan ?? existing.pertanyaan,
          gambarUrl:
            dto.gambarUrl !== undefined ? dto.gambarUrl : existing.gambarUrl,
          gambarPosisi:
            dto.gambarPosisi !== undefined
              ? dto.gambarPosisi
              : existing.gambarPosisi,
          urutan: dto.urutan ?? existing.urutan,
          ...(dto.pilihan
            ? {
                pilihan: {
                  create: dto.pilihan.map((p, index) => ({
                    teks: p.teks,
                    gambarUrl: p.gambarUrl || null,
                    isBenar: p.isBenar,
                    urutan: p.urutan ?? index + 1,
                  })),
                },
              }
            : {}),
        },
        include: {
          pilihan: { orderBy: { urutan: 'asc' } },
        },
      });
    });
  }

  async removeSoalForGuru(
    mataUjianId: string,
    soalId: string,
    guruId: string,
  ) {
    await this.ensureGuruOwnsMataUjian(mataUjianId, guruId);
    const existing = await this.prisma.soal.findFirst({
      where: { id: soalId, mataUjianId },
    });
    if (!existing) {
      throw new NotFoundException('Soal tidak ditemukan pada mata ujian ini.');
    }

    await this.prisma.soal.delete({ where: { id: soalId } });
    await this.syncStatusMataUjian(mataUjianId);
    return { message: 'Soal berhasil dihapus.' };
  }
}