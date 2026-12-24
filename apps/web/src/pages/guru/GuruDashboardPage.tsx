import React, { useEffect, useState } from 'react';
import { BookOpen, FileText, Layers } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';
import type { PenugasanGuru } from '../../types';

interface MataUjianSummary {
  id: string;
  nama: string;
  _count?: { soal: number };
}

export const GuruDashboardPage: React.FC = () => {
  const [penugasan, setPenugasan] = useState<PenugasanGuru[]>([]);
  const [mataUjian, setMataUjian] = useState<MataUjianSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiRequest<PenugasanGuru[]>('/mata-ujian/penugasan-saya').catch(() => []),
      apiRequest<MataUjianSummary[]>('/mata-ujian').catch(() => []),
    ])
      .then(([p, m]) => {
        setPenugasan(Array.isArray(p) ? p : []);
        setMataUjian(Array.isArray(m) ? m : []);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const totalSoal = mataUjian.reduce(
    (sum, item) => sum + (item._count?.soal ?? 0),
    0,
  );

  return (
    <DashboardLayout title="Dashboard Guru">
      {error && <div className="alert-error">{error}</div>}

      <div className="grid-stats" style={{ marginBottom: 24 }}>
        <div className="card stat-card">
          <div className="stat-icon blue">
            <Layers size={22} />
          </div>
          <div>
            <p className="stat-label">Penugasan Mata Pelajaran</p>
            <h3 className="stat-value">{loading ? '...' : penugasan.length}</h3>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon green">
            <BookOpen size={22} />
          </div>
          <div>
            <p className="stat-label">Mata Ujian Milik Saya</p>
            <h3 className="stat-value">{loading ? '...' : mataUjian.length}</h3>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon purple">
            <FileText size={22} />
          </div>
          <div>
            <p className="stat-label">Total Soal Dibuat</p>
            <h3 className="stat-value">{loading ? '...' : totalSoal}</h3>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
          Daftar Penugasan Mata Pelajaran &amp; Kelas/Jurusan
        </h2>
        {loading ? (
          <p style={{ color: 'var(--muted)' }}>Memuat penugasan...</p>
        ) : penugasan.length === 0 ? (
          <p style={{ color: 'var(--muted)' }}>
            Belum ada penugasan dari Admin. Hubungi Admin sekolah untuk
            penetapan Mata Pelajaran dan Kelas/Jurusan.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mata Pelajaran</th>
                  <th>Kelas</th>
                  <th>Jurusan</th>
                </tr>
              </thead>
              <tbody>
                {penugasan.map((item) => (
                  <tr key={item.id}>
                    <td>{item.mataPelajaran?.nama || '-'}</td>
                    <td>{item.kelas?.nama || '-'}</td>
                    <td>{item.jurusan?.nama || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};