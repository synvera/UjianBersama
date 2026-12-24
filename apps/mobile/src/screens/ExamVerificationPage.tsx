import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList, SiswaUser } from '../types';
import { BackgroundLayout, CopyrightFooter } from '../components/Layout';
import {
  BackButton,
  PrimaryButton,
  ProfileButton,
} from '../components/Buttons';
import { ExamInfoCard } from '../components/ExamComponents';
import { api } from '../services/api';
import { storage } from '../services/storage';

type Props = NativeStackScreenProps<RootStackParamList, 'ExamVerification'>;

export const ExamVerificationPage: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const { info } = route.params;
  const [user, setUser] = useState<SiswaUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .getMe()
      .then(setUser)
      .catch(() => {});
  }, []);

  const handleSiapUjian = async () => {
    setLoading(true);
    try {
      const sesiAwal = await api.mulaiSesi(info.kode);
      navigation.reset({
        index: 0,
        routes: [{ name: 'Exam', params: { kode: info.kode, sesiAwal } }],
      });
    } catch (err: any) {
      Alert.alert(
        'Gagal Memulai Ujian',
        err?.message || 'Sesi tidak dapat dimulai. Hubungi Pengawas atau Admin.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await storage.clearToken();
    navigation.reset({
      index: 0,
      routes: [{ name: 'Welcome' }],
    });
  };

  return (
    <BackgroundLayout variant="dark-gradient">
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} />
        <ProfileButton onPress={() => setMenuOpen((v) => !v)} />
      </View>

      {menuOpen && (
        <View style={styles.dropdown}>
          <Text style={styles.dropdownName}>{user?.nama || 'Siswa'}</Text>
          <Text style={styles.dropdownKelas}>Kelas: {user?.kelas || '-'}</Text>
          <TouchableOpacity style={styles.logoutRow} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={18} color="#DC2626" />
            <Text style={styles.logoutText}>Keluar</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Verifikasi Ujian</Text>
        <ExamInfoCard info={info} />

        <View style={styles.warningBox}>
          <Text style={styles.warningTitle}>Perhatian Sebelum Memulai</Text>
          <Text style={styles.warningItem}>
            • Aktifkan mode Jangan Ganggu (Do Not Disturb) atau matikan semua
            notifikasi.
          </Text>
          <Text style={styles.warningItem}>
            • Pastikan daya baterai mencukupi selama ujian berlangsung.
          </Text>
          <Text style={styles.warningItem}>
            • Keluar aplikasi, panggilan masuk, atau membuka notifikasi
            dihitung sebagai pelanggaran.
          </Text>
        </View>

        <PrimaryButton
          title="Siap Ujian"
          variant="success"
          onPress={handleSiapUjian}
          loading={loading}
          style={styles.btn}
        />
      </ScrollView>

      <CopyrightFooter />
    </BackgroundLayout>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  dropdown: {
    position: 'absolute',
    top: 112,
    right: 24,
    width: 210,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    zIndex: 50,
    elevation: 8,
  },
  dropdownName: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  dropdownKelas: { fontSize: 13, color: '#64748B', marginBottom: 10 },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  logoutText: { fontSize: 14, color: '#DC2626', fontWeight: '700' },
  scroll: { flexGrow: 1, justifyContent: 'center' },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 18,
  },
  warningBox: {
    marginTop: 18,
    backgroundColor: 'rgba(250,204,21,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(250,204,21,0.45)',
    borderRadius: 14,
    padding: 14,
  },
  warningTitle: {
    color: '#FDE047',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  warningItem: {
    color: '#F8FAFC',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 4,
  },
  btn: { marginTop: 22 },
});