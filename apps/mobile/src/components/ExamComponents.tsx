import { resolveMediaUrl } from '../services/api';
import React from 'react';
import {
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ExamVerificationInfo, JenisSoal } from '../types';

// Card informasi ujian: HANYA 5 informasi sesuai SSOT 9.3 ExamVerificationPage
export const ExamInfoCard: React.FC<{ info: ExamVerificationInfo }> = ({
  info,
}) => (
  <View style={styles.infoCard}>
    <InfoRow label="Nama Mata Pelajaran" value={info.namaMataPelajaran} />
    <InfoRow label="Nama Ujian" value={info.namaUjian} />
    <InfoRow label="Kelas Ujian" value={info.kelasUjian} />
    <InfoRow label="Jumlah Soal" value={`${info.jumlahSoal} Soal`} />
    <InfoRow label="Durasi Ujian" value={`${info.durasiMenit} Menit`} last />
  </View>
);

const InfoRow: React.FC<{ label: string; value: string; last?: boolean }> = ({
  label,
  value,
  last,
}) => (
  <View style={[styles.infoRow, !last && styles.infoRowBorder]}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

export const ExamNumberBadge: React.FC<{
  nomor: number;
  onPress: () => void;
}> = ({ nomor, onPress }) => (
  <TouchableOpacity style={styles.numberBadge} onPress={onPress} activeOpacity={0.8}>
    <Text style={styles.numberBadgeText}>Soal No. {nomor}</Text>
    <Ionicons name="grid-outline" size={16} color="#1E293B" />
  </TouchableOpacity>
);

export const ExamTimer: React.FC<{ sisaDetik: number }> = ({ sisaDetik }) => {
  const menit = Math.floor(sisaDetik / 60);
  const detik = sisaDetik % 60;
  const formatted = `${String(menit).padStart(2, '0')}:${String(detik).padStart(2, '0')}`;
  const isLow = sisaDetik <= 300;

  return (
    <View style={[styles.timerBadge, isLow && styles.timerBadgeLow]}>
      <Ionicons
        name="time-outline"
        size={16}
        color={isLow ? '#DC2626' : '#0F172A'}
      />
      <Text style={[styles.timerText, isLow && styles.timerTextLow]}>
        {formatted}
      </Text>
    </View>
  );
};

const formatPertanyaanMobile = (pertanyaan: string) => {
  let result = pertanyaan;
  result = result.replace(/<\/?table[^>]*>/gi, '\n');
  result = result.replace(/<\/?thead[^>]*>/gi, '');
  result = result.replace(/<\/?tbody[^>]*>/gi, '');
  result = result.replace(/<tr[^>]*>/gi, '\n');
  result = result.replace(/<\/tr>/gi, '');
  result = result.replace(/<t(?:h|d)[^>]*>/gi, ' | ');
  result = result.replace(/<\/t(?:h|d)>/gi, ' ');
  result = result.replace(/<br\s*\/?>/gi, '\n');
  return result.replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').trim();
};


const SUPERSCRIPT_MAP: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
  "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  "+": "⁺", "-": "⁻", "n": "ⁿ",
};

const SUBSCRIPT_MAP: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄",
  "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
};

const toSuper = (s: string) => s.split("").map((c) => SUPERSCRIPT_MAP[c] || c).join("");
const toSub = (s: string) => s.split("").map((c) => SUBSCRIPT_MAP[c] || c).join("");

const formatFormulaMobile = (input: string): string => {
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
      .replace(/\^\{([^}]+)\}/g, (_m, p1) => toSuper(p1))
      .replace(/\^([0-9+-n]+)/g, (_m, p1) => toSuper(p1))
      .replace(/_\{([^}]+)\}/g, (_m, p1) => toSub(p1))
      .replace(/_([0-9]+)/g, (_m, p1) => toSub(p1));

  return input
    .replace(/\$\$([^$]+)\$\$/g, (_m, expr) => formatMath(expr))
    .replace(/\$([^$]+)\$/g, (_m, expr) => formatMath(expr))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
};

export const QuestionCard: React.FC<{
  jenis: JenisSoal;
  pertanyaan: string;
  gambarUrl?: string | null;
  gambarPosisi?: 'left' | 'center' | 'right';
}> = ({ jenis, pertanyaan, gambarUrl, gambarPosisi = 'center' }) => (
  <View style={styles.questionCard}>
    <Text style={styles.jenisBadge}>
      {jenis === 'PGK'
        ? 'Pilihan Ganda Kompleks (Pilih lebih dari satu jawaban)'
        : jenis === 'BENAR_SALAH'
          ? 'Benar / Salah'
          : 'Pilihan Ganda'}
    </Text>
    {gambarUrl ? (
      <Image
        source={{ uri: resolveMediaUrl(gambarUrl) || gambarUrl }}
        resizeMode="contain"
        style={[
          styles.questionImage,
          gambarPosisi === 'left'
            ? styles.questionImageLeft
            : gambarPosisi === 'right'
              ? styles.questionImageRight
              : styles.questionImageCenter,
        ]}
      />
    ) : null}
    <Text style={styles.questionText}>{formatFormulaMobile(formatPertanyaanMobile(pertanyaan))}</Text>
  </View>
);

