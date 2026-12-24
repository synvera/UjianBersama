import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList, SiswaUser } from '../types';
import { BackgroundLayout, CopyrightFooter } from '../components/Layout';
import { BackButton, PrimaryButton } from '../components/Buttons';
import { api } from '../services/api';
import { storage } from '../services/storage';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

export const ProfilePage: React.FC<Props> = ({ navigation }) => {
  const [user, setUser] = useState<SiswaUser | null>(null);

  useEffect(() => {
    api
      .getMe()
      .then(setUser)
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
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
        <Text style={styles.headerTitle}>Profil Siswa</Text>
        <View style={styles.spacer} />
      </View>

      <View style={styles.content}>
        <View style={styles.card}>
          <ProfileRow label="Nama Lengkap" value={user?.nama || '-'} />
          <ProfileRow label="Username" value={user?.username || '-'} />
          <ProfileRow label="NIS / NISN" value={user?.nis || '-'} />
          <ProfileRow label="Kelas" value={user?.kelas || '-'} last />
        </View>

        <PrimaryButton
          title="Keluar Akun"
          variant="neutral"
          onPress={handleLogout}
          style={styles.logoutBtn}
        />
      </View>

      <CopyrightFooter />
    </BackgroundLayout>
  );
};

const ProfileRow: React.FC<{ label: string; value: string; last?: boolean }> = ({
  label,
  value,
  last,
}) => (
  <View style={[styles.row, !last && styles.rowBorder]}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={styles.rowValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  spacer: { width: 44 },
  content: { flex: 1, justifyContent: 'center' },
  card: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    padding: 16,
  },
  row: { paddingVertical: 12 },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  rowLabel: { color: '#CBD5E1', fontSize: 12, marginBottom: 2 },
  rowValue: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  logoutBtn: { marginTop: 24 },
});