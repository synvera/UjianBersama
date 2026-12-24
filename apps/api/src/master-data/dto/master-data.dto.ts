import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

// =========================
// JURUSAN
// =========================
export class CreateJurusanDto {
  @IsString()
  @IsNotEmpty()
  nama: string;

  @IsString()
  @IsNotEmpty()
  kode: string;
}

export class UpdateJurusanDto {
  @IsString()
  @IsOptional()
  nama?: string;

  @IsString()
  @IsOptional()
  kode?: string;
}

// =========================
// KELAS
// =========================
export class CreateKelasDto {
  @IsString()
  @IsNotEmpty()
  nama: string;

  @IsString()
  @IsOptional()
  tingkat?: string;

  @IsString()
  @IsOptional()
  jurusanId?: string | null;
}

export class UpdateKelasDto {
  @IsString()
  @IsOptional()
  nama?: string;

  @IsString()
  @IsOptional()
  tingkat?: string;

  @IsString()
  @IsOptional()
  jurusanId?: string | null;
}

// =========================
// MATA PELAJARAN
// =========================
export class CreateMataPelajaranDto {
  @IsString()
  @IsNotEmpty()
  nama: string;

  @IsString()
  @IsNotEmpty()
  kode: string;
}

export class UpdateMataPelajaranDto {
  @IsString()
  @IsOptional()
  nama?: string;

  @IsString()
  @IsOptional()
  kode?: string;
}

// =========================
// GURU
// =========================
export class CreateGuruDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsNotEmpty()
  nama: string;

  @IsString()
  @IsOptional()
  nip?: string;
}

export class UpdateGuruDto {
  @IsString()
  @IsOptional()
  nama?: string;

  @IsString()
  @IsOptional()
  nip?: string;

  @IsString()
  @IsOptional()
  @MinLength(6)
  password?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

// =========================
// SISWA
// =========================
export class CreateSiswaDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsNotEmpty()
  nama: string;

  @IsString()
  @IsNotEmpty()
  nis: string;

  @IsString()
  @IsOptional()
  nisn?: string;

  @IsString()
  @IsNotEmpty()
  kelasId: string;
}

export class UpdateSiswaDto {
  @IsString()
  @IsOptional()
  nama?: string;

  @IsString()
  @IsOptional()
  nis?: string;

  @IsString()
  @IsOptional()
  nisn?: string;

  @IsString()
  @IsOptional()
  kelasId?: string;

  @IsString()
  @IsOptional()
  @MinLength(6)
  password?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

// =========================
// PENUGASAN GURU
// =========================
export class CreatePenugasanDto {
  @IsString()
  @IsNotEmpty()
  guruId: string;

  @IsString()
  @IsNotEmpty()
  mataPelajaranId: string;

  @IsString()
  @IsNotEmpty()
  kelasId: string;

  @IsString()
  @IsOptional()
  jurusanId?: string | null;
}