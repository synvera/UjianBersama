import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { API_BASE_URL, apiRequest, tokenStorage } from '../../services/api';

interface PelaksanaanOpt {
  id: string;
  nama: string;
}

interface MonitoringRow {
  sesiId: string;
  namaSiswa: string;
  kelasSiswa: string;
  namaUjian: string;
  statusPengerjaan: string;
  sisaDetik: number;
  soalTerjawab: number;
  jumlahPelanggaran: number;
  adaKendalaTeknis: boolean;
  keputusanAdmin: string;
}

export const AdminMonitoringPage: React.FC = () => {
  const [pelaksanaan, setPelaksanaan] = useState<PelaksanaanOpt[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [rows, setRows] = useState<MonitoringRow[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    apiRequest<PelaksanaanOpt[]>('/pelaksanaan-ujian')
      .then((data) => {
        setPelaksanaan(data);
        if (data.length > 0) setSelectedId(data[0].id);
      })
      .catch(() => {});
  }, []);

  const loadMonitoring = async (id: string) => {
    if (!id) return;
    try {
      const res = await apiRequest<{ sesi: MonitoringRow[] } | MonitoringRow[]>(
        `/monitoring/pelaksanaan/${id}`,
      );
      setRows(Array.isArray(res) ? res : res.sesi || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat monitoring.');
    }
  };

  useEffect(() => {
    if (!selectedId) return;
    loadMonitoring(selectedId);

    const token = tokenStorage.get();
    const url = `${API_BASE_URL}/monitoring/pelaksanaan/${selectedId}/stream${
      token ? `?token=${encodeURIComponent(token)}` : ''
    }`;
    const es = new EventSource(url);
    es.onmessage = () => {
      loadMonitoring(selectedId);
    };
    return () => es.close();
  }, [selectedId]);

  const handleKeputusan = async (sesiId: string, keputusan: 'SETUJUI' | 'TOLAK') => {
    let alasan: string | undefined;
    if (keputusan === 'TOLAK') {
      const input = window.prompt('Masukkan alasan penolakan (wajib):');
      if (!input || !input.trim()) return;
      alasan = input.trim();
    }
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/monitoring/sesi/${sesiId}/keputusan`, {
        method: 'POST',
        body: JSON.stringify({ aksi: keputusan, alasan }),
      });
      setSuccess(`Keputusan ${keputusan} berhasil disimpan.`);
      loadMonitoring(selectedId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memproses keputusan.');
    }
  };

  const formatTimer = (detik: number) => {
    const m = Math.floor(Math.max(0, detik) / 60);
    const s = Math.max(0, detik) % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <DashboardLayout title="Monitoring Sesi Real-Time">
      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="form-group" style={{ marginBottom: 0, maxWidth: 400 }}>
          <label>Pilih Pelaksanaan Ujian</label>
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
            {pelaksanaan.map((p) => (
              <option key={p.id} value={p.id}>{p.nama}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Siswa</th>
                <th>Kelas</th>
                <th>Status</th>
                <th>Sisa Waktu</th>
                <th>Terjawab</th>
                <th>Pelanggaran</th>
                <th>Kendala</th>
                <th>Keputusan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', color: 'var(--muted)' }}>
                    Belum ada sesi aktif pada pelaksanaan ujian ini.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.sesiId}>
                    <td>{r.namaSiswa}</td>
                    <td>{r.kelasSiswa}</td>
                    <td><span className="badge-status">{r.statusPengerjaan}</span></td>
                    <td>{formatTimer(r.sisaDetik)}</td>
                    <td>{r.soalTerjawab}</td>
                    <td>{r.jumlahPelanggaran}</td>
                    <td>{r.adaKendalaTeknis ? 'Ya' : 'Tidak'}</td>
                    <td>{r.keputusanAdmin}</td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      {r.statusPengerjaan === 'BELUM_SELESAI' && (
                        <>
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() => handleKeputusan(r.sesiId, 'SETUJUI')}
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={() => handleKeputusan(r.sesiId, 'TOLAK')}
                          >
                            Tolak
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};