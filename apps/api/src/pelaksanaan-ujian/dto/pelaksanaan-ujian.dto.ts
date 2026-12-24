import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsString,
  Length,
  Matches,
  Min,
} from 'class-validator';

export class CreatePelaksanaanUjianDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama pelaksanaan ujian wajib diisi' })
  nama!: string;

  @IsString()
  @IsNotEmpty({ message: 'mataUjianId wajib diisi' })
  mataUjianId!: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Pilih minimal satu kelas peserta' })
  @IsString({ each: true })
  kelasIds!: string[];

  @IsDateString(
    {},
    { message: 'waktuMulai harus berupa format tanggal/waktu ISO yang valid' },
  )
  waktuMulai!: string;

  @IsDateString(
    {},
    { message: 'waktuSelesai harus berupa format tanggal/waktu ISO yang valid' },
  )
  waktuSelesai!: string;

  @IsInt()
  @Min(1, { message: 'durasiMenit minimal 1 menit' })
  durasiMenit!: number;
}

export class ValidasiKodeUjianDto {
  @IsString()
  @Length(6, 6, { message: 'Kode ujian harus tepat 6 digit angka' })
  @Matches(/^\d{6}$/, { message: 'Kode ujian hanya boleh berisi 6 digit angka' })
  kode!: string;
}