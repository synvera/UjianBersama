import React, { useEffect, useState } from 'react';
import { Download, KeyRound, RotateCcw, Trash2, Upload } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { API_BASE_URL, apiRequest, tokenStorage } from '../../services/api';
import type { Kelas, Siswa } from '../../types';

export const AdminSiswaPage: React.FC = () => {
  const [siswa, setSiswa] = useState<Siswa[]>([]);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [nis, setNis] = useState('');
  const [kelasId, setKelasId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [importReport, setImportReport] = useState<string>('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    try {
      const [s, k] = await Promise.all([
        apiRequest<Siswa[]>('/master/siswa'),
        apiRequest<Kelas[]>('/master/kelas'),
      ]);
      setSiswa(s);
      setKelas(k);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat siswa.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddSiswa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiRequest('/master/siswa', {
        method: 'POST',
        body: JSON.stringify({
          nama,
          username,
          password,
          nis: nis || undefined,
          kelasId,
        }),
      });
      setNama('');
      setUsername('');
      setPassword('');
      setNis('');
      setSuccess('Siswa berhasil ditambahkan.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menambah siswa.');
    }
  };

  const handleResetDevice = async (siswaItem: Siswa) => {
    if (
      !window.confirm(
        `Reset ikatan perangkat untuk siswa "${siswaItem.user.nama}"?`,
      )
    )
      return;

    const alasan = window.prompt(
      `Masukkan alasan reset perangkat untuk siswa "${siswaItem.user.nama}":`,
    );
    if (!alasan?.trim()) {
      setError('Alasan reset perangkat wajib diisi.');
      return;
    }

    setError('');
    setSuccess('');
    try {
      await apiRequest(`/auth/admin/siswa/${siswaItem.id}/reset-device`, {
        method: 'POST',
        body: JSON.stringify({ alasan: alasan.trim() }),
      });
      setSuccess(`Perangkat untuk ${siswaItem.user.nama} berhasil di-reset.`);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal reset perangkat.');
    }
  };

  const handleResetPassword = async (item: Siswa) => {
    const passwordBaru = window.prompt(
      `Masukkan password baru untuk siswa "${item.user.nama}" (minimal 6 karakter):`,
    );
    if (!passwordBaru) return;
    if (passwordBaru.length < 6) {
      setError('Password baru minimal 6 karakter.');
      return;
    }

    setError('');
    setSuccess('');
    try {
      await apiRequest(`/master/siswa/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ password: passwordBaru }),
      });
      setSuccess(`Password ${item.user.nama} berhasil diubah.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah password.');
    }
  };

  const handleDelete = async (item: Siswa) => {
    if (!window.confirm(`Hapus siswa "${item.user.nama}"?`)) return;
    try {
      await apiRequest(`/master/siswa/${item.id}`, { method: 'DELETE' });
      setSuccess('Siswa berhasil dihapus.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus siswa.');
    }
  };

  const handleDownloadTemplate = () => {
    const token = tokenStorage.get();
    fetch(`${API_BASE_URL}/master/siswa/template-excel`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'template-impor-siswa.xlsx';
        a.click();
        URL.revokeObjectURL(url);
      });
  };

  const handleImport = async () => {
    if (!file) return;
    setError('');
    setSuccess('');
    setImportReport('');
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await apiRequest<{ message?: string; berhasil?: number; gagal?: number }>(
        '/master/siswa/import-excel',
        { method: 'POST', body: formData },
      );
      setImportReport(
        `${res.message || 'Impor selesai.'} Berhasil: ${res.berhasil ?? '-'}, Gagal: ${res.gagal ?? '-'}.`,
      );
      setFile(null);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal mengimpor Excel.');
    }
  };

  return (
    <DashboardLayout title="Data Siswa & Device Binding">
      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}
      {importReport && <div className="alert-success">{importReport}</div>}

      <div className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>
          Impor Data Siswa (Excel)
        </h2>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn-secondary" onClick={handleDownloadTemplate}>
            <Download size={15} style={{ marginRight: 6 }} />
            Unduh Template .xlsx
          </button>
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
          <button type="button" className="btn-primary" disabled={!file} onClick={handleImport}>
            <Upload size={15} style={{ marginRight: 6 }} />
            Impor Excel
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
          Tambah Siswa Manual
        </h2>
        <form onSubmit={handleAddSiswa} className="form-grid">
          <div className="form-group">
            <label>Nama Lengkap</label>
            <input value={nama} onChange={(e) => setNama(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Username</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>NIS / NISN</label>
            <input value={nis} onChange={(e) => setNis(e.target.value)} />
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
          <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: 16 }}>
            <button type="submit" className="btn-primary">Tambah Siswa</button>
          </div>
        </form>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
          Daftar Siswa ({siswa.length})
        </h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>NIS/NISN</th>
                <th>Nama</th>
                <th>Username</th>
                <th>Kelas</th>
                <th>Status Perangkat</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {siswa.map((s) => (
                <tr key={s.id}>
                  <td>{s.nis || '-'}</td>
                  <td>{s.user.nama}</td>
                  <td>@{s.user.username}</td>
                  <td>{s.kelas?.nama || '-'}</td>
                  <td>
                    {s.deviceId ? (
                      <span className="badge-status">Terikat</span>
                    ) : (
                      <span className="badge-id">Belum Terikat</span>
                    )}
                  </td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => handleResetPassword(s)}
                      title="Reset Password"
                    >
                      <KeyRound size={14} style={{ marginRight: 4 }} />
                      Reset Password
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => handleResetDevice(s)}
                      title="Reset Ikatan Perangkat"
                    >
                      <RotateCcw size={14} style={{ marginRight: 4 }} />
                      Reset HP
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => handleDelete(s)}
                    >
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