import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types';
import { BackgroundLayout, CopyrightFooter } from '../components/Layout';
import { BackButton, PrimaryButton } from '../components/Buttons';
import { FormInput, PasswordInput } from '../components/Inputs';
import { api } from '../services/api';
import { storage } from '../services/storage';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export const LoginPage: React.FC<Props> = ({ navigation }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    storage.getRememberedUsername().then((saved) => {
      if (saved) {
        setUsername(saved);
        setRememberMe(true);
      }
    });
  }, []);

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      Alert.alert('Validasi', 'Username dan password wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.loginSiswa(username.trim(), password);
      await storage.saveToken(res.accessToken);
      await storage.saveRememberMe(rememberMe, username.trim());
      navigation.reset({
        index: 0,
        routes: [{ name: 'ExamCode' }],
      });
    } catch (err: any) {
      Alert.alert(
        'Login Gagal',
        err?.message ||
          'Periksa kembali username, password, atau hubungi Admin jika perangkat berbeda.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <BackgroundLayout variant="dark-gradient">
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <BackButton onPress={() => navigation.goBack()} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Masuk Akun Siswa</Text>
          <Text style={styles.subtitle}>
            Gunakan akun yang diberikan oleh Admin sekolah.
          </Text>

          <FormInput
            label="Username"
            placeholder="Masukkan username"
            value={username}
            onChangeText={setUsername}
          />

          <PasswordInput
            label="Password"
            placeholder="Masukkan password"
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            style={styles.rememberRow}
            onPress={() => setRememberMe((v) => !v)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={rememberMe ? 'checkbox' : 'square-outline'}
              size={22}
              color={rememberMe ? '#60A5FA' : '#CBD5E1'}
            />
            <Text style={styles.rememberText}>Ingatkan Saya</Text>
          </TouchableOpacity>

          <PrimaryButton
            title="Login"
            onPress={handleLogin}
            loading={loading}
            style={styles.btn}
          />
        </ScrollView>

        <CopyrightFooter />
      </KeyboardAvoidingView>
    </BackgroundLayout>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#CBD5E1',
    marginBottom: 28,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  rememberText: {
    color: '#E2E8F0',
    fontSize: 14,
  },
  btn: {
    marginTop: 4,
  },
});