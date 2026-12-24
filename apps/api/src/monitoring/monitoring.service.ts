import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  KeputusanAdmin,
  StatusPengerjaan,
} from '@prisma/client';
import { Observable, Subject, filter, map } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';
import {
  AksiKeputusanAdmin,
  KeputusanSesiDto,
} from './dto/monitoring.dto';

export interface MonitoringEvent {
  pelaksanaanUjianId: string;
  sesiId: string;
  type: 'UPDATE_SESI' | 'KEPUTUSAN_ADMIN';
  timestamp: string;
}

@Injectable()
export class MonitoringService {
  private readonly eventSubject = new Subject<MonitoringEvent>();

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Dipanggil oleh service lain (opsional) atau setelah keputusan Admin
   * untuk memicu pembaruan real-time ke halaman Monitoring Admin.
   */
  emitUpdate(pelaksanaanUjianId: string, sesiId: string, type: MonitoringEvent['type'] = 'UPDATE_SESI') {
    this.eventSubject.next({
      pelaksanaanUjianId,
      sesiId,
      type,
      timestamp: new Date().toISOString(),
    });
  }

  getEventStream(pelaksanaanUjianId: string): Observable<MessageEvent> {
    return this.eventSubject.asObservable().pipe(
      filter((event) => event.pelaksanaanUjianId === pelaksanaanUjianId),
      map(
        (event) =>
          ({
            data: event,
          }) as MessageEvent,
      ),
    );
  }

  /**
   * Daftar sesi monitoring untuk satu Pelaksanaan Ujian (khusus Admin).
   * Menampilkan 9 informasi minimal sesuai SSOT Bagian 8.3 (H).
   */
  async getMonitoringByPelaksanaan(pelaksanaanUjianId: string) {
    const pelaksanaan = await this.prisma.pelaksanaanUjian.findUnique({
      where: { id: pelaksanaanUjianId },
      select: {
        id: true,
        nama: true,
        waktuMulai: true,
        waktuSelesai: true,
        durasiMenit: true,
        _count: { select: { soalSnapshot: true } },
      },
    });

    if (!pelaksanaan) {
      throw new NotFoundException('Pelaksanaan ujian tidak ditemukan.');
    }

    const sesiList = await this.prisma.sesiUjian.findMany({
      where: { pelaksanaanUjianId },
      include: {
        siswa: {
          include: {
            user: { select: { nama: true, username: true } },
            kelas: { select: { id: true, nama: true } },
          },
        },
        _count: {
          select: { jawabanSiswa: true },
        },
      },
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
    });

    const now = new Date();
    const totalSoal = pelaksanaan._count.soalSnapshot;

    const data = sesiList.map((sesi) => {
      const sisaDetik =
        sesi.status === StatusPengerjaan.SEDANG_MENGERJAKAN
          ? Math.max(0, Math.floor((sesi.batasAkhir.getTime() - now.getTime()) / 1000))
          : 0;

      return {
        sesiId: sesi.id,
        siswaId: sesi.siswaId,
        namaSiswa: sesi.siswa.user.nama,
        kelas: sesi.siswa.kelas.nama,
        namaUjian: pelaksanaan.nama,
        statusPengerjaan: sesi.status,
        sisaDetik,
        batasAkhir: sesi.batasAkhir,
        jumlahSoalTerjawab: sesi._count.jawabanSiswa,
        totalSoal,
        jumlahPelanggaran: sesi.jumlahPelanggaran,
        adaKendalaTeknis: sesi.adaKendalaTeknis,
        keputusanAdmin: sesi.keputusanAdmin,
        alasanKeputusan: sesi.alasanKeputusan,
        updatedAt: sesi.updatedAt,
      };
    });

    return {
      pelaksanaanUjianId: pelaksanaan.id,
      namaUjian: pelaksanaan.nama,
      waktuServerSekarang: now,
      totalSesi: data.length,
      sesi: data,
    };
  }

