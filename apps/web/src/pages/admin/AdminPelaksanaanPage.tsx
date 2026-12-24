import React, { useEffect, useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';
import type { Kelas } from '../../types';

interface MataUjianInfo {
  id: string;
  nama: string;
  jumlahSoal?: number;
  _count?: { soal: number };
}

interface PelaksanaanItem {
  id: string;
  nama: string;
  waktuMulai: string;
  waktuSelesai: string;
  durasiMenit: number;
  mataUjian?: { nama: string };
  kodeUjian?: { kode: string; status: string } | null;
  kelasPeserta?: { kelas: { nama: string } }[];
}

export const AdminPelaksanaanPage: React.FC = () => {
  const [list, setList] = useState<PelaksanaanItem[]>([]);
  const [mataUjian, setMataUjian] = useState<MataUjianInfo[]>([]);
  const [kelas, setKelas] = useState<Kelas[]>([]);

  const [nama, setNama] = useState('');
  const [mataUjianId, setMataUjianId] = useState('');
  const [selectedKelasIds, setSelectedKelasIds] = useState<string[]>([]);
  const [waktuMulai, setWaktuMulai] = useState('');
  const [waktuSelesai, setWaktuSelesai] = useState('');
  const [durasiMenit, setDurasiMenit] = useState('90');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    try {
      const [p, m, k] = await Promise.all([
        apiRequest<PelaksanaanItem[]>('/pelaksanaan-ujian'),
        apiRequest<MataUjianInfo[]>('/mata-ujian/admin/info'),
        apiRequest<Kelas[]>('/master/kelas'),
      ]);
      setList(p);
      setMataUjian(m.filter((item) => (item.jumlahSoal ?? item._count?.soal ?? 0) >= 1));
      setKelas(k);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleKelas = (id: string) => {
    setSelectedKelasIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (selectedKelasIds.length === 0) {
      setError('Pilih minimal 1 kelas peserta.');
      return;
    }
    try {
      await apiRequest('/pelaksanaan-ujian', {
        method: 'POST',
        body: JSON.stringify({
          nama,
          mataUjianId,
          kelasIds: selectedKelasIds,
          waktuMulai: new Date(waktuMulai).toISOString(),
          waktuSelesai: new Date(waktuSelesai).toISOString(),
          durasiMenit: Number(durasiMenit),
        }),
      });
      setNama('');
      setSelectedKelasIds([]);
      setSuccess('Pelaksanaan ujian & snapshot soal berhasil dibuat.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pelaksanaan.');
    }
  };

  const handleHapusKode = async (id: string) => {
    if (
      !window.confirm(
        'Hapus kode ujian? Penghapusan kode hanya mencegah siswa baru masuk dan tidak menghentikan sesi aktif.',
      )
    )
      return;
    try {
      await apiRequest(`/pelaksanaan-ujian/${id}/hapus-kode`, { method: 'POST' });
      setSuccess('Kode ujian berhasil dihapus.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus kode.');
    }
  };

  const handleCopy = (kode: string) => {
    navigator.clipboard.writeText(kode);
    setSuccess(`Kode ${kode} disalin ke clipboard.`);
  };

  return (
    <DashboardLayout title="Pelaksanaan Ujian & Kode 6 Digit">
      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
          Buat Pelaksanaan Ujian Baru
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Nama Pelaksanaan Ujian</label>
              <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Contoh: STS Matematika 12" required />
            </div>
            <div className="form-group">
              <label>Mata Ujian (Minimal 1 Soal)</label>
              <select value={mataUjianId} onChange={(e) => setMataUjianId(e.target.value)} required>
                <option value="">-- Pilih Mata Ujian --</option>
                {mataUjian.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nama} ({m.jumlahSoal ?? m._count?.soal ?? 0} soal)
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Waktu Mulai</label>
              <input type="datetime-local" value={waktuMulai} onChange={(e) => setWaktuMulai(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Waktu Selesai</label>
              <input type="datetime-local" value={waktuSelesai} onChange={(e) => setWaktuSelesai(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Durasi (Menit)</label>
              <input type="number" value={durasiMenit} onChange={(e) => setDurasiMenit(e.target.value)} required />
            </div>
          </div>

          <div className="form-group">
            <label>Pilih Kelas Peserta (Multi-Select)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {kelas.map((k) => (
                <label
                  key={k.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedKelasIds.includes(k.id)}
                    onChange={() => toggleKelas(k.id)}
                  />
                  {k.nama}
                </label>
              ))}
            </div>
          </div>

          <button type="submit" className="btn-primary">Buat Ujian &amp; Terbitkan Kode</button>
        </form>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
          Daftar Pelaksanaan Ujian ({list.length})
        </h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama Ujian</th>
                <th>Mata Ujian</th>
                <th>Durasi</th>
                <th>Kode 6 Digit</th>
                <th>Status Kode</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td>{p.nama}</td>
                  <td>{p.mataUjian?.nama || '-'}</td>
                  <td>{p.durasiMenit} menit</td>
                  <td>
                    <strong style={{ letterSpacing: 2 }}>
                      {p.kodeUjian?.kode || '-'}
                    </strong>
                  </td>
                  <td>
                    <span className="badge-status">
                      {p.kodeUjian?.status || '-'}
                    </span>
                  </td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    {p.kodeUjian?.kode && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => handleCopy(p.kodeUjian!.kode)}
                      >
                        <Copy size={14} style={{ marginRight: 4 }} />
                        Salin
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => handleHapusKode(p.id)}
                    >
                      <Trash2 size={14} style={{ marginRight: 4 }} />
                      Hapus Kode
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};