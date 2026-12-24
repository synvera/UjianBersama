import { IsEnum, IsOptional, IsString } from 'class-validator';

export enum AksiKeputusanAdmin {
  SETUJUI = 'SETUJUI',
  TOLAK = 'TOLAK',
}

export class KeputusanSesiDto {
  @IsEnum(AksiKeputusanAdmin, {
    message: 'aksi harus salah satu dari SETUJUI atau TOLAK',
  })
  aksi!: AksiKeputusanAdmin;

  @IsString()
  @IsOptional()
  alasan?: string;
}