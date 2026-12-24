import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';
import type {
  Guru,
  Jurusan,
  Kelas,
  MataPelajaran,
  PenugasanGuru,
} from '../../types';

export const AdminPenugasanPage: React.FC = () => {
  const [list, setList] = useState<PenugasanGuru[]>([]);
  const [guru, setGuru] = useState<Guru[]>([]);
  const [mapel, setMapel] = useState<MataPelajaran[]>([]);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [jurusan, setJurusan] = useState<Jurusan[]>([]);

  const [guruId, setGuruId] = useState('');
  const [mapelId, setMapelId] = useState('');
  const [kelasId, setKelasId] = useState('');
  const [jurusanId, setJurusanId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = async () => {
    try {
      const [p, g, m, k, j] = await Promise.all([
        apiRequest<PenugasanGuru[]>('/master/penugasan'),
        apiRequest<Guru[]>('/master/guru'),
        apiRequest<MataPelajaran[]>('/master/mapel'),
        apiRequest<Kelas[]>('/master/kelas'),
        apiRequest<Jurusan[]>('/master/jurusan'),
      ]);
      setList(p);
      setGuru(g);
      setMapel(m);
      setKelas(k);
      setJurusan(j);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat penugasan.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiRequest('/master/penugasan', {
        method: 'POST',
        body: JSON.stringify({
          guruId,
          mataPelajaranId: mapelId,
          kelasId,
          jurusanId: jurusanId || null,
        }),
      });
      setSuccess('Penugasan Guru berhasil disimpan.');
      loadAll();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan penugasan (kombinasi mungkin sudah ditugaskan).',
      );
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Yakin ingin menghapus penugasan ini?')) return;
    try {
      await apiRequest(`/master/penugasan/${id}`, { method: 'DELETE' });
      setSuccess('Penugasan berhasil dihapus.');
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus penugasan.');
    }
  };

  return (
    <DashboardLayout title="Penugasan Guru">
      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
          Tetapkan Penugasan Baru
        </h2>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label>Guru</label>
            <select value={guruId} onChange={(e) => setGuruId(e.target.value)} required>
              <option value="">-- Pilih Guru --</option>
              {guru.map((g) => (
                <option key={g.id} value={g.id}>{g.user.nama}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Mata Pelajaran</label>
            <select value={mapelId} onChange={(e) => setMapelId(e.target.value)} required>
              <option value="">-- Pilih Mata Pelajaran --</option>
              {mapel.map((m) => (
                <option key={m.id} value={m.id}>{m.nama}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Kelas</label>
            <select value={kelasId} onChange={(e) => setKelasId(e.target.value)} required>
              <option value="">-- Pilih Kelas --</option>
              {kelas.map((k) => (
                <option key={k.id} value={k.id}>{k.nama}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Jurusan (Opsional)</label>
            <select value={jurusanId} onChange={(e) => setJurusanId(e.target.value)}>
              <option value="">-- Tanpa Jurusan --</option>
              {jurusan.map((j) => (
                <option key={j.id} value={j.id}>{j.nama}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: 16 }}>
            <button type="submit" className="btn-primary">Simpan Penugasan</button>
          </div>
        </form>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
          Daftar Penugasan Aktif ({list.length})
        </h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Guru</th>
                <th>Mata Pelajaran</th>
                <th>Kelas</th>
                <th>Jurusan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {list.map((item) => (
                <tr key={item.id}>
                  <td>{item.guru?.user?.nama || '-'}</td>
                  <td>{item.mataPelajaran?.nama || '-'}</td>
                  <td>{item.kelas?.nama || '-'}</td>
                  <td>{item.jurusan?.nama || '-'}</td>
                  <td>
                    <button type="button" className="btn-danger" onClick={() => handleDelete(item.id)}>
                      <Trash2 size={14} />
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