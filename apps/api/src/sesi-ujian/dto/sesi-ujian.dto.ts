import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';
import { JenisPelanggaran } from '@prisma/client';

export class MulaiSesiDto {
  @IsString()
  @Length(6, 6, { message: 'Kode ujian harus tepat 6 digit angka' })
  @Matches(/^\d{6}$/, { message: 'Kode ujian hanya boleh berisi 6 digit angka' })
  kode!: string;

  @IsString()
  @IsNotEmpty({ message: 'deviceId wajib dikirim' })
  deviceId!: string;
}

export class SimpanJawabanDto {
  @IsString()
  @IsNotEmpty({ message: 'soalSnapshotId wajib diisi' })
  soalSnapshotId!: string;

  @IsArray()
  @IsString({ each: true })
  pilihanIds!: string[];

  @IsBoolean()
  @IsOptional()
  raguRagu?: boolean;
}

export class LaporPelanggaranDto {
  @IsEnum(JenisPelanggaran, {
    message:
      'jenis harus salah satu dari PINDAH_APLIKASI, BACKGROUND, SPLIT_SCREEN, LAINNYA',
  })
  jenis!: JenisPelanggaran;

  @IsString()
  @IsOptional()
  keterangan?: string;
}

export class LaporKendalaTeknisDto {
  @IsString()
  @IsOptional()
  keterangan?: string;
}