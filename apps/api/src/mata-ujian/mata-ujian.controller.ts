import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { extname, join } from 'path';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { randomUUID } from 'crypto';
import { MataUjianService } from './mata-ujian.service';
import {
  CreateMataUjianDto,
  CreateSoalDto,
  UpdateMataUjianDto,
  UpdateSoalDto,
} from './dto/mata-ujian.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const UPLOAD_SOAL_DIR = join(process.cwd(), 'uploads', 'soal');

@Controller('mata-ujian')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MataUjianController {
  constructor(private readonly mataUjianService: MataUjianService) {}

  // --- ADMIN: HANYA INFORMASI MATA UJIAN (TANPA SOAL & KUNCI) ---
  @Get('admin/info')
  @Roles('ADMIN')
  findAllInfoForAdmin() {
    return this.mataUjianService.findAllInfoForAdmin();
  }

  // --- GURU: CRUD MATA UJIAN MILIK SENDIRI ---
  @Get()
  @Roles('GURU')
  findAllForGuru(@CurrentUser() user: AuthenticatedUser) {
    if (!user.guruId) throw new ForbiddenException('Profil guru tidak valid.');
    return this.mataUjianService.findAllForGuru(user.guruId);
  }

  @Get(':id')
  @Roles('GURU')
  findOneForGuru(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.guruId) throw new ForbiddenException('Profil guru tidak valid.');
    return this.mataUjianService.findOneForGuru(id, user.guruId);
  }

  @Post()
  @Roles('GURU')
  createForGuru(
    @Body() dto: CreateMataUjianDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.guruId) throw new ForbiddenException('Profil guru tidak valid.');
    return this.mataUjianService.createForGuru(user.guruId, dto);
  }

  @Patch(':id')
  @Roles('GURU')
  updateForGuru(
    @Param('id') id: string,
    @Body() dto: UpdateMataUjianDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.guruId) throw new ForbiddenException('Profil guru tidak valid.');
    return this.mataUjianService.updateForGuru(id, user.guruId, dto);
  }

  @Delete(':id')
  @Roles('GURU')
  removeForGuru(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.guruId) throw new ForbiddenException('Profil guru tidak valid.');
    return this.mataUjianService.removeForGuru(id, user.guruId);
  }

  // --- GURU: UPLOAD GAMBAR SOAL (MAKS 2 MB, VOLUME PERSISTEN) ---
  @Post(':id/upload-gambar')
  @Roles('GURU')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: MAX_FILE_SIZE_BYTES,
      },
    }),
  )
  async uploadGambarSoal(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.guruId) throw new ForbiddenException('Profil guru tidak valid.');
    if (!file) {
      throw new BadRequestException('File gambar wajib diunggah.');
    }

    const ext = extname(file.originalname).toLowerCase();
    if (
      !ALLOWED_IMAGE_MIMES.has(file.mimetype) ||
      !ALLOWED_IMAGE_EXTS.has(ext)
    ) {
      throw new BadRequestException(
        'Format gambar harus JPG, JPEG, PNG, atau WEBP.',
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('Ukuran gambar maksimal 2 MB.');
    }

    // Validasi kepemilikan Mata Ujian (Admin & Guru lain ditolak)
    await this.mataUjianService.findOneForGuru(id, user.guruId);

    if (!existsSync(UPLOAD_SOAL_DIR)) {
      mkdirSync(UPLOAD_SOAL_DIR, { recursive: true });
    }

    const filename = `${randomUUID()}${ext}`;
    const filePath = join(UPLOAD_SOAL_DIR, filename);
    writeFileSync(filePath, file.buffer);

    return {
      url: `/uploads/soal/${filename}`,
      filename,
    };
  }

  // --- GURU: CRUD SOAL (ADMIN DITOLAK) ---
  @Get(':id/soal')
  @Roles('GURU')
  findAllSoalForGuru(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.guruId) throw new ForbiddenException('Profil guru tidak valid.');
    return this.mataUjianService.findAllSoalForGuru(id, user.guruId);
  }

  @Post(':id/soal')
  @Roles('GURU')
  createSoalForGuru(
    @Param('id') id: string,
    @Body() dto: CreateSoalDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.guruId) throw new ForbiddenException('Profil guru tidak valid.');
    return this.mataUjianService.createSoalForGuru(id, user.guruId, dto);
  }

  @Patch(':id/soal/:soalId')
  @Roles('GURU')
  updateSoalForGuru(
    @Param('id') id: string,
    @Param('soalId') soalId: string,
    @Body() dto: UpdateSoalDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.guruId) throw new ForbiddenException('Profil guru tidak valid.');
    return this.mataUjianService.updateSoalForGuru(
      id,
      soalId,
      user.guruId,
      dto,
    );
  }

  @Delete(':id/soal/:soalId')
  @Roles('GURU')
  removeSoalForGuru(
    @Param('id') id: string,
    @Param('soalId') soalId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!user.guruId) throw new ForbiddenException('Profil guru tidak valid.');
    return this.mataUjianService.removeSoalForGuru(id, soalId, user.guruId);
  }
}
