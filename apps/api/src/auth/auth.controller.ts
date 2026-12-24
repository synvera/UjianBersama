import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginSiswaDto, LoginWebDto } from './dto/login.dto';
import { ResetDeviceDto } from './dto/reset-device.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async loginWeb(@Body() dto: LoginWebDto) {
    return this.authService.loginWeb(dto);
  }

  @Post('siswa/login')
  async loginSiswa(@Body() dto: LoginSiswaDto) {
    return this.authService.loginSiswa(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getProfile(user);
  }

  @Post('admin/siswa/:siswaId/reset-device')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async resetSiswaDevice(
    @Param('siswaId') siswaId: string,
    @Body() dto: ResetDeviceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.authService.resetSiswaDevice(siswaId, dto, user);
  }
}