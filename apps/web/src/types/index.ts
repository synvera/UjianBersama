export type Role = 'ADMIN' | 'GURU' | 'SISWA';

export interface AuthUser {
  userId: string;
  username: string;
  nama: string;
  role: Role;
  adminId?: string | null;
  guruId?: string | null;
  siswaId?: string | null;
  kelasId?: string | null;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export interface Jurusan {
  id: string;
  nama: string;
  kode: string;
}

export interface Kelas {
  id: string;
  nama: string;
  tingkat: number;
  jurusanId?: string | null;
  jurusan?: Jurusan | null;
}

export interface MataPelajaran {
  id: string;
  nama: string;
  kode: string;
}

export interface Guru {
  id: string;
  nip?: string | null;
  user: {
    id: string;
    username: string;
    nama: string;
    isActive: boolean;
  };
}

export interface Siswa {
  id: string;
  nis?: string | null;
  kelasId: string;
  kelas: { id: string; nama: string };
  deviceId?: string | null;
  deviceBoundAt?: string | null;
  user: {
    id: string;
    username: string;
    nama: string;
    isActive: boolean;
  };
}

export interface PenugasanGuru {
  id: string;
  guruId: string;
  mataPelajaranId: string;
  kelasId: string;
  jurusanId?: string | null;
  guru?: { id: string; user: { nama: string } };
  mataPelajaran: MataPelajaran;
  kelas: Kelas;
  jurusan?: Jurusan | null;
}