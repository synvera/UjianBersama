import React, { useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList, SiswaUser } from '../types';
import { BackgroundLayout, CopyrightFooter } from '../components/Layout';
import { PrimaryButton, ProfileButton } from '../components/Buttons';
import { api } from '../services/api';
import { storage } from '../services/storage';

type Props = NativeStackScreenProps<RootStackParamList, 'ExamCode'>;

export const ExamCodePage: React.FC<Props> = ({ navigation }) => {
  const [kode, setKode] = useState('');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<SiswaUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    api
      .getMe()
      .then(setUser)
      .catch(() => {});
  }, []);

  const handleMasukUjian = async () => {
    const cleanKode = kode.replace(/\D/g, '');
    if (cleanKode.length !== 6) {
      Alert.alert('Validasi', 'Kode ujian harus terdiri dari 6 digit angka.');
      return;
    }

    setLoading(true);
    try {
      const info = await api.validasiKodeUjian(cleanKode);
      navigation.navigate('ExamVerification', { info });
    } catch (err: any) {
      Alert.alert(
        'Kode Ujian Tidak Valid',
        err?.message || 'Kode ujian tidak ditemukan, belum aktif, atau kelas Anda tidak terdaftar.',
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
        <View />
        <ProfileButton onPress={() => setMenuOpen((v) => !v)} />
      </View>

      {menuOpen && (
        <View style={styles.dropdown}>
          <Text style={styles.dropdownName}>{user?.nama || 'Siswa'}</Text>
          <Text style={styles.dropdownKelas}>
            Kelas: {user?.kelas || '-'}
          </Text>
          <TouchableOpacity
            style={styles.profileLink}
            onPress={() => {
              setMenuOpen(false);
              navigation.navigate('Profile');
            }}
          >
            <Ionicons name="person-outline" size={18} color="#1E293B" />
            <Text style={styles.profileLinkText}>Lihat Profil</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutRow} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={18} color="#DC2626" />
            <Text style={styles.logoutText}>Keluar</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.content}>
        <Text style={styles.title}>Masukkan Kode Ujian</Text>
        <Text style={styles.subtitle}>
          Masukkan 6 digit kode ujian yang diberikan oleh Pengawas Ruangan.
        </Text>

        <TextInput
          style={styles.codeInput}
          placeholder="000000"
          placeholderTextColor="#64748B"
          keyboardType="number-pad"
          maxLength={6}
          value={kode}
          onChangeText={(text) => setKode(text.replace(/\D/g, ''))}
        />

        <PrimaryButton
          title="Masuk Ujian"
          onPress={handleMasukUjian}
          loading={loading}
        />
      </View>

      <CopyrightFooter />
    </BackgroundLayout>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdown: {
    position: 'absolute',
    top: 112,
    right: 24,
    width: 220,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    zIndex: 50,
    elevation: 8,
  },
  dropdownName: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  dropdownKelas: { fontSize: 13, color: '#64748B', marginBottom: 12 },
  profileLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  profileLinkText: { fontSize: 14, color: '#1E293B', fontWeight: '500' },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  logoutText: { fontSize: 14, color: '#DC2626', fontWeight: '700' },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#CBD5E1',
    textAlign: 'center',
    marginBottom: 28,
  },
  codeInput: {
    height: 60,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)',
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 10,
    marginBottom: 24,
  },
});