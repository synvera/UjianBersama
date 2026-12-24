import { Module } from '@nestjs/common';
import { HasilUjianController } from './hasil-ujian.controller';
import { HasilUjianService } from './hasil-ujian.service';

@Module({
  controllers: [HasilUjianController],
  providers: [HasilUjianService],
  exports: [HasilUjianService],
})
export class HasilUjianModule {}