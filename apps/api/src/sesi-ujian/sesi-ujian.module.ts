import { Module } from '@nestjs/common';
import { HasilUjianModule } from '../hasil-ujian/hasil-ujian.module';
import { SesiUjianController } from './sesi-ujian.controller';
import { SesiUjianService } from './sesi-ujian.service';

@Module({
  imports: [HasilUjianModule],
  controllers: [SesiUjianController],
  providers: [SesiUjianService],
  exports: [SesiUjianService],
})
export class SesiUjianModule {}