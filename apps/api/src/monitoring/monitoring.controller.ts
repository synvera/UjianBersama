import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { MonitoringService } from './monitoring.service';
import { KeputusanSesiDto } from './dto/monitoring.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';

@Controller('monitoring')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class MonitoringController {
  constructor(private readonly monitoringService: MonitoringService) {}

  @Get('pelaksanaan/:pelaksanaanUjianId')
  getMonitoring(@Param('pelaksanaanUjianId') pelaksanaanUjianId: string) {
    return this.monitoringService.getMonitoringByPelaksanaan(pelaksanaanUjianId);
  }

  @Sse('pelaksanaan/:pelaksanaanUjianId/stream')
  streamMonitoring(
    @Param('pelaksanaanUjianId') pelaksanaanUjianId: string,
  ): Observable<MessageEvent> {
    return this.monitoringService.getEventStream(pelaksanaanUjianId);
  }

  @Post('sesi/:sesiId/keputusan')
  prosesKeputusan(
    @Param('sesiId') sesiId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: KeputusanSesiDto,
  ) {
    return this.monitoringService.prosesKeputusanSesi(sesiId, user.adminId, dto);
  }
}