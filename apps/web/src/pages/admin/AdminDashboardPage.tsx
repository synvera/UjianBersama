import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Layers,
  UserCheck,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';

interface Counts {
  siswa: number;
  guru: number;
  kelas: number;
  mapel: number;
  mataUjian: number;
  pelaksanaan: number;
}

export const AdminDashboardPage: React.FC = () => {
  const [counts, setCounts] = useState<Counts>({
    siswa: 0,
    guru: 0,
    kelas: 0,
    mapel: 0,
    mataUjian: 0,
    pelaksanaan: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<unknown[]>('/master/siswa').catch(() => []),
      apiRequest<unknown[]>('/master/guru').catch(() => []),
      apiRequest<unknown[]>('/master/kelas').catch(() => []),
      apiRequest<unknown[]>('/master/mapel').catch(() => []),
      apiRequest<unknown[]>('/mata-ujian/admin/info').catch(() => []),
      apiRequest<unknown[]>('/pelaksanaan-ujian').catch(() => []),
    ])
      .then(([siswa, guru, kelas, mapel, mataUjian, pelaksanaan]) => {
        setCounts({
          siswa: Array.isArray(siswa) ? siswa.length : 0,
          guru: Array.isArray(guru) ? guru.length : 0,
          kelas: Array.isArray(kelas) ? kelas.length : 0,
          mapel: Array.isArray(mapel) ? mapel.length : 0,
          mataUjian: Array.isArray(mataUjian) ? mataUjian.length : 0,
          pelaksanaan: Array.isArray(pelaksanaan) ? pelaksanaan.length : 0,
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const items = [
    { label: 'Total Siswa', value: counts.siswa, icon: Users, color: 'blue' },
    { label: 'Total Guru', value: counts.guru, icon: UserCheck, color: 'green' },
    { label: 'Total Kelas', value: counts.kelas, icon: Layers, color: 'purple' },
    {
      label: 'Mata Pelajaran',
      value: counts.mapel,
      icon: GraduationCap,
      color: 'blue',
    },
    {
      label: 'Mata Ujian (Info)',
      value: counts.mataUjian,
      icon: BookOpen,
      color: 'green',
    },
    {
      label: 'Pelaksanaan Ujian',
      value: counts.pelaksanaan,
      icon: ClipboardCheck,
      color: 'purple',
    },
  ];

  return (
    <DashboardLayout title="Dashboard Admin">
      <div className="grid-stats">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card stat-card">
              <div className={`stat-icon ${item.color}`}>
                <Icon size={22} />
              </div>
              <div>
                <p className="stat-label">{item.label}</p>
                <h3 className="stat-value">
                  {loading ? '...' : item.value}
                </h3>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>
          Ringkasan Pengelolaan UjianBersama
        </h2>
        <p style={{ color: 'var(--muted)', fontSize: 14 }}>
          Gunakan menu di sebelah kiri untuk mengelola Master Data, Penugasan
          Guru, Data Siswa (termasuk Impor Excel dan Reset Perangkat),
          Pelaksanaan Ujian &amp; Kode 6 Digit, Monitoring Real-Time, serta
          Hasil Ujian per kelas dan ekspor <code>.xlsx</code>.
        </p>
      </div>
    </DashboardLayout>
  );
};