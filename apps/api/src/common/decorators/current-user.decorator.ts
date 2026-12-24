import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AuthenticatedUser {
  userId: string;
  username: string;
  nama: string;
  role: 'ADMIN' | 'GURU' | 'SISWA';
  adminId?: string | null;
  guruId?: string | null;
  siswaId?: string | null;
  kelasId?: string | null;
  deviceId?: string | null;
}

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);