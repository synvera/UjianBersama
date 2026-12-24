import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';

export interface JwtPayload {
  sub: string;
  username: string;
  role: 'ADMIN' | 'GURU' | 'SISWA';
  deviceId?: string | null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        configService.get<string>('JWT_SECRET') ||
        'default_ujianbersama_secret_change_in_production',
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        admin: true,
        guru: true,
        siswa: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Akun tidak ditemukan atau tidak aktif.');
    }

    // Validasi ketat device binding untuk setiap request terautentikasi siswa
    if (user.role === 'SISWA') {
      if (!user.siswa) {
        throw new UnauthorizedException('Data siswa tidak valid.');
      }
      if (
        !user.siswa.isDeviceBound ||
        !payload.deviceId ||
        user.siswa.deviceId !== payload.deviceId
      ) {
        throw new UnauthorizedException(
          'Perangkat tidak sesuai dengan perangkat yang terikat. Silakan hubungi Admin untuk reset perangkat.',
        );
      }
    }

    return {
      userId: user.id,
      username: user.username,
      nama: user.nama,
      role: user.role,
      adminId: user.admin?.id ?? null,
      guruId: user.guru?.id ?? null,
      siswaId: user.siswa?.id ?? null,
      kelasId: user.siswa?.kelasId ?? null,
      deviceId: payload.deviceId ?? null,
    };
  }
}