  /**
   * Keputusan Admin untuk sesi BELUM_SELESAI (pelanggaran ke-2 atau kendala teknis).
   * - SETUJUI: status kembali ke SEDANG_MENGERJAKAN, lanjut dengan sisa waktu server.
   * - TOLAK: status tetap BELUM_SELESAI, wajib menyimpan alasan penolakan.
   */
  async prosesKeputusanSesi(
    sesiId: string,
    adminId: string | null | undefined,
    dto: KeputusanSesiDto,
  ) {
    const sesi = await this.prisma.sesiUjian.findUnique({
      where: { id: sesiId },
    });

    if (!sesi) {
      throw new NotFoundException('Sesi ujian tidak ditemukan.');
    }

    if (sesi.status !== StatusPengerjaan.BELUM_SELESAI) {
      throw new BadRequestException(
        `Keputusan hanya dapat diberikan untuk sesi berstatus BELUM_SELESAI. Status saat ini: ${sesi.status}.`,
      );
    }

    if (dto.aksi === AksiKeputusanAdmin.TOLAK) {
      const alasan = (dto.alasan ?? '').trim();
      if (!alasan) {
        throw new BadRequestException(
          'Alasan penolakan wajib diisi ketika menolak kelanjutan ujian.',
        );
      }

      const updated = await this.prisma.$transaction(async (tx) => {
        const sesiUpdated = await tx.sesiUjian.update({
          where: { id: sesi.id },
          data: {
            status: StatusPengerjaan.BELUM_SELESAI,
            keputusanAdmin: KeputusanAdmin.DITOLAK,
            alasanKeputusan: alasan,
          },
        });

        await tx.riwayatPelanggaran.updateMany({
          where: {
            sesiUjianId: sesi.id,
            keputusanAdmin: KeputusanAdmin.MENUNGGU,
          },
          data: {
            keputusanAdmin: KeputusanAdmin.DITOLAK,
            adminId: adminId ?? null,
            alasanKeputusan: alasan,
            waktuKeputusan: new Date(),
          },
        });

        return sesiUpdated;
      });

      this.emitUpdate(sesi.pelaksanaanUjianId, sesi.id, 'KEPUTUSAN_ADMIN');

      return {
        message: 'Permintaan kelanjutan ujian ditolak. Status sesi tetap BELUM_SELESAI.',
        sesiId: updated.id,
        status: updated.status,
        keputusanAdmin: updated.keputusanAdmin,
        alasanKeputusan: updated.alasanKeputusan,
      };
    }

    // SETUJUI
    const now = new Date();
    if (now >= sesi.batasAkhir) {
      throw new BadRequestException(
        'Tidak dapat menyetujui kelanjutan karena batas waktu ujian siswa telah berakhir.',
      );
    }

    const alasan = dto.alasan?.trim() || null;

    const updated = await this.prisma.$transaction(async (tx) => {
      const sesiUpdated = await tx.sesiUjian.update({
        where: { id: sesi.id },
        data: {
          status: StatusPengerjaan.SEDANG_MENGERJAKAN,
          keputusanAdmin: KeputusanAdmin.DISETUJUI,
          alasanKeputusan: alasan,
        },
      });

      await tx.riwayatPelanggaran.updateMany({
        where: {
          sesiUjianId: sesi.id,
          keputusanAdmin: KeputusanAdmin.MENUNGGU,
        },
        data: {
          keputusanAdmin: KeputusanAdmin.DISETUJUI,
          adminId: adminId ?? null,
          alasanKeputusan: alasan,
          waktuKeputusan: new Date(),
        },
      });

      return sesiUpdated;
    });

    this.emitUpdate(sesi.pelaksanaanUjianId, sesi.id, 'KEPUTUSAN_ADMIN');

    return {
      message: 'Permintaan kelanjutan ujian disetujui. Siswa dapat melanjutkan dengan sisa waktu server.',
      sesiId: updated.id,
      status: updated.status,
      keputusanAdmin: updated.keputusanAdmin,
      alasanKeputusan: updated.alasanKeputusan,
      batasAkhir: updated.batasAkhir,
    };
  }
}