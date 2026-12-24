import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginWebDto, LoginSiswaDto } from './dto/login.dto';
import { ResetDeviceDto } from './dto/reset-device.dto';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async loginWeb(dto: LoginWebDto) {
    const user = await this.prisma.user.findUnique({
      where: { username: dto.username },
      include: { admin: true, guru: true },
    });

    if (!user) {
      throw new UnauthorizedException('Username atau password salah.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Akun Anda tidak aktif.');
    }

    if (user.role !== 'ADMIN' && user.role !== 'GURU') {
      throw new ForbiddenException(
        'Akun siswa hanya dapat login melalui aplikasi mobile.',
      );
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Username atau password salah.');
    }

    const payload = {
      sub: user.id,
      username: user.username,
      role: user.role,
    };

    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user.id,
        username: user.username,
        nama: user.nama,
        role: user.role,
        adminId: user.admin?.id ?? null,
        guruId: user.guru?.id ?? null,
      },
    };
  }

  async loginSiswa(dto: LoginSiswaDto) {
    const cleanUsername = dto.username.trim().toLowerCase();
    console.log('LOGIN ATTEMPT:', {
      raw: dto.username,
      clean: cleanUsername,
      passLen: dto.password?.length,
    });

    const user = await this.prisma.user.findUnique({
      where: { username: cleanUsername },
      include: {
        siswa: {
          include: {
            kelas: {
              include: { jurusan: true },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Username atau password salah.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Akun Anda tidak aktif.');
    }

    if (user.role !== 'SISWA' || !user.siswa) {
      throw new ForbiddenException(
        'Halaman login ini hanya diperuntukkan bagi akun siswa.',
      );
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Username atau password salah.');
    }

    const siswa = user.siswa;

    // Device binding: ikat perangkat pada login pertama atau tolak jika perangkat berbeda
    if (!siswa.isDeviceBound || !siswa.deviceId) {
      await this.prisma.siswa.update({
        where: { id: siswa.id },
        data: {
          deviceId: dto.deviceId,
          deviceBoundAt: new Date(),
          isDeviceBound: true,
        },
      });
    } else if (siswa.deviceId !== dto.deviceId) {
      throw new ForbiddenException(
        'Akun ini sudah terikat pada perangkat lain. Silakan hubungi Admin untuk melakukan reset perangkat.',
      );
    }

    const payload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      deviceId: dto.deviceId,
    };

    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user.id,
        username: user.username,
        nama: user.nama,
        role: user.role,
        siswaId: siswa.id,
        nis: siswa.nis,
        kelas: {
          id: siswa.kelas.id,
          nama: siswa.kelas.nama,
          jurusan: siswa.kelas.jurusan?.nama ?? null,
        },
        deviceBound: true,
      },
    };
  }

  async getProfile(currentUser: AuthenticatedUser) {
    const user = await this.prisma.user.findUnique({
      where: { id: currentUser.userId },
      select: {
        id: true,
        username: true,
        nama: true,
        role: true,
        isActive: true,
        admin: { select: { id: true } },
        guru: { select: { id: true, nip: true } },
        siswa: {
          select: {
            id: true,
            nis: true,
            nisn: true,
            isDeviceBound: true,
            deviceBoundAt: true,
            kelas: {
              select: {
                id: true,
                nama: true,
                jurusan: { select: { id: true, nama: true } },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan.');
    }

    return user;
  }

  async resetSiswaDevice(
    siswaId: string,
    dto: ResetDeviceDto,
    adminUser: AuthenticatedUser,
  ) {
    if (!adminUser.adminId) {
      throw new ForbiddenException('Hanya Admin yang dapat mereset perangkat.');
    }

    const siswa = await this.prisma.siswa.findUnique({
      where: { id: siswaId },
    });

    if (!siswa) {
      throw new NotFoundException('Data siswa tidak ditemukan.');
    }

    const oldDevice = siswa.deviceId;

    await this.prisma.$transaction([
      this.prisma.siswa.update({
        where: { id: siswaId },
        data: {
          deviceId: null,
          deviceBoundAt: null,
          isDeviceBound: false,
        },
      }),
      this.prisma.resetPerangkatLog.create({
        data: {
          siswaId,
          adminId: adminUser.adminId,
          oldDevice,
          alasan: dto.alasan,
        },
      }),
    ]);

    return {
      message: 'Ikatan perangkat siswa berhasil direset.',
      siswaId,
      oldDevice,
    };
  }
}