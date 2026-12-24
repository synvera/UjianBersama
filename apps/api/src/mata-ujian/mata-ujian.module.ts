import { Module } from '@nestjs/common';
import { MataUjianController } from './mata-ujian.controller';
import { MataUjianService } from './mata-ujian.service';

@Module({
  controllers: [MataUjianController],
  providers: [MataUjianService],
  exports: [MataUjianService],
})
export class MataUjianModule {}