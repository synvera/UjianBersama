import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { JenisSoal } from '@prisma/client';

export class CreateMataUjianDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama mata ujian wajib diisi' })
  nama: string;

  @IsString()
  @IsNotEmpty({ message: 'mataPelajaranId wajib diisi' })
  mataPelajaranId: string;

  @IsString()
  @IsNotEmpty({ message: 'kelasId wajib diisi' })
  kelasId: string;

  @IsString()
  @IsOptional()
  jurusanId?: string | null;
}

export class UpdateMataUjianDto {
  @IsString()
  @IsOptional()
  nama?: string;

  @IsString()
  @IsOptional()
  mataPelajaranId?: string;

  @IsString()
  @IsOptional()
  kelasId?: string;

  @IsString()
  @IsOptional()
  jurusanId?: string | null;
}

export class PilihanJawabanDto {
  @IsString()
  @IsNotEmpty({ message: 'Teks pilihan jawaban wajib diisi' })
  teks: string;

  @IsString()
  @IsOptional()
  gambarUrl?: string | null;

  @IsBoolean()
  isBenar: boolean;

  @IsInt()
  @IsOptional()
  urutan?: number;
}

export class CreateSoalDto {
  @IsEnum(JenisSoal, {
    message: 'Jenis soal harus salah satu dari PG, PGK, atau BENAR_SALAH',
  })
  jenis: JenisSoal;

  @IsString()
  @IsNotEmpty({ message: 'Pertanyaan wajib diisi' })
  pertanyaan: string;

  @IsString()
  @IsOptional()
  gambarUrl?: string | null;

  @IsString()
  @IsOptional()
  gambarPosisi?: 'left' | 'center' | 'right';

  @IsInt()
  @IsOptional()
  urutan?: number;

  @IsArray()
  @ArrayMinSize(2, { message: 'Minimal harus ada 2 pilihan jawaban' })
  @ValidateNested({ each: true })
  @Type(() => PilihanJawabanDto)
  pilihan: PilihanJawabanDto[];
}

export class UpdateSoalDto {
  @IsEnum(JenisSoal, {
    message: 'Jenis soal harus salah satu dari PG, PGK, atau BENAR_SALAH',
  })
  @IsOptional()
  jenis?: JenisSoal;

  @IsString()
  @IsOptional()
  pertanyaan?: string;

  @IsString()
  @IsOptional()
  gambarUrl?: string | null;

  @IsString()
  @IsOptional()
  gambarPosisi?: 'left' | 'center' | 'right';

  @IsInt()
  @IsOptional()
  urutan?: number;

  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => PilihanJawabanDto)
  @IsOptional()
  pilihan?: PilihanJawabanDto[];
}