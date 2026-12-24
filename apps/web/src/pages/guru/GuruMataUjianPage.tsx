import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit, FilePlus2, Plus, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';
import type { PenugasanGuru } from '../../types';

interface MataUjianItem {
  id: string;
  nama: string;
  status?: string;
  createdAt: string;
  updatedAt: string;
  guru?: { user?: { nama: string } };
  mataPelajaran?: { id: string; nama: string };
  kelas?: { id: string; nama: string };
  jurusan?: { id: string; nama: string } | null;
  _count?: { soal: number };
}

export const GuruMataUjianPage: React.FC = () => {
  const navigate = useNavigate();
  const [list, setList] = useState<MataUjianItem[]>([]);
  const [penugasan, setPenugasan] = useState<PenugasanGuru[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form create/edit
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nama, setNama] = useState('');
  const [selectedPenugasanId, setSelectedPenugasanId] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [m, p] = await Promise.all([
        apiRequest<MataUjianItem[]>('/mata-ujian'),
        apiRequest<PenugasanGuru[]>('/master/penugasan/saya'),
      ]);
      setList(Array.isArray(m) ? m : []);
      setPenugasan(Array.isArray(p) ? p : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setNama('');
    setSelectedPenugasanId('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!nama.trim()) {
      setError('Nama Mata Ujian wajib diisi.');
      return;
    }

    const picked = penugasan.find((p) => p.id === selectedPenugasanId);
    if (!editingId && !picked) {
      setError('Pilih penugasan Mata Pelajaran & Kelas/Jurusan terlebih dahulu.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/mata-ujian/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            nama: nama.trim(),
            ...(picked
              ? {
                  mataPelajaranId: picked.mataPelajaranId,
                  kelasId: picked.kelasId,
                  jurusanId: picked.jurusanId ?? null,
                }
              : {}),
          }),
        });
        setSuccess('Mata Ujian berhasil diperbarui.');
      } else if (picked) {
        await apiRequest('/mata-ujian', {
          method: 'POST',
          body: JSON.stringify({
            nama: nama.trim(),
            mataPelajaranId: picked.mataPelajaranId,
            kelasId: picked.kelasId,
            jurusanId: picked.jurusanId ?? null,
          }),
        });
        setSuccess('Mata Ujian berhasil dibuat.');
      }
      resetForm();
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item: MataUjianItem) => {
    setEditingId(item.id);
    setNama(item.nama);
    const match = penugasan.find(
      (p) =>
        p.mataPelajaranId === item.mataPelajaran?.id &&
        p.kelasId === item.kelas?.id,
    );
    setSelectedPenugasanId(match?.id || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (item: MataUjianItem) => {
    const ok = window.confirm(
      `Yakin ingin menghapus Mata Ujian "${item.nama}"?`,
    );
    if (!ok) return;

    setError('');
    setSuccess('');
    try {
      await apiRequest(`/mata-ujian/${item.id}`, { method: 'DELETE' });
      setSuccess('Mata Ujian berhasil dihapus.');
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus.');
    }
  };

  return (
    <DashboardLayout title="Mata Ujian Saya">
      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
          {editingId ? 'Edit Mata Ujian' : 'Buat Mata Ujian Baru'}
        </h2>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label>Nama Mata Ujian</label>
            <input
              type="text"
              placeholder="Contoh: Ujian Matematika Tengah Semester"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Penugasan (Mata Pelajaran — Kelas / Jurusan)</label>
            <select
              value={selectedPenugasanId}
              onChange={(e) => setSelectedPenugasanId(e.target.value)}
              required={!editingId}
            >
              <option value="">-- Pilih Penugasan --</option>
              {penugasan.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.mataPelajaran?.nama} — {p.kelas?.nama}
                  {p.jurusan?.nama ? ` (${p.jurusan.nama})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <button type="submit" className="btn-primary" disabled={saving}>
              <Plus size={16} style={{ marginRight: 6 }} />
              {saving
                ? 'Menyimpan...'
                : editingId
                  ? 'Simpan Perubahan'
                  : 'Buat Mata Ujian'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={resetForm}
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </div>

      {loading ? (
        <p style={{ color: 'var(--muted)' }}>Memuat daftar Mata Ujian...</p>
      ) : list.length === 0 ? (
        <div className="card">
          <p style={{ color: 'var(--muted)' }}>
            Belum ada Mata Ujian. Gunakan formulir di atas untuk membuat Mata
            Ujian pertama Anda.
          </p>
        </div>
      ) : (
        <div className="exam-card-grid">
          {list.map((item) => (
            <div key={item.id} className="card exam-card">
              <div className="exam-card-head">
                <span className="badge-id">ID: {item.id.slice(0, 8)}</span>
                <span className="badge-status">
                  {item.status || 'DRAFT'}
                </span>
              </div>
              <h3 className="exam-card-title">{item.nama}</h3>
              <div className="exam-card-meta">
                <p>
                  <strong>Mata Pelajaran:</strong>{' '}
                  {item.mataPelajaran?.nama || '-'}
                </p>
                <p>
                  <strong>Kelas/Jurusan:</strong> {item.kelas?.nama || '-'}
                  {item.jurusan?.nama ? ` / ${item.jurusan.nama}` : ''}
                </p>
                <p>
                  <strong>Guru Pembuat:</strong>{' '}
                  {item.guru?.user?.nama || 'Saya'}
                </p>
                <p>
                  <strong>Jumlah Soal:</strong> {item._count?.soal ?? 0} Soal
                </p>
                <p>
                  <strong>Dibuat:</strong>{' '}
                  {new Date(item.createdAt).toLocaleDateString('id-ID')}
                </p>
                <p>
                  <strong>Diperbarui:</strong>{' '}
                  {new Date(item.updatedAt).toLocaleDateString('id-ID')}
                </p>
              </div>
              <div className="exam-card-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() =>
                    navigate(`/guru/mata-ujian/${item.id}/soal`)
                  }
                >
                  <FilePlus2 size={15} style={{ marginRight: 6 }} />
                  Input Soal
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleEdit(item)}
                >
                  <Edit size={15} style={{ marginRight: 4 }} />
                  Edit
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => handleDelete(item)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};