import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SesiUjianService } from './sesi-ujian.service';
import {
  LaporKendalaTeknisDto,
  LaporPelanggaranDto,
  MulaiSesiDto,
  SimpanJawabanDto,
} from './dto/sesi-ujian.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';

@Controller('sesi-ujian')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SISWA')
export class SesiUjianController {
  constructor(private readonly sesiUjianService: SesiUjianService) {}

  @Post('mulai')
  mulaiSesi(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: MulaiSesiDto,
  ) {
    return this.sesiUjianService.mulaiSesi(user.userId, dto);
  }

  @Get(':sesiId')
  getDetailSesi(
    @Param('sesiId') sesiId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Headers('x-device-id') deviceId?: string,
  ) {
    return this.sesiUjianService.getDetailSesiForSiswa(
      sesiId,
      user.userId,
      deviceId ?? user.deviceId,
    );
  }

  @Post(':sesiId/jawaban')
  simpanJawaban(
    @Param('sesiId') sesiId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SimpanJawabanDto,
    @Headers('x-device-id') deviceId?: string,
  ) {
    return this.sesiUjianService.simpanJawaban(
      sesiId,
      user.userId,
      dto,
      deviceId ?? user.deviceId,
    );
  }

  @Post(':sesiId/pelanggaran')
  laporPelanggaran(
    @Param('sesiId') sesiId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: LaporPelanggaranDto,
    @Headers('x-device-id') deviceId?: string,
  ) {
    return this.sesiUjianService.laporPelanggaran(
      sesiId,
      user.userId,
      dto,
      deviceId ?? user.deviceId,
    );
  }

  @Post(':sesiId/kendala-teknis')
  laporKendalaTeknis(
    @Param('sesiId') sesiId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: LaporKendalaTeknisDto,
    @Headers('x-device-id') deviceId?: string,
  ) {
    return this.sesiUjianService.laporKendalaTeknis(
      sesiId,
      user.userId,
      dto,
      deviceId ?? user.deviceId,
    );
  }

  @Post(':sesiId/selesai')
  selesaikanSesi(
    @Param('sesiId') sesiId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Headers('x-device-id') deviceId?: string,
  ) {
    return this.sesiUjianService.selesaikanSesi(
      sesiId,
      user.userId,
      deviceId ?? user.deviceId,
    );
  }
}