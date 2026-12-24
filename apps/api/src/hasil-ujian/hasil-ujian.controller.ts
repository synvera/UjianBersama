import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { HasilUjianService } from './hasil-ujian.service';
import { UpdateKehadiranDto } from './dto/hasil-ujian.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('hasil-ujian')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class HasilUjianController {
  constructor(private readonly hasilUjianService: HasilUjianService) {}

  @Post('pelaksanaan/:pelaksanaanUjianId/hitung')
  hitungNilai(@Param('pelaksanaanUjianId') pelaksanaanUjianId: string) {
    return this.hasilUjianService.hitungNilaiPelaksanaan(pelaksanaanUjianId);
  }

  @Get('pelaksanaan/:pelaksanaanUjianId')
  getHasilPerKelas(@Param('pelaksanaanUjianId') pelaksanaanUjianId: string) {
    return this.hasilUjianService.getHasilPerKelas(pelaksanaanUjianId);
  }

  @Patch('pelaksanaan/:pelaksanaanUjianId/siswa/:siswaId/kehadiran')
  updateKehadiran(
    @Param('pelaksanaanUjianId') pelaksanaanUjianId: string,
    @Param('siswaId') siswaId: string,
    @Body() dto: UpdateKehadiranDto,
  ) {
    return this.hasilUjianService.updateKehadiran(
      pelaksanaanUjianId,
      siswaId,
      dto,
    );
  }

  @Get('pelaksanaan/:pelaksanaanUjianId/kelas/:kelasId/export')
  async exportExcel(
    @Param('pelaksanaanUjianId') pelaksanaanUjianId: string,
    @Param('kelasId') kelasId: string,
    @Res() res: Response,
  ) {
    const { filename, buffer } =
      await this.hasilUjianService.exportKelasToExcel(
        pelaksanaanUjianId,
        kelasId,
      );

    res.set({
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length,
    });
    res.send(buffer);
  }
}