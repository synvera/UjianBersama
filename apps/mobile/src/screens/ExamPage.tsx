import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList, SesiUjianData } from '../types';
import {
  AnswerOption,
  ConfirmationModal,
  ExamNavigation,
  ExamNumberBadge,
  ExamTimer,
  QuestionCard,
} from '../components/ExamComponents';
import { api } from '../services/api';

type Props = NativeStackScreenProps<RootStackParamList, 'Exam'>;

export const ExamPage: React.FC<Props> = ({ navigation, route }) => {
  const { kode, sesiAwal } = route.params;
  const [sesi, setSesi] = useState<SesiUjianData | null>(sesiAwal ?? null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sisaDetik, setSisaDetik] = useState(sesiAwal?.sisaDetik ?? 0);
  const [loading, setLoading] = useState(!sesiAwal);
  const [finishing, setFinishing] = useState(false);
  const [modalConfirm, setModalConfirm] = useState(false);
  const [modalNav, setModalNav] = useState(false);
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    if (!sesi) {
      api
        .mulaiSesi(kode)
        .then((data) => {
          setSesi(data);
          setSisaDetik(data.sisaDetik);
        })
        .catch((err: any) => {
          Alert.alert('Gagal Memuat Sesi', err?.message || 'Hubungi Admin.');
          navigation.reset({ index: 0, routes: [{ name: 'ExamCode' }] });
        })
        .finally(() => setLoading(false));
    }
  }, []);

  // Timer mundur berbasis waktu server
  useEffect(() => {
    if (!sesi || sesi.status !== 'SEDANG_MENGERJAKAN') return;
    const interval = setInterval(() => {
      setSisaDetik((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSelesaiOtomatis();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [sesi?.sesiId, sesi?.status]);

  // Deteksi pelanggaran keluar aplikasi / background (SSOT 7.8)
  useEffect(() => {
    if (!sesi || sesi.status !== 'SEDANG_MENGERJAKAN') return;
    const sub = AppState.addEventListener('change', async (nextState) => {
      if (
        appStateRef.current === 'active' &&
        (nextState === 'background' || nextState === 'inactive')
      ) {
        try {
          const res = await api.laporPelanggaran(
            sesi.sesiId,
            'BACKGROUND',
            'Siswa meninggalkan aplikasi saat ujian berlangsung',
          );
          if (res.terkunci) {
            setSesi((prev) =>
              prev ? { ...prev, status: 'BELUM_SELESAI' } : prev,
            );
            Alert.alert(
              'Sesi Terkunci',
              res.message ||
                'Pelanggaran ke-2 terdeteksi. Sesi dikunci dan menunggu keputusan Admin.',
            );
          } else {
            Alert.alert(
              'Peringatan Pelanggaran (1/2)',
              res.message ||
                'Anda terdeteksi meninggalkan aplikasi. Pelanggaran berikutnya akan mengunci ujian.',
            );
          }
        } catch {}
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [sesi?.sesiId, sesi?.status]);

  const handleSelesaiOtomatis = async () => {
    if (!sesi) return;
    try {
      await api.selesaikanSesi(sesi.sesiId);
      navigation.reset({
        index: 0,
        routes: [{ name: 'ExamCompleted', params: { namaUjian: sesi.namaUjian } }],
      });
    } catch {}
  };

  if (loading || !sesi) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  const currentSoal = sesi.soal[currentIndex];
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === sesi.soal.length - 1;

  const updateAndAutosave = (pilihanIds: string[], raguRagu: boolean) => {
    const updatedSoal = [...sesi.soal];
    updatedSoal[currentIndex] = {
      ...currentSoal,
      jawabanTersimpan: pilihanIds,
      raguRagu,
    };
    setSesi({ ...sesi, soal: updatedSoal });

    api
      .simpanJawaban(sesi.sesiId, currentSoal.id, pilihanIds, raguRagu)
      .catch(() => {});
  };

  const handleSelectOption = (pilihanId: string) => {
    if (sesi.status !== 'SEDANG_MENGERJAKAN') return;
    if (currentSoal.jenis === 'PGK') {
      const exists = currentSoal.jawabanTersimpan.includes(pilihanId);
      const next = exists
        ? currentSoal.jawabanTersimpan.filter((id) => id !== pilihanId)
        : [...currentSoal.jawabanTersimpan, pilihanId];
      updateAndAutosave(next, currentSoal.raguRagu);
    } else {
      updateAndAutosave([pilihanId], currentSoal.raguRagu);
    }
  };

  const handleToggleRagu = () => {
    if (sesi.status !== 'SEDANG_MENGERJAKAN') return;
    updateAndAutosave(currentSoal.jawabanTersimpan, !currentSoal.raguRagu);
  };

  const handleConfirmFinish = async () => {
    setFinishing(true);
    try {
      await api.selesaikanSesi(sesi.sesiId);
      setModalConfirm(false);
      navigation.reset({
        index: 0,
        routes: [{ name: 'ExamCompleted', params: { namaUjian: sesi.namaUjian } }],
      });
    } catch (err: any) {
      Alert.alert('Gagal Mengakhiri Ujian', err?.message || 'Coba lagi.');
    } finally {
      setFinishing(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <ExamNumberBadge
          nomor={currentSoal.nomor}
          onPress={() => setModalNav(true)}
        />
        <ExamTimer sisaDetik={sisaDetik} />
      </View>

      {sesi.status === 'BELUM_SELESAI' && (
        <View style={styles.lockedBanner}>
          <Text style={styles.lockedText}>
            Sesi terkunci (menunggu keputusan Admin). Jawaban terakhir tetap
            tersimpan.
          </Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scroll}>
        <QuestionCard
          jenis={currentSoal.jenis}
          pertanyaan={currentSoal.pertanyaan}
          gambarUrl={currentSoal.gambarUrl}
          gambarPosisi={currentSoal.gambarPosisi}
        />

        {currentSoal.pilihan.map((opt) => (
          <AnswerOption
            key={opt.id}
            label={opt.teks}
            multi={currentSoal.jenis === 'PGK'}
            selected={currentSoal.jawabanTersimpan.includes(opt.id)}
            onPress={() => handleSelectOption(opt.id)}
          />
        ))}
      </ScrollView>

      <ExamNavigation
        isFirst={isFirst}
        isLast={isLast}
        raguRagu={currentSoal.raguRagu}
        onPrev={() => setCurrentIndex((i) => Math.max(0, i - 1))}
        onToggleRagu={handleToggleRagu}
        onNextOrFinish={() => {
          if (isLast) setModalConfirm(true);
          else setCurrentIndex((i) => i + 1);
        }}
      />

      <ConfirmationModal
        visible={modalConfirm}
        onCancel={() => setModalConfirm(false)}
        onConfirm={handleConfirmFinish}
        loading={finishing}
      />

      <Modal visible={modalNav} transparent animationType="slide">
        <View style={styles.navModalBackdrop}>
          <View style={styles.navModalCard}>
            <Text style={styles.navModalTitle}>Navigasi Nomor Soal</Text>
            <ScrollView contentContainerStyle={styles.grid}>
              {sesi.soal.map((s, idx) => {
                const answered = s.jawabanTersimpan.length > 0;
                const active = idx === currentIndex;
                return (
                  <TouchableOpacity
                    key={s.id}
                    style={[
                      styles.gridItem,
                      s.raguRagu
                        ? styles.gridRagu
                        : answered
                          ? styles.gridAnswered
                          : styles.gridEmpty,
                      active && styles.gridActive,
                    ]}
                    onPress={() => {
                      setCurrentIndex(idx);
                      setModalNav(false);
                    }}
                  >
                    <Text style={styles.gridText}>{s.nomor}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity
              style={styles.closeModalBtn}
              onPress={() => setModalNav(false)}
            >
              <Text style={styles.closeModalText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 60,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  lockedBanner: {
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  lockedText: { color: '#991B1B', fontSize: 13, fontWeight: '600' },
  scroll: { flexGrow: 1, paddingBottom: 16 },
  navModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  navModalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '70%',
  },
  navModalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingBottom: 16,
  },
  gridItem: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  gridEmpty: { backgroundColor: '#F8FAFC' },
  gridAnswered: { backgroundColor: '#DBEAFE', borderColor: '#2563EB' },
  gridRagu: { backgroundColor: '#FACC15', borderColor: '#CA8A04' },
  gridActive: { borderWidth: 2.5, borderColor: '#0F172A' },
  gridText: { fontWeight: '700', color: '#0F172A' },
  closeModalBtn: {
    height: 46,
    borderRadius: 10,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeModalText: { color: '#FFFFFF', fontWeight: '700' },
});