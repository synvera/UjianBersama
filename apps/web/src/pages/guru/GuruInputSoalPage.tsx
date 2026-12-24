import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bold,
  CheckCircle2,
  Edit,
  Italic,
  Plus,
  Table,
  Trash2,
  Underline,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { apiRequest } from '../../services/api';

type JenisSoal = 'PG' | 'PGK' | 'BENAR_SALAH';

interface PilihanDraft {
  teks: string;
  gambarUrl: string;
  isBenar: boolean;
}

interface SoalItem {
  id: string;
  jenis: JenisSoal;
  pertanyaan: string;
  gambarUrl?: string | null;
  gambarPosisi?: 'left' | 'center' | 'right';
  pilihan: {
    id: string;
    teks: string;
    gambarUrl?: string | null;
    isBenar: boolean;
  }[];
}

const defaultPilihan = (jenis: JenisSoal): PilihanDraft[] => {
  if (jenis === 'BENAR_SALAH') {
    return [
      { teks: 'Benar', gambarUrl: '', isBenar: true },
      { teks: 'Salah', gambarUrl: '', isBenar: false },
    ];
  }
  return [
    { teks: '', gambarUrl: '', isBenar: true },
    { teks: '', gambarUrl: '', isBenar: false },
    { teks: '', gambarUrl: '', isBenar: false },
    { teks: '', gambarUrl: '', isBenar: false },
  ];
};


const renderFormulaText = (input: string): string => {
  if (!input) return "";
  const formatMath = (raw: string) =>
    raw
      .replace(/\\text\{([^}]*)\}/g, "$1")
      .replace(/\\mathrm\{([^}]*)\}/g, "$1")
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "($1/$2)")
      .replace(/\\sqrt\{([^}]*)\}/g, "√($1)")
      .replace(/\\times/g, "×")
      .replace(/\\cdot/g, "·")
      .replace(/\\div/g, "÷")
      .replace(/\\pm/g, "±")
      .replace(/\\leq/g, "≤")
      .replace(/\\geq/g, "≥")
      .replace(/\\neq/g, "≠")
      .replace(/\\pi/g, "π")
      .replace(/\^\\circ/g, "°")
      .replace(/\\degree/g, "°")
      .replace(/\^\{([^}]+)\}/g, "<sup>$1</sup>")
      .replace(/\^([0-9a-zA-Z+-]+)/g, "<sup>$1</sup>")
      .replace(/_\{([^}]+)\}/g, "<sub>$1</sub>")
      .replace(/_([0-9a-zA-Z]+)/g, "<sub>$1</sub>");

  return input
    .replace(/\$\$([^$]+)\$\$/g, (_m, expr) => `<span style="font-style:italic">${formatMath(expr)}</span>`)
    .replace(/\$([^$]+)\$/g, (_m, expr) => `<span>${formatMath(expr)}</span>`);
};

