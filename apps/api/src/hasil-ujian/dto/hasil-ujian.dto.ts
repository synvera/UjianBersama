import { IsEnum, IsOptional, IsString } from 'class-validator';
import { StatusKehadiran } from '@prisma/client';

export class UpdateKehadiranDto {
  @IsEnum(StatusKehadiran, {
    message: 'statusKehadiran harus salah satu dari HADIR, ALFA, SAKIT, IZIN',
  })
  statusKehadiran!: StatusKehadiran;

  @IsString()
  @IsOptional()
  keteranganAdmin?: string | null;
}