import React, { useEffect, useState } from 'react';
import { Calculator, Download } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { API_BASE_URL, apiRequest, tokenStorage } from '../../services/api';

interface PelaksanaanOpt {
  id: string;
  nama: string;
}

interface HasilSiswaRow {
  siswaId: string;
  nis: string;
  namaSiswa: string;
  statusKehadiran: 'HADIR' | 'ALFA' | 'SAKIT' | 'IZIN';
  keteranganAdmin: string | null;
  statusPengerjaan: string;
  nilaiDisplay: string;
}

interface KelasHasil {
  kelasId: string;
  namaKelas: string;
  judulTabel: string;
  siswa: HasilSiswaRow[];
}

export const AdminHasilPage: React.FC = () => {
  const [pelaksanaan, setPelaksanaan] = useState<PelaksanaanOpt[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [kelasList, setKelasList] = useState<KelasHasil[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    apiRequest<PelaksanaanOpt[]>('/pelaksanaan-ujian')
      .then((data) => {
        setPelaksanaan(data);
        if (data.length > 0) setSelectedId(data[0].id);
      })
      .catch(() => {});
  }, []);

  const loadHasil = async (id: string) => {
    if (!id) return;
    setError('');
    try {
      const res = await apiRequest<{ kelas: KelasHasil[] }>(
        `/hasil-ujian/pelaksanaan/${id}`,
      );
      setKelasList(res.kelas || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat hasil.');
    }
  };

  useEffect(() => {
    if (selectedId) loadHasil(selectedId);
  }, [selectedId]);

  const handleHitungNilai = async () => {
    if (!selectedId) return;
    setCalculating(true);
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest<{ message: string }>(
        `/hasil-ujian/pelaksanaan/${selectedId}/hitung`,
        { method: 'POST' },
      );
      setSuccess(res.message || 'Nilai berhasil dihitung.');
      loadHasil(selectedId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghitung nilai.');
    } finally {
      setCalculating(false);
    }
  };

  const handleKehadiran = async (
    siswaId: string,
    statusKehadiran: 'HADIR' | 'ALFA' | 'SAKIT' | 'IZIN',
  ) => {
    try {
      await apiRequest(
        `/hasil-ujian/pelaksanaan/${selectedId}/siswa/${siswaId}/kehadiran`,
        {
          method: 'PATCH',
          body: JSON.stringify({ statusKehadiran }),
        },
      );
      loadHasil(selectedId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui kehadiran.');
    }
  };

  const handleDownloadExcel = (kelasId: string, namaKelas: string) => {
    const token = tokenStorage.get();
    fetch(
      `${API_BASE_URL}/hasil-ujian/pelaksanaan/${selectedId}/kelas/${kelasId}/export`,
      { headers: token ? { Authorization: `Bearer ${token}` } : {} },
    )
      .then((res) => res.blob())
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Hasil_${namaKelas.replace(/\s+/g, '_')}.xlsx`;
        a.click();
        URL.revokeObjectURL(url);
      });
  };

  return (
    <DashboardLayout title="Hasil Ujian per Kelas & Ekspor .xlsx">
      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ marginBottom: 0, minWidth: 280 }}>
            <label>Pilih Pelaksanaan Ujian</label>
            <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
              {pelaksanaan.map((p) => (
                <option key={p.id} value={p.id}>{p.nama}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn-primary"
            disabled={calculating || !selectedId}
            onClick={handleHitungNilai}
          >
            <Calculator size={15} style={{ marginRight: 6 }} />
            {calculating ? 'Menghitung...' : 'Hitung / Rekalkulasi Nilai'}
          </button>
        </div>
      </div>

      {kelasList.map((k) => (
        <div key={k.kelasId} className="card" style={{ marginBottom: 20 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 14,
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>{k.judulTabel}</h2>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => handleDownloadExcel(k.kelasId, k.namaKelas)}
            >
              <Download size={15} style={{ marginRight: 6 }} />
              Download .xlsx
            </button>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>NIS/NISN</th>
                  <th>Nama Siswa</th>
                  <th>Status Kehadiran</th>
                  <th>Status Pengerjaan</th>
                  <th>Nilai Ujian</th>
                </tr>
              </thead>
              <tbody>
                {k.siswa.map((s) => (
                  <tr key={s.siswaId}>
                    <td>{s.nis}</td>
                    <td>{s.namaSiswa}</td>
                    <td>
                      <select
                        value={s.statusKehadiran}
                        onChange={(e) =>
                          handleKehadiran(
                            s.siswaId,
                            e.target.value as 'HADIR' | 'ALFA' | 'SAKIT' | 'IZIN',
                          )
                        }
                      >
                        <option value="HADIR">HADIR</option>
                        <option value="ALFA">ALFA</option>
                        <option value="SAKIT">SAKIT</option>
                        <option value="IZIN">IZIN</option>
                      </select>
                    </td>
                    <td><span className="badge-status">{s.statusPengerjaan}</span></td>
                    <td><strong>{s.nilaiDisplay}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </DashboardLayout>
  );
};