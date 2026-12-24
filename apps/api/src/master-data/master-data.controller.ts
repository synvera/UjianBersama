import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { MasterDataService } from './master-data.service';
import {
  CreateGuruDto,
  CreateJurusanDto,
  CreateKelasDto,
  CreateMataPelajaranDto,
  CreatePenugasanDto,
  CreateSiswaDto,
  UpdateGuruDto,
  UpdateJurusanDto,
  UpdateKelasDto,
  UpdateMataPelajaranDto,
  UpdateSiswaDto,
} from './dto/master-data.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';

@Controller('master')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MasterDataController {
  constructor(private readonly masterDataService: MasterDataService) {}

  // --- JURUSAN (ADMIN) ---
  @Get('jurusan')
  @Roles('ADMIN')
  findAllJurusan() {
    return this.masterDataService.findAllJurusan();
  }

  @Post('jurusan')
  @Roles('ADMIN')
  createJurusan(@Body() dto: CreateJurusanDto) {
    return this.masterDataService.createJurusan(dto);
  }

  @Patch('jurusan/:id')
  @Roles('ADMIN')
  updateJurusan(@Param('id') id: string, @Body() dto: UpdateJurusanDto) {
    return this.masterDataService.updateJurusan(id, dto);
  }

  @Delete('jurusan/:id')
  @Roles('ADMIN')
  removeJurusan(@Param('id') id: string) {
    return this.masterDataService.removeJurusan(id);
  }

  // --- KELAS (ADMIN) ---
  @Get('kelas')
  @Roles('ADMIN')
  findAllKelas() {
    return this.masterDataService.findAllKelas();
  }

  @Post('kelas')
  @Roles('ADMIN')
  createKelas(@Body() dto: CreateKelasDto) {
    return this.masterDataService.createKelas(dto);
  }

  @Patch('kelas/:id')
  @Roles('ADMIN')
  updateKelas(@Param('id') id: string, @Body() dto: UpdateKelasDto) {
    return this.masterDataService.updateKelas(id, dto);
  }

  @Delete('kelas/:id')
  @Roles('ADMIN')
  removeKelas(@Param('id') id: string) {
    return this.masterDataService.removeKelas(id);
  }

  // --- MATA PELAJARAN (ADMIN) ---
  @Get('mapel')
  @Roles('ADMIN')
  findAllMapel() {
    return this.masterDataService.findAllMapel();
  }

  @Post('mapel')
  @Roles('ADMIN')
  createMapel(@Body() dto: CreateMataPelajaranDto) {
    return this.masterDataService.createMapel(dto);
  }

  @Patch('mapel/:id')
  @Roles('ADMIN')
  updateMapel(@Param('id') id: string, @Body() dto: UpdateMataPelajaranDto) {
    return this.masterDataService.updateMapel(id, dto);
  }

  @Delete('mapel/:id')
  @Roles('ADMIN')
  removeMapel(@Param('id') id: string) {
    return this.masterDataService.removeMapel(id);
  }

  // --- GURU (ADMIN) ---
  @Get('guru')
  @Roles('ADMIN')
  findAllGuru() {
    return this.masterDataService.findAllGuru();
  }

  @Post('guru')
  @Roles('ADMIN')
  createGuru(@Body() dto: CreateGuruDto) {
    return this.masterDataService.createGuru(dto);
  }

  @Patch('guru/:id')
  @Roles('ADMIN')
  updateGuru(@Param('id') id: string, @Body() dto: UpdateGuruDto) {
    return this.masterDataService.updateGuru(id, dto);
  }

  @Delete('guru/:id')
  @Roles('ADMIN')
  removeGuru(@Param('id') id: string) {
    return this.masterDataService.removeGuru(id);
  }

  // --- SISWA (ADMIN) ---
  @Get('siswa')
  @Roles('ADMIN')
  findAllSiswa(@Query('kelasId') kelasId?: string) {
    return this.masterDataService.findAllSiswa(kelasId);
  }

  @Post('siswa')
  @Roles('ADMIN')
  createSiswa(@Body() dto: CreateSiswaDto) {
    return this.masterDataService.createSiswa(dto);
  }

  @Patch('siswa/:id')
  @Roles('ADMIN')
  updateSiswa(@Param('id') id: string, @Body() dto: UpdateSiswaDto) {
    return this.masterDataService.updateSiswa(id, dto);
  }

  @Delete('siswa/:id')
  @Roles('ADMIN')
  removeSiswa(@Param('id') id: string) {
    return this.masterDataService.removeSiswa(id);
  }

  @Get('siswa/template-excel')
  @Roles('ADMIN')
  async downloadTemplate(@Res() res: Response) {
    const buffer = await this.masterDataService.generateSiswaTemplate();
    res.set({
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="template-siswa.xlsx"',
    });
    res.send(buffer);
  }

  @Post('siswa/import-excel')
  @Roles('ADMIN')
  @UseInterceptors(FileInterceptor('file'))
  async importSiswa(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File Excel (.xlsx) wajib diunggah.');
    }
    return this.masterDataService.importSiswaExcel(file.buffer);
  }

  // --- PENUGASAN GURU ---
  @Get('penugasan')
  @Roles('ADMIN')
  findAllPenugasan() {
    return this.masterDataService.findAllPenugasan();
  }

  @Get('penugasan/saya')
  @Roles('GURU')
  findPenugasanSaya(@CurrentUser() user: AuthenticatedUser) {
    if (!user.guruId) return [];
    return this.masterDataService.findPenugasanByGuru(user.guruId);
  }

  @Post('penugasan')
  @Roles('ADMIN')
  createPenugasan(@Body() dto: CreatePenugasanDto) {
    return this.masterDataService.createPenugasan(dto);
  }

  @Delete('penugasan/:id')
  @Roles('ADMIN')
  removePenugasan(@Param('id') id: string) {
    return this.masterDataService.removePenugasan(id);
  }
}