export const AnswerOption: React.FC<{
  label: string;
  selected: boolean;
  multi?: boolean;
  onPress: () => void;
}> = ({ label, selected, multi = false, onPress }) => (
  <TouchableOpacity
    style={[styles.optionBtn, selected && styles.optionBtnSelected]}
    onPress={onPress}
    activeOpacity={0.8}
  >
    <Ionicons
      name={
        multi
          ? selected
            ? 'checkbox'
            : 'square-outline'
          : selected
            ? 'radio-button-on'
            : 'radio-button-off'
      }
      size={22}
      color={selected ? '#2563EB' : '#64748B'}
    />
    <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
      {formatFormulaMobile(label)}
    </Text>
  </TouchableOpacity>
);

export const ExamNavigation: React.FC<{
  isFirst: boolean;
  isLast: boolean;
  raguRagu: boolean;
  onPrev: () => void;
  onToggleRagu: () => void;
  onNextOrFinish: () => void;
}> = ({ isFirst, isLast, raguRagu, onPrev, onToggleRagu, onNextOrFinish }) => (
  <View style={styles.navContainer}>
    {!isFirst ? (
      <TouchableOpacity
        style={[styles.navBtn, styles.navGray]}
        onPress={onPrev}
      >
        <Text style={styles.navBtnTextDark}>Kembali</Text>
      </TouchableOpacity>
    ) : (
      <View style={styles.navSpacer} />
    )}

    <TouchableOpacity
      style={[
        styles.navBtn,
        raguRagu ? styles.navRaguActive : styles.navRagu,
      ]}
      onPress={onToggleRagu}
    >
      <Text style={styles.navBtnTextDark}>Ragu-ragu</Text>
    </TouchableOpacity>

    <TouchableOpacity
      style={[styles.navBtn, isLast ? styles.navSuccess : styles.navGray]}
      onPress={onNextOrFinish}
    >
      <Text style={isLast ? styles.navBtnTextLight : styles.navBtnTextDark}>
        {isLast ? 'Selesai' : 'Selanjutnya'}
      </Text>
    </TouchableOpacity>
  </View>
);

export const ConfirmationModal: React.FC<{
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  loading?: boolean;
}> = ({ visible, onCancel, onConfirm, loading }) => (
  <Modal visible={visible} transparent animationType="fade">
    <View style={styles.modalBackdrop}>
      <View style={styles.modalCard}>
        <Ionicons name="warning" size={48} color="#EAB308" />
        <Text style={styles.modalTitle}>Akhiri Ujian?</Text>
        <Text style={styles.modalDesc}>
          Pastikan seluruh soal sudah diperiksa. Setelah diakhiri, Anda tidak
          dapat mengubah jawaban.
        </Text>
        <View style={styles.modalActions}>
          <TouchableOpacity
            style={[styles.modalBtn, styles.modalBtnCancel]}
            onPress={onCancel}
            disabled={loading}
          >
            <Text style={styles.modalCancelText}>Cek Kembali</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modalBtn, styles.modalBtnConfirm]}
            onPress={onConfirm}
            disabled={loading}
          >
            <Text style={styles.modalConfirmText}>
              {loading ? 'Memproses...' : 'Ya, Selesai'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  infoCard: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    padding: 16,
  },
  infoRow: { paddingVertical: 10 },
  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  infoLabel: { color: '#CBD5E1', fontSize: 12, marginBottom: 2 },
  infoValue: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  numberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  numberBadgeText: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  timerBadgeLow: { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' },
  timerText: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  timerTextLow: { color: '#DC2626' },
  questionCard: { marginBottom: 20 },
  questionImage: {
    width: '100%',
    maxWidth: 520,
    height: 220,
    marginBottom: 12,
  },
  questionImageLeft: { alignSelf: 'flex-start' },
  questionImageCenter: { alignSelf: 'center' },
  questionImageRight: { alignSelf: 'flex-end' },
  jenisBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
    marginBottom: 8,
  },
  questionText: { fontSize: 17, lineHeight: 26, color: '#0F172A' },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    marginBottom: 10,
  },
  optionBtnSelected: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  optionText: { flex: 1, fontSize: 15, color: '#1E293B' },
  optionTextSelected: { color: '#1D4ED8', fontWeight: '600' },
  navContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 12,
  },
  navSpacer: { flex: 1 },
  navBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navGray: { backgroundColor: '#E2E8F0' },
  navRagu: { backgroundColor: '#FEF9C3' },
  navRaguActive: { backgroundColor: '#FACC15' },
  navSuccess: { backgroundColor: '#16A34A' },
  navBtnTextDark: { color: '#0F172A', fontWeight: '700', fontSize: 13 },
  navBtnTextLight: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 10,
  },
  modalDesc: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnCancel: { backgroundColor: '#E2E8F0' },
  modalBtnConfirm: { backgroundColor: '#16A34A' },
  modalCancelText: { color: '#0F172A', fontWeight: '700' },
  modalConfirmText: { color: '#FFFFFF', fontWeight: '700' },
});