export const GuruInputSoalPage: React.FC = () => {
  const { mataUjianId } = useParams<{ mataUjianId: string }>();
  const navigate = useNavigate();

  const [soalList, setSoalList] = useState<SoalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form bagian atas
  const [editingSoalId, setEditingSoalId] = useState<string | null>(null);
  const [jenis, setJenis] = useState<JenisSoal>('PG');
  const [pertanyaan, setPertanyaan] = useState('');
  const [gambarUrl, setGambarUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleHapusFoto = () => {
    setGambarUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  const [gambarPosisi, setGambarPosisi] = useState<'left' | 'center' | 'right'>('center');
  const [pilihan, setPilihan] = useState<PilihanDraft[]>(defaultPilihan('PG'));

  const loadSoal = async () => {
    if (!mataUjianId) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<SoalItem[]>(
        `/mata-ujian/${mataUjianId}/soal`,
      );
      setSoalList(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat soal.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSoal();
  }, [mataUjianId]);

  const resetForm = () => {
    setEditingSoalId(null);
    setJenis('PG');
    setPertanyaan('');
    setGambarUrl('');
    setGambarPosisi('center');
    setPilihan(defaultPilihan('PG'));
  };

  const handleJenisChange = (nextJenis: JenisSoal) => {
    setJenis(nextJenis);
    setPilihan(defaultPilihan(nextJenis));
  };

  const wrapSelection = (tag: 'b' | 'i' | 'u') => {
    setPertanyaan((prev) => `${prev} <${tag}>teks</${tag}>`);
  };

  const handlePilihFoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !mataUjianId) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Format gambar harus JPG, JPEG, PNG, atau WEBP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Ukuran foto maksimal 2 MB.');
      return;
    }

    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const token = localStorage.getItem('ub_web_token') || '';
      const res = await fetch(`/api/mata-ujian/${mataUjianId}/upload-gambar`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Gagal mengunggah gambar.');
      }
      setGambarUrl(data.url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar.');
    }
  };

  const insertTable = () => {
    const table = '<table border="1" cellpadding="6"><thead><tr><th>Kolom 1</th><th>Kolom 2</th></tr></thead><tbody><tr><td>Data 1</td><td>Data 2</td></tr></tbody></table>';
    setPertanyaan((prev) => `${prev}${prev ? '<br>' : ''}${table}`);
  };

  const toggleBenar = (idx: number) => {
    setPilihan((prev) =>
      prev.map((opt, i) => {
        if (jenis === 'PGK') {
          return i === idx ? { ...opt, isBenar: !opt.isBenar } : opt;
        }
        return { ...opt, isBenar: i === idx };
      }),
    );
  };

  const handleAddOption = () => {
    if (pilihan.length >= 5) return;
    setPilihan((prev) => [...prev, { teks: '', gambarUrl: '', isBenar: false }]);
  };

  const handleRemoveOption = (idx: number) => {
    if (pilihan.length <= 4) return;
    setPilihan((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mataUjianId) return;
    setError('');
    setSuccess('');

    if (!pertanyaan.trim()) {
      setError('Pertanyaan / pernyataan wajib diisi.');
      return;
    }

    const totalBenar = pilihan.filter((p) => p.isBenar).length;
    const totalSalah = pilihan.filter((p) => !p.isBenar).length;

    if (jenis === 'PG' || jenis === 'BENAR_SALAH') {
      if (totalBenar !== 1) {
        setError('Soal PG dan Benar/Salah wajib memiliki tepat 1 kunci benar.');
        return;
      }
    }

    if (jenis === 'PGK') {
      if (pilihan.length < 4 || pilihan.length > 5) {
        setError('Soal PGK wajib memiliki 4 atau 5 pilihan.');
        return;
      }
      if (totalBenar < 2 || totalSalah < 1) {
        setError(
          'Validasi PGK gagal: wajib memiliki minimal 2 jawaban benar (K ≥ 2) dan minimal 1 pengecoh (P ≥ 1).',
        );
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        jenis,
        pertanyaan: pertanyaan.trim(),
        gambarUrl: gambarUrl.trim() || null,
        gambarPosisi,
        pilihan: pilihan.map((opt, idx) => ({
          teks: opt.teks.trim() || (jenis === 'BENAR_SALAH' ? (idx === 0 ? 'Benar' : 'Salah') : ''),
          gambarUrl: opt.gambarUrl.trim() || null,
          isBenar: opt.isBenar,
        })),
      };

      if (editingSoalId) {
        await apiRequest(`/mata-ujian/${mataUjianId}/soal/${editingSoalId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setSuccess('Soal berhasil diperbarui.');
      } else {
        await apiRequest(`/mata-ujian/${mataUjianId}/soal`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSuccess('Soal berhasil disimpan.');
      }

      resetForm();
      await loadSoal();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan soal.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item: SoalItem) => {
    setEditingSoalId(item.id);
    setJenis(item.jenis);
    setPertanyaan(item.pertanyaan);
    setGambarUrl(item.gambarUrl || '');
    setGambarPosisi(item.gambarPosisi || 'center');
    setPilihan(
      item.pilihan.map((opt) => ({
        teks: opt.teks,
        gambarUrl: opt.gambarUrl || '',
        isBenar: opt.isBenar,
      })),
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (item: SoalItem) => {
    if (!mataUjianId) return;
    if (!window.confirm('Yakin ingin menghapus soal ini?')) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/mata-ujian/${mataUjianId}/soal/${item.id}`, {
        method: 'DELETE',
      });
      setSuccess('Soal berhasil dihapus.');
      await loadSoal();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus soal.');
    }
  };

  return (
    <DashboardLayout title="Input & Daftar Soal">
      <div style={{ marginBottom: 16 }}>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => navigate('/guru/mata-ujian')}
        >
          <ArrowLeft size={15} style={{ marginRight: 6 }} />
          Kembali ke Mata Ujian
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      {/* BAGIAN ATAS: Card Input Soal */}
      <div className="card" style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
          {editingSoalId ? 'Edit Soal' : 'Input Soal Baru'}
        </h2>

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label>Jenis Soal</label>
            <select
              value={jenis}
              onChange={(e) => handleJenisChange(e.target.value as JenisSoal)}
            >
              <option value="PG">Pilihan Ganda (PG)</option>
              <option value="PGK">Pilihan Ganda Kompleks (PGK)</option>
              <option value="BENAR_SALAH">Benar / Salah</option>
            </select>
          </div>

          <div className="form-group">
            <label>Pertanyaan / Pernyataan</label>
            <div className="toolbar">
              <button
                type="button"
                className="btn-tool"
                onClick={() => wrapSelection('b')}
                title="Bold"
              >
                <Bold size={14} />
              </button>
              <button
                type="button"
                className="btn-tool"
                onClick={() => wrapSelection('i')}
                title="Italic"
              >
                <Italic size={14} />
              </button>
              <button
                type="button"
                className="btn-tool"
                onClick={() => wrapSelection('u')}
                title="Underline"
              >
                <Underline size={14} />
              </button>
              <button
                type="button"
                className="btn-tool"
                onClick={insertTable}
                title="Sisipkan tabel"
              >
                <Table size={14} />
              </button>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                Mendukung teks, HTML dasar, dan notasi rumus.
              </span>
            </div>
            <textarea
              rows={3}
              value={pertanyaan}
              onChange={(e) => setPertanyaan(e.target.value)}
              placeholder="Tuliskan pertanyaan atau pernyataan soal..."
              required
            />
          </div>

          <div className="form-group">
            <label>Foto Soal (Opsional)</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePilihFoto}
                style={{ flex: 1 }}
              />
              {gambarUrl && (
                <button
                  type="button"
                  className="btn-tool"
                  onClick={handleHapusFoto}
                  style={{ color: '#dc2626', borderColor: '#fecaca', background: '#fef2f2', whiteSpace: 'nowrap' }}
                >
                  Hapus Foto
                </button>
              )}
            </div>
            {gambarUrl && (
              <div style={{ marginTop: 10 }}>
                <img
                  src={gambarUrl}
                  alt="Pratinjau foto soal"
                  style={{
                    display: 'block',
                    maxWidth: 360,
                    maxHeight: 220,
                    width: '100%',
                    objectFit: 'contain',
                    marginLeft: gambarPosisi === 'left' ? 0 : gambarPosisi === 'right' ? 'auto' : 'auto',
                    marginRight: gambarPosisi === 'right' ? 0 : 'auto',
                  }}
                />
                <div className="toolbar" style={{ marginTop: 8 }}>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>Posisi foto:</span>
                  {(['left', 'center', 'right'] as const).map((posisi) => (
                    <button
                      key={posisi}
                      type="button"
                      className="btn-tool"
                      onClick={() => setGambarPosisi(posisi)}
                      style={gambarPosisi === posisi ? { borderColor: 'var(--primary)', color: 'var(--primary)' } : undefined}
                    >
                      {posisi === 'left' ? 'Kiri' : posisi === 'center' ? 'Tengah' : 'Kanan'}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setGambarUrl('')}
                  >
                    Hapus Foto
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="form-group">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <label style={{ marginBottom: 0 }}>
                Pilihan Jawaban &amp; Kunci{' '}
                {jenis === 'PGK' && '(Pilih ≥ 2 kunci benar dan ≥ 1 pengecoh)'}
              </label>
              {jenis !== 'BENAR_SALAH' && pilihan.length < 5 && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleAddOption}
                >
                  <Plus size={14} style={{ marginRight: 4 }} />
                  Tambah Opsi (E)
                </button>
              )}
            </div>

            {pilihan.map((opt, idx) => (
              <div key={idx} className="option-row">
                <input
                  type={jenis === 'PGK' ? 'checkbox' : 'radio'}
                  name="kunci"
                  checked={opt.isBenar}
                  onChange={() => toggleBenar(idx)}
                  title="Tandai sebagai kunci benar"
                />
                <input
                  type="text"
                  value={opt.teks}
                  disabled={jenis === 'BENAR_SALAH'}
                  onChange={(e) =>
                    setPilihan((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, teks: e.target.value } : item,
                      ),
                    )
                  }
                  placeholder={`Pilihan ${String.fromCharCode(65 + idx)}`}
                  required
                />
                {jenis !== 'BENAR_SALAH' && pilihan.length > 4 && (
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => handleRemoveOption(idx)}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving
                ? 'Menyimpan...'
                : editingSoalId
                  ? 'Perbarui Soal'
                  : 'Simpan Soal'}
            </button>
            {editingSoalId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={resetForm}
              >
                Batal Edit
              </button>
            )}
          </div>
        </form>
      </div>

      {/* BAGIAN BAWAH: Daftar Soal */}
      <div>
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 14 }}>
          Daftar Soal Tersimpan ({soalList.length})
        </h2>

        {loading ? (
          <p style={{ color: 'var(--muted)' }}>Memuat daftar soal...</p>
        ) : soalList.length === 0 ? (
          <div className="card">
            <p style={{ color: 'var(--muted)' }}>
              Belum ada soal pada Mata Ujian ini. Gunakan formulir di atas untuk
              menambahkan soal pertama.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {soalList.map((item, index) => (
              <div key={item.id} className="card">
                <div className="exam-card-head">
                  <span className="badge-id">Soal No. {index + 1}</span>
                  <span className="badge-status">{item.jenis}</span>
                </div>
                {item.gambarUrl && (
                  <img
                    src={item.gambarUrl}
                    alt="Foto soal"
                    style={{
                      display: 'block',
                      maxWidth: 520,
                      maxHeight: 300,
                      width: '100%',
                      objectFit: 'contain',
                      marginTop: 10,
                      marginBottom: 12,
                      marginLeft: item.gambarPosisi === 'left' ? 0 : item.gambarPosisi === 'right' ? 'auto' : 'auto',
                      marginRight: item.gambarPosisi === 'right' ? 0 : 'auto',
                    }}
                  />
                )}
                <div
                  style={{ margin: '10px 0 12px', fontWeight: 500 }}
                  dangerouslySetInnerHTML={{ __html: renderFormulaText(item.pertanyaan) }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {item.pilihan.map((opt, idx) => (
                    <div
                      key={opt.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 10px',
                        borderRadius: 6,
                        background: opt.isBenar ? '#dcfce7' : '#f8fafc',
                        color: opt.isBenar ? '#166534' : '#334155',
                        fontSize: 14,
                      }}
                    >
                      {opt.isBenar && <CheckCircle2 size={15} />}
                      <strong>{String.fromCharCode(65 + idx)}.</strong>
                      <span><span dangerouslySetInnerHTML={{ __html: renderFormulaText(opt.teks) }} /></span>
                    </div>
                  ))}
                </div>
                <div className="exam-card-actions" style={{ marginTop: 14 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => handleEdit(item)}
                  >
                    <Edit size={14} style={{ marginRight: 4 }} />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => handleDelete(item)}
                  >
                    <Trash2 size={14} style={{ marginRight: 4 }} />
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};