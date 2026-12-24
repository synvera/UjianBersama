ALTER TABLE `Soal`
    ADD COLUMN `gambarPosisi` VARCHAR(191) NOT NULL DEFAULT 'center';

ALTER TABLE `SoalSnapshot`
    ADD COLUMN `gambarPosisi` VARCHAR(191) NOT NULL DEFAULT 'center';
