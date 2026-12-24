import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';

interface MataUjianInfo {
  id: string;
  nama: string;
  status?: string;
  jumlahSoal?: number;
  createdAt: string;
  updatedAt: string;
  guru?: { user?: { nama: string } };
  mataPelajaran?: { nama: string };
  kelas?: { nama: string };
  jurusan?: { nama: string } | null;
  _count?: { soal: number };
}

export const AdminMataUjianPage: React.FC = () => {
  const [list, setList] = useState<MataUjianInfo[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<MataUjianInfo[]>('/mata-ujian/admin/info')
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Gagal memuat informasi.'),
      );
  }, []);

  return (
    <DashboardLayout title="Informasi Mata Ujian (Tanpa Isi Soal)">
      {error && <div className="alert-error">{error}</div>}
      <div className="card">
        <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 14 }}>
          Sesuai aturan privasi soal UjianBersama, Admin hanya melihat informasi
          ringkas Mata Ujian tanpa daftar soal maupun kunci jawaban.
        </p>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama Mata Ujian</th>
                <th>Mata Pelajaran</th>
                <th>Guru Pemilik</th>
                <th>Kelas/Jurusan</th>
                <th>Jumlah Soal</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {list.map((item) => (
                <tr key={item.id}>
                  <td><code>{item.id.slice(0, 8)}</code></td>
                  <td>{item.nama}</td>
                  <td>{item.mataPelajaran?.nama || '-'}</td>
                  <td>{item.guru?.user?.nama || '-'}</td>
                  <td>
                    {item.kelas?.nama || '-'}
                    {item.jurusan?.nama ? ` / ${item.jurusan.nama}` : ''}
                  </td>
                  <td>{item.jumlahSoal ?? item._count?.soal ?? 0}</td>
                  <td><span className="badge-status">{item.status || 'SIAP'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};