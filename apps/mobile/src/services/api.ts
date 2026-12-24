import { storage } from './storage';
import {
  ExamVerificationInfo,
  SesiUjianData,
  SiswaUser,
} from '../types';

// Contoh: EXPO_PUBLIC_API_BASE_URL=http://192.168.1.10:8090/api
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.248.254.52:8090/api';

async function request<T>(
  path: string,
  options: RequestInit = {},
  useAuth = true,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (useAuth) {
    const token = await storage.getToken();
    const deviceId = await storage.getOrCreateDeviceId();
    if (token) headers.Authorization = `Bearer ${token}`;
    headers['x-device-id'] = deviceId;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = Array.isArray(data?.message)
      ? data.message.join(', ')
      : data?.message || 'Terjadi kesalahan pada server.';
    throw new Error(msg);
  }

  return data as T;
}

export const api = {
  async loginSiswa(username: string, password: string) {
    const deviceId = await storage.getOrCreateDeviceId();
    return request<{ accessToken: string; user: SiswaUser }>(
      '/auth/siswa/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password, deviceId }),
      },
      false,
    );
  },

  async getMe() {
    return request<SiswaUser>('/auth/me', { method: 'GET' });
  },

  async validasiKodeUjian(kode: string) {
    return request<ExamVerificationInfo>('/pelaksanaan-ujian/validasi-kode', {
      method: 'POST',
      body: JSON.stringify({ kode }),
    });
  },

  async mulaiSesi(kode: string) {
    const deviceId = await storage.getOrCreateDeviceId();
    return request<SesiUjianData>('/sesi-ujian/mulai', {
      method: 'POST',
      body: JSON.stringify({ kode, deviceId }),
    });
  },

  async getDetailSesi(sesiId: string) {
    return request<SesiUjianData>(`/sesi-ujian/${sesiId}`, { method: 'GET' });
  },

  async simpanJawaban(
    sesiId: string,
    soalSnapshotId: string,
    pilihanIds: string[],
    raguRagu: boolean,
  ) {
    return request(`/sesi-ujian/${sesiId}/jawaban`, {
      method: 'POST',
      body: JSON.stringify({ soalSnapshotId, pilihanIds, raguRagu }),
    });
  },

  async laporPelanggaran(
    sesiId: string,
    jenis: 'PINDAH_APLIKASI' | 'BACKGROUND' | 'SPLIT_SCREEN' | 'LAINNYA',
    keterangan?: string,
  ) {
    return request<{
      pelanggaranKe: number;
      terkunci: boolean;
      status: string;
      message: string;
    }>(`/sesi-ujian/${sesiId}/pelanggaran`, {
      method: 'POST',
      body: JSON.stringify({ jenis, keterangan }),
    });
  },

  async laporKendalaTeknis(sesiId: string, keterangan?: string) {
    return request(`/sesi-ujian/${sesiId}/kendala-teknis`, {
      method: 'POST',
      body: JSON.stringify({ keterangan }),
    });
  },

  async selesaikanSesi(sesiId: string) {
    return request(`/sesi-ujian/${sesiId}/selesai`, { method: 'POST' });
  },
};

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  if (/^(https?:|data:|file:)/i.test(url)) return url;
  const origin = API_BASE_URL.replace(/\/api\/?$/, "");
  return url.startsWith("/") ? `${origin}${url}` : `${origin}/${url}`;
}
