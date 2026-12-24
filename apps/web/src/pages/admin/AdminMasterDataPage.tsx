import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';
import type { Guru, Jurusan, Kelas, MataPelajaran } from '../../types';

type Tab = 'jurusan' | 'kelas' | 'mapel' | 'guru';

export const AdminMasterDataPage: React.FC = () => {
  const [tab, setTab] = useState<Tab>('jurusan');
  const [jurusan, setJurusan] = useState<Jurusan[]>([]);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [mapel, setMapel] = useState<MataPelajaran[]>([]);
  const [guru, setGuru] = useState<Guru[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form states
  const [jNama, setJNama] = useState('');
  const [jKode, setJKode] = useState('');
  const [kNama, setKNama] = useState('');
  const [kTingkat, setKTingkat] = useState('10');
  const [kJurusanId, setKJurusanId] = useState('');
  const [mNama, setMNama] = useState('');
  const [mKode, setMKode] = useState('');
  const [gNama, setGNama] = useState('');
  const [gUsername, setGUsername] = useState('');
  const [gPassword, setGPassword] = useState('');
  const [gNip, setGNip] = useState('');

  const loadAll = async () => {
    try {
      const [j, k, m, g] = await Promise.all([
        apiRequest<Jurusan[]>('/master/jurusan'),
        apiRequest<Kelas[]>('/master/kelas'),
        apiRequest<MataPelajaran[]>('/master/mapel'),
        apiRequest<Guru[]>('/master/guru'),
      ]);
      setJurusan(j);
      setKelas(k);
      setMapel(m);
      setGuru(g);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat master data.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const flash = (msg: string) => {
    setError('');
    setSuccess(msg);
  };

  const handleAddJurusan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/master/jurusan', {
        method: 'POST',
        body: JSON.stringify({ nama: jNama, kode: jKode }),
      });
      setJNama('');
      setJKode('');
      flash('Jurusan berhasil ditambahkan.');
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menambah jurusan.');
    }
  };

  const handleAddKelas = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/master/kelas', {
        method: 'POST',
        body: JSON.stringify({
          nama: kNama,
          tingkat: String(kTingkat).trim(),
          jurusanId: kJurusanId || null,
        }),
      });
      setKNama('');
      setKJurusanId('');
      flash('Kelas berhasil ditambahkan.');
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menambah kelas.');
    }
  };

  const handleAddMapel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/master/mapel', {
        method: 'POST',
        body: JSON.stringify({ nama: mNama, kode: mKode }),
      });
      setMNama('');
      setMKode('');
      flash('Mata Pelajaran berhasil ditambahkan.');
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menambah mapel.');
    }
  };

  const handleAddGuru = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/master/guru', {
        method: 'POST',
        body: JSON.stringify({
          nama: gNama,
          username: gUsername,
          password: gPassword,
          nip: gNip || undefined,
        }),
      });
      setGNama('');
      setGUsername('');
      setGPassword('');
      setGNip('');
      flash('Guru berhasil ditambahkan.');
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menambah guru.');
    }
  };

  const handleDelete = async (endpoint: string, label: string) => {
    if (!window.confirm(`Yakin ingin menghapus ${label}?`)) return;
    try {
      await apiRequest(endpoint, { method: 'DELETE' });
      flash(`${label} berhasil dihapus.`);
      loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus data.');
    }
  };

  return (
    <DashboardLayout title="Master Data">
      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {(['jurusan', 'kelas', 'mapel', 'guru'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            className={tab === t ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setTab(t)}
          >
            {t === 'jurusan'
              ? 'Jurusan (Opsional)'
              : t === 'kelas'
                ? 'Kelas'
                : t === 'mapel'
                  ? 'Mata Pelajaran'
                  : 'Guru'}
          </button>
        ))}
      </div>

      {tab === 'jurusan' && (
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
            Data Jurusan
          </h2>
          <form onSubmit={handleAddJurusan} className="form-grid" style={{ marginBottom: 20 }}>
            <div className="form-group">
              <label>Nama Jurusan</label>
              <input value={jNama} onChange={(e) => setJNama(e.target.value)} placeholder="Contoh: Rekayasa Perangkat Lunak" required />
            </div>
            <div className="form-group">
              <label>Kode</label>
              <input value={jKode} onChange={(e) => setJKode(e.target.value)} placeholder="RPL" required />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: 16 }}>
              <button type="submit" className="btn-primary">Tambah Jurusan</button>
            </div>
          </form>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Kode</th><th>Nama Jurusan</th><th>Aksi</th></tr></thead>
              <tbody>
                {jurusan.map((item) => (
                  <tr key={item.id}>
                    <td>{item.kode}</td>
                    <td>{item.nama}</td>
                    <td>
                      <button type="button" className="btn-danger" onClick={() => handleDelete(`/master/jurusan/${item.id}`, item.nama)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'kelas' && (
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
            Data Kelas
          </h2>
          <form onSubmit={handleAddKelas} className="form-grid" style={{ marginBottom: 20 }}>
            <div className="form-group">
              <label>Nama Kelas</label>
              <input value={kNama} onChange={(e) => setKNama(e.target.value)} placeholder="Contoh: 12 RPL 1" required />
            </div>
            <div className="form-group">
              <label>Tingkat</label>
              <input type="number" value={kTingkat} onChange={(e) => setKTingkat(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Jurusan (Opsional)</label>
              <select value={kJurusanId} onChange={(e) => setKJurusanId(e.target.value)}>
                <option value="">-- Tanpa Jurusan --</option>
                {jurusan.map((j) => (
                  <option key={j.id} value={j.id}>{j.nama}</option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: 16 }}>
              <button type="submit" className="btn-primary">Tambah Kelas</button>
            </div>
          </form>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Nama Kelas</th><th>Tingkat</th><th>Jurusan</th><th>Aksi</th></tr></thead>
              <tbody>
                {kelas.map((item) => (
                  <tr key={item.id}>
                    <td>{item.nama}</td>
                    <td>{item.tingkat}</td>
                    <td>{item.jurusan?.nama || '-'}</td>
                    <td>
                      <button type="button" className="btn-danger" onClick={() => handleDelete(`/master/kelas/${item.id}`, item.nama)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'mapel' && (
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
            Data Mata Pelajaran
          </h2>
          <form onSubmit={handleAddMapel} className="form-grid" style={{ marginBottom: 20 }}>
            <div className="form-group">
              <label>Nama Mata Pelajaran</label>
              <input value={mNama} onChange={(e) => setMNama(e.target.value)} placeholder="Contoh: Matematika" required />
            </div>
            <div className="form-group">
              <label>Kode</label>
              <input value={mKode} onChange={(e) => setMKode(e.target.value)} placeholder="MTK" required />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: 16 }}>
              <button type="submit" className="btn-primary">Tambah Mapel</button>
            </div>
          </form>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Kode</th><th>Nama Mata Pelajaran</th><th>Aksi</th></tr></thead>
              <tbody>
                {mapel.map((item) => (
                  <tr key={item.id}>
                    <td>{item.kode}</td>
                    <td>{item.nama}</td>
                    <td>
                      <button type="button" className="btn-danger" onClick={() => handleDelete(`/master/mapel/${item.id}`, item.nama)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'guru' && (
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
            Data Guru
          </h2>
          <form onSubmit={handleAddGuru} className="form-grid" style={{ marginBottom: 20 }}>
            <div className="form-group">
              <label>Nama Lengkap</label>
              <input value={gNama} onChange={(e) => setGNama(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Username</label>
              <input value={gUsername} onChange={(e) => setGUsername(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" value={gPassword} onChange={(e) => setGPassword(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>NIP (Opsional)</label>
              <input value={gNip} onChange={(e) => setGNip(e.target.value)} />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: 16 }}>
              <button type="submit" className="btn-primary">Tambah Guru</button>
            </div>
          </form>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Nama</th><th>Username</th><th>NIP</th><th>Aksi</th></tr></thead>
              <tbody>
                {guru.map((item) => (
                  <tr key={item.id}>
                    <td>{item.user.nama}</td>
                    <td>@{item.user.username}</td>
                    <td>{item.nip || '-'}</td>
                    <td>
                      <button type="button" className="btn-danger" onClick={() => handleDelete(`/master/guru/${item.id}`, item.user.nama)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};