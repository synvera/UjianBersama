import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { MasterDataModule } from './master-data/master-data.module';
import { MataUjianModule } from './mata-ujian/mata-ujian.module';
import { PelaksanaanUjianModule } from './pelaksanaan-ujian/pelaksanaan-ujian.module';
import { SesiUjianModule } from './sesi-ujian/sesi-ujian.module';
import { MonitoringModule } from './monitoring/monitoring.module';
import { HasilUjianModule } from './hasil-ujian/hasil-ujian.module';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    MasterDataModule,
    MataUjianModule,
    PelaksanaanUjianModule,
    SesiUjianModule,
    MonitoringModule,
    HasilUjianModule,
  ],
  controllers: [AppController],
})
export class AppModule {}