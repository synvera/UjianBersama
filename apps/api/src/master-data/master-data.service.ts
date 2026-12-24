import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as ExcelJS from 'exceljs';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateGuruDto,
  CreateJurusanDto,
  CreateKelasDto,
  CreateMataPelajaranDto,
  CreatePenugasanDto,
  CreateSiswaDto,
  UpdateGuruDto,
  UpdateJurusanDto,
  UpdateKelasDto,
  UpdateMataPelajaranDto,
  UpdateSiswaDto,
} from './dto/master-data.dto';

@Injectable()
export class MasterDataService {
  constructor(private readonly prisma: PrismaService) {}

  // =========================
  // JURUSAN
  // =========================
  async findAllJurusan() {
    return this.prisma.jurusan.findMany({
      orderBy: { nama: 'asc' },
      include: { _count: { select: { kelas: true } } },
    });
  }

  async createJurusan(dto: CreateJurusanDto) {
    try {
      return await this.prisma.jurusan.create({ data: dto });
    } catch {
      throw new ConflictException('Nama atau kode jurusan sudah terdaftar.');
    }
  }

  async updateJurusan(id: string, dto: UpdateJurusanDto) {
    await this.prisma.jurusan.findUniqueOrThrow({ where: { id } }).catch(() => {
      throw new NotFoundException('Jurusan tidak ditemukan.');
    });
    try {
      return await this.prisma.jurusan.update({ where: { id }, data: dto });
    } catch {
      throw new ConflictException('Nama atau kode jurusan sudah digunakan.');
    }
  }

  async removeJurusan(id: string) {
    await this.prisma.jurusan.findUniqueOrThrow({ where: { id } }).catch(() => {
      throw new NotFoundException('Jurusan tidak ditemukan.');
    });
    await this.prisma.jurusan.delete({ where: { id } });
    return { message: 'Jurusan berhasil dihapus.' };
  }

  // =========================
  // KELAS
  // =========================
  async findAllKelas() {
    return this.prisma.kelas.findMany({
      orderBy: { nama: 'asc' },
      include: {
        jurusan: true,
        _count: { select: { siswa: true } },
      },
    });
  }

  async createKelas(dto: CreateKelasDto) {
    if (dto.jurusanId) {
      const jurusan = await this.prisma.jurusan.findUnique({
        where: { id: dto.jurusanId },
      });
      if (!jurusan) throw new NotFoundException('Jurusan tidak ditemukan.');
    }
    try {
      return await this.prisma.kelas.create({
        data: {
          nama: dto.nama,
          tingkat: dto.tingkat,
          jurusanId: dto.jurusanId || null,
        },
        include: { jurusan: true },
      });
    } catch {
      throw new ConflictException('Nama kelas sudah terdaftar.');
    }
  }

  async updateKelas(id: string, dto: UpdateKelasDto) {
    await this.prisma.kelas.findUniqueOrThrow({ where: { id } }).catch(() => {
      throw new NotFoundException('Kelas tidak ditemukan.');
    });
    if (dto.jurusanId) {
      const jurusan = await this.prisma.jurusan.findUnique({
        where: { id: dto.jurusanId },
      });
      if (!jurusan) throw new NotFoundException('Jurusan tidak ditemukan.');
    }
    try {
      return await this.prisma.kelas.update({
        where: { id },
        data: dto,
        include: { jurusan: true },
      });
    } catch {
      throw new ConflictException('Nama kelas sudah digunakan.');
    }
  }

  async removeKelas(id: string) {
    await this.prisma.kelas.findUniqueOrThrow({ where: { id } }).catch(() => {
      throw new NotFoundException('Kelas tidak ditemukan.');
    });
    try {
      await this.prisma.kelas.delete({ where: { id } });
      return { message: 'Kelas berhasil dihapus.' };
    } catch {
      throw new BadRequestException(
        'Kelas tidak dapat dihapus karena masih memiliki data siswa atau ujian terkait.',
      );
    }
  }

  // =========================
  // MATA PELAJARAN
  // =========================
  async findAllMapel() {
    return this.prisma.mataPelajaran.findMany({
      orderBy: { nama: 'asc' },
    });
  }

  async createMapel(dto: CreateMataPelajaranDto) {
    try {
      return await this.prisma.mataPelajaran.create({ data: dto });
    } catch {
      throw new ConflictException(
        'Nama atau kode mata pelajaran sudah terdaftar.',
      );
    }
  }

  async updateMapel(id: string, dto: UpdateMataPelajaranDto) {
    await this.prisma.mataPelajaran
      .findUniqueOrThrow({ where: { id } })
      .catch(() => {
        throw new NotFoundException('Mata pelajaran tidak ditemukan.');
      });
    try {
      return await this.prisma.mataPelajaran.update({
        where: { id },
        data: dto,
      });
    } catch {
      throw new ConflictException(
        'Nama atau kode mata pelajaran sudah digunakan.',
      );
    }
  }

  async removeMapel(id: string) {
    await this.prisma.mataPelajaran
      .findUniqueOrThrow({ where: { id } })
      .catch(() => {
        throw new NotFoundException('Mata pelajaran tidak ditemukan.');
      });
    try {
      await this.prisma.mataPelajaran.delete({ where: { id } });
      return { message: 'Mata pelajaran berhasil dihapus.' };
    } catch {
      throw new BadRequestException(
        'Mata pelajaran tidak dapat dihapus karena masih digunakan pada penugasan atau mata ujian.',
      );
    }
  }

  // =========================
  // GURU
  // =========================
  async findAllGuru() {
    return this.prisma.guru.findMany({
      include: {
        user: {
          select: {
            id: true,
            username: true,
            nama: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
        },
        _count: { select: { penugasan: true, mataUjian: true } },
      },
      orderBy: { user: { nama: 'asc' } },
    });
  }

  async createGuru(dto: CreateGuruDto) {
    const existing = await this.prisma.user.findUnique({
      where: { username: dto.username },
    });
    if (existing) {
      throw new ConflictException('Username sudah digunakan.');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    try {
      return await this.prisma.user.create({
        data: {
          username: dto.username,
          password: hashedPassword,
          nama: dto.nama,
          role: 'GURU',
          isActive: true,
          guru: {
            create: {
              nip: dto.nip || null,
            },
          },
        },
        select: {
          id: true,
          username: true,
          nama: true,
          role: true,
          isActive: true,
          guru: { select: { id: true, nip: true } },
        },
      });
    } catch {
      throw new ConflictException('NIP sudah terdaftar.');
    }
  }

  async updateGuru(guruId: string, dto: UpdateGuruDto) {
    const guru = await this.prisma.guru.findUnique({
      where: { id: guruId },
      include: { user: true },
    });
    if (!guru) throw new NotFoundException('Guru tidak ditemukan.');

    const userData: any = {};
    if (dto.nama !== undefined) userData.nama = dto.nama;
    if (dto.isActive !== undefined) userData.isActive = dto.isActive;
    if (dto.password) userData.password = await bcrypt.hash(dto.password, 10);

    return this.prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length > 0) {
        await tx.user.update({ where: { id: guru.userId }, data: userData });
      }
      if (dto.nip !== undefined) {
        await tx.guru.update({
          where: { id: guruId },
          data: { nip: dto.nip || null },
        });
      }
      return tx.guru.findUnique({
        where: { id: guruId },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              nama: true,
              role: true,
              isActive: true,
            },
          },
        },
      });
    });
  }

  async removeGuru(guruId: string) {
    const guru = await this.prisma.guru.findUnique({ where: { id: guruId } });
    if (!guru) throw new NotFoundException('Guru tidak ditemukan.');
    try {
      await this.prisma.user.delete({ where: { id: guru.userId } });
      return { message: 'Data guru berhasil dihapus.' };
    } catch {
      throw new BadRequestException(
        'Guru tidak dapat dihapus karena masih memiliki mata ujian terkait.',
      );
    }
  }

  // =========================
  // SISWA (MANUAL + EXCEL)
  // =========================
  async findAllSiswa(kelasId?: string) {
    return this.prisma.siswa.findMany({
      where: kelasId ? { kelasId } : undefined,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            nama: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
        },
        kelas: {
          include: { jurusan: true },
        },
      },
      orderBy: [{ kelas: { nama: 'asc' } }, { user: { nama: 'asc' } }],
    });
  }

  async createSiswa(dto: CreateSiswaDto) {
    const kelas = await this.prisma.kelas.findUnique({
      where: { id: dto.kelasId },
    });
    if (!kelas) throw new NotFoundException('Kelas tidak ditemukan.');

    const username = dto.username.trim().toLowerCase();
    if (!username) throw new BadRequestException('Username tidak boleh kosong.');

    const existingUser = await this.prisma.user.findUnique({
      where: { username },
    });
    if (existingUser) {
      throw new ConflictException('Username sudah digunakan.');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    try {
      return await this.prisma.user.create({
        data: {
          username,
          password: hashedPassword,
          nama: dto.nama,
          role: 'SISWA',
          isActive: true,
          siswa: {
            create: {
              nis: dto.nis,
              nisn: dto.nisn || null,
              kelasId: dto.kelasId,
            },
          },
        },
        select: {
          id: true,
          username: true,
          nama: true,
          role: true,
          isActive: true,
          siswa: {
            select: {
              id: true,
              nis: true,
              nisn: true,
              isDeviceBound: true,
              kelas: { select: { id: true, nama: true } },
            },
          },
        },
      });
    } catch {
      throw new ConflictException('NIS atau NISN sudah terdaftar.');
    }
  }

  async updateSiswa(siswaId: string, dto: UpdateSiswaDto) {
    const siswa = await this.prisma.siswa.findUnique({
      where: { id: siswaId },
    });
    if (!siswa) throw new NotFoundException('Siswa tidak ditemukan.');

    if (dto.kelasId) {
      const kelas = await this.prisma.kelas.findUnique({
        where: { id: dto.kelasId },
      });
      if (!kelas) throw new NotFoundException('Kelas tidak ditemukan.');
    }

    const userData: any = {};
    if (dto.nama !== undefined) userData.nama = dto.nama;
    if (dto.isActive !== undefined) userData.isActive = dto.isActive;
    if (dto.password) userData.password = await bcrypt.hash(dto.password, 10);

    const siswaData: any = {};
    if (dto.nis !== undefined) siswaData.nis = dto.nis;
    if (dto.nisn !== undefined) siswaData.nisn = dto.nisn || null;
    if (dto.kelasId !== undefined) siswaData.kelasId = dto.kelasId;

    return this.prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length > 0) {
        await tx.user.update({ where: { id: siswa.userId }, data: userData });
      }
      if (Object.keys(siswaData).length > 0) {
        await tx.siswa.update({ where: { id: siswaId }, data: siswaData });
      }
      return tx.siswa.findUnique({
        where: { id: siswaId },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              nama: true,
              role: true,
              isActive: true,
            },
          },
          kelas: { include: { jurusan: true } },
        },
      });
    });
  }

  async removeSiswa(siswaId: string) {
    const siswa = await this.prisma.siswa.findUnique({
      where: { id: siswaId },
    });
    if (!siswa) throw new NotFoundException('Siswa tidak ditemukan.');
    await this.prisma.user.delete({ where: { id: siswa.userId } });
    return { message: 'Data siswa berhasil dihapus.' };
  }

  async generateSiswaTemplate(): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Template Siswa');

    sheet.columns = [
      { header: 'username', key: 'username', width: 20 },
      { header: 'password', key: 'password', width: 20 },
      { header: 'nama', key: 'nama', width: 30 },
      { header: 'nis', key: 'nis', width: 15 },
      { header: 'nisn', key: 'nisn', width: 18 },
      { header: 'nama_kelas', key: 'nama_kelas', width: 20 },
    ];

    sheet.addRow({
      username: 'siswa01',
      password: 'password123',
      nama: 'Contoh Nama Siswa',
      nis: '2026001',
      nisn: '0012345678',
      nama_kelas: 'XII RPL 1',
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  async importSiswaExcel(fileBuffer: Buffer) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(fileBuffer as any);
    const sheet = workbook.worksheets[0];

    if (!sheet) {
      throw new BadRequestException('File Excel tidak memiliki worksheet.');
    }

    const allKelas = await this.prisma.kelas.findMany();
    const kelasMap = new Map(
      allKelas.map((k) => [k.nama.trim().toLowerCase(), k.id]),
    );

    let berhasil = 0;
    const gagal: Array<{ baris: number; username?: string; alasan: string }> =
      [];

    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
      const row = sheet.getRow(rowNumber);
      const username = String(row.getCell(1).value ?? '').trim().toLowerCase();
      const password = String(row.getCell(2).value ?? '').trim();
      const nama = String(row.getCell(3).value ?? '').trim();
      const nis = String(row.getCell(4).value ?? '').trim();
      const nisnRaw = String(row.getCell(5).value ?? '').trim();
      const namaKelas = String(row.getCell(6).value ?? '').trim();

      // Lewati baris kosong
      if (!username && !nama && !nis) continue;

      if (!username || !password || !nama || !nis || !namaKelas) {
        gagal.push({
          baris: rowNumber,
          username,
          alasan:
            'Kolom wajib (username, password, nama, nis, nama_kelas) belum lengkap.',
        });
        continue;
      }

      if (password.length < 6) {
        gagal.push({
          baris: rowNumber,
          username,
          alasan: 'Password minimal 6 karakter.',
        });
        continue;
      }

      const kelasId = kelasMap.get(namaKelas.toLowerCase());
      if (!kelasId) {
        gagal.push({
          baris: rowNumber,
          username,
          alasan: `Kelas "${namaKelas}" tidak ditemukan di database.`,
        });
        continue;
      }

      try {
        const hashedPassword = await bcrypt.hash(password, 10);
        await this.prisma.user.create({
          data: {
            username,
            password: hashedPassword,
            nama,
            role: 'SISWA',
            isActive: true,
            siswa: {
              create: {
                nis,
                nisn: nisnRaw || null,
                kelasId,
              },
            },
          },
        });
        berhasil++;
      } catch {
        gagal.push({
          baris: rowNumber,
          username,
          alasan: 'Duplikat username, NIS, atau NISN sudah terdaftar.',
        });
      }
    }

    return {
      message: `Impor selesai. Berhasil: ${berhasil}, Gagal: ${gagal.length}.`,
      berhasil,
      gagal,
    };
  }

  // =========================
  // PENUGASAN GURU (GuruMataPelajaran)
  // =========================
  async findAllPenugasan() {
    return this.prisma.guruMataPelajaran.findMany({
      include: {
        guru: { include: { user: { select: { nama: true, username: true } } } },
        mataPelajaran: true,
        kelas: { include: { jurusan: true } },
        jurusan: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPenugasanByGuru(guruId: string) {
    return this.prisma.guruMataPelajaran.findMany({
      where: { guruId },
      include: {
        mataPelajaran: true,
        kelas: { include: { jurusan: true } },
        jurusan: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createPenugasan(dto: CreatePenugasanDto) {
    const [guru, mapel, kelas] = await Promise.all([
      this.prisma.guru.findUnique({ where: { id: dto.guruId } }),
      this.prisma.mataPelajaran.findUnique({
        where: { id: dto.mataPelajaranId },
      }),
      this.prisma.kelas.findUnique({ where: { id: dto.kelasId } }),
    ]);

    if (!guru) throw new NotFoundException('Guru tidak ditemukan.');
    if (!mapel) throw new NotFoundException('Mata pelajaran tidak ditemukan.');
    if (!kelas) throw new NotFoundException('Kelas tidak ditemukan.');

    const jurusanId = dto.jurusanId ?? kelas.jurusanId ?? null;
    if (jurusanId) {
      const jurusan = await this.prisma.jurusan.findUnique({
        where: { id: jurusanId },
      });
      if (!jurusan) throw new NotFoundException('Jurusan tidak ditemukan.');
    }

    // Mencegah duplikasi kombinasi Mata Pelajaran + Kelas + Jurusan di satu sekolah
    const kombinasiKey = `${dto.mataPelajaranId}__${dto.kelasId}__${jurusanId ?? 'NONE'}`;

    try {
      return await this.prisma.guruMataPelajaran.create({
        data: {
          guruId: dto.guruId,
          mataPelajaranId: dto.mataPelajaranId,
          kelasId: dto.kelasId,
          jurusanId,
          kombinasiKey,
        },
        include: {
          guru: {
            include: { user: { select: { nama: true, username: true } } },
          },
          mataPelajaran: true,
          kelas: true,
          jurusan: true,
        },
      });
    } catch {
      throw new ConflictException(
        'Kombinasi Mata Pelajaran dan Kelas/Jurusan ini sudah ditugaskan kepada guru lain.',
      );
    }
  }

  async removePenugasan(id: string) {
    await this.prisma.guruMataPelajaran
      .findUniqueOrThrow({ where: { id } })
      .catch(() => {
        throw new NotFoundException('Penugasan tidak ditemukan.');
      });
    await this.prisma.guruMataPelajaran.delete({ where: { id } });
    return { message: 'Penugasan guru berhasil dihapus.' };
  }
}