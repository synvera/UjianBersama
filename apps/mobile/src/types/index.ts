export type JenisSoal = 'PG' | 'PGK' | 'BENAR_SALAH';

export interface SiswaUser {
  id: string;
  username: string;
  nama: string;
  role: 'SISWA';
  siswaId?: string | null;
  kelas?: string | null;
  kelasId?: string | null;
  nis?: string | null;
}

export interface ExamVerificationInfo {
  pelaksanaanUjianId: string;
  kode: string;
  namaMataPelajaran: string;
  namaUjian: string;
  kelasUjian: string;
  jumlahSoal: number;
  durasiMenit: number;
  waktuMulai: string;
  waktuSelesai: string;
}

export interface PilihanSnapshot {
  id: string;
  teks: string;
  gambarUrl?: string | null;
  urutanAsli: number;
}

export interface SoalUjianItem {
  nomor: number;
  id: string;
  jenis: JenisSoal;
  pertanyaan: string;
  gambarUrl?: string | null;
  gambarPosisi?: 'left' | 'center' | 'right';
  pilihan: PilihanSnapshot[];
  jawabanTersimpan: string[];
  raguRagu: boolean;
}

export interface SesiUjianData {
  sesiId: string;
  namaUjian: string;
  namaMataPelajaran: string;
  status: 'BELUM_MENGIKUTI' | 'SEDANG_MENGERJAKAN' | 'BELUM_SELESAI' | 'SELESAI';
  waktuMulai: string;
  batasAkhir: string;
  waktuServerSekarang: string;
  sisaDetik: number;
  jumlahPelanggaran: number;
  adaKendalaTeknis: boolean;
  totalSoal: number;
  soal: SoalUjianItem[];
}

export type RootStackParamList = {
  Welcome: undefined;
  Login: undefined;
  ExamCode: undefined;
  ExamVerification: { info: ExamVerificationInfo };
  Exam: { kode: string; sesiAwal?: SesiUjianData };
  ExamCompleted: { namaUjian: string };
  Profile: undefined;
};