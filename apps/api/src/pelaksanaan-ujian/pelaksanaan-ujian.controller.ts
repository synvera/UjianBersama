import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { PelaksanaanUjianService } from './pelaksanaan-ujian.service';
import {
  CreatePelaksanaanUjianDto,
  ValidasiKodeUjianDto,
} from './dto/pelaksanaan-ujian.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';

@Controller('pelaksanaan-ujian')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PelaksanaanUjianController {
  constructor(
    private readonly pelaksanaanUjianService: PelaksanaanUjianService,
  ) {}

  // --- ADMIN ---
  @Post()
  @Roles('ADMIN')
  create(@Body() dto: CreatePelaksanaanUjianDto) {
    return this.pelaksanaanUjianService.create(dto);
  }

  @Get()
  @Roles('ADMIN')
  findAllForAdmin() {
    return this.pelaksanaanUjianService.findAllForAdmin();
  }

  @Get(':id')
  @Roles('ADMIN')
  findOneForAdmin(@Param('id') id: string) {
    return this.pelaksanaanUjianService.findOneForAdmin(id);
  }

  @Post(':id/hapus-kode')
  @Roles('ADMIN')
  hapusKodeManual(@Param('id') id: string) {
    return this.pelaksanaanUjianService.hapusKodeManual(id);
  }

  // --- SISWA ---
  @Post('validasi-kode')
  @Roles('SISWA')
  validasiKodeForSiswa(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ValidasiKodeUjianDto,
  ) {
    return this.pelaksanaanUjianService.validasiKodeForSiswa(user.userId, dto);
  }
}