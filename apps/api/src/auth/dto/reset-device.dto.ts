import { IsNotEmpty, IsString } from 'class-validator';

export class ResetDeviceDto {
  @IsString()
  @IsNotEmpty({ message: 'Alasan reset perangkat wajib diisi' })
  alasan: string;
}