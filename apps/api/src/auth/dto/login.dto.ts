import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginWebDto {
  @IsString()
  @IsNotEmpty({ message: 'Username wajib diisi' })
  username: string;

  @IsString()
  @IsNotEmpty({ message: 'Password wajib diisi' })
  password: string;
}

export class LoginSiswaDto {
  @IsString()
  @IsNotEmpty({ message: 'Username wajib diisi' })
  username: string;

  @IsString()
  @IsNotEmpty({ message: 'Password wajib diisi' })
  password: string;

  @IsString()
  @IsNotEmpty({ message: 'Identitas perangkat (deviceId) wajib dikirim' })
  @MinLength(4, { message: 'deviceId tidak valid' })
  deviceId: string;
}