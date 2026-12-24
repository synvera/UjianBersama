import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { BackgroundLayout, CopyrightFooter } from '../components/Layout';
import { PrimaryButton } from '../components/Buttons';

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

export const WelcomePage: React.FC<Props> = ({ navigation }) => {
  return (
    <BackgroundLayout variant="full-photo" style={styles.container}>
      <View style={styles.topSpacer} />
      <View style={styles.content}>
        <Text style={styles.title}>Selamat Datang!</Text>
        <Text style={styles.description}>
          Platform UjianBersama untuk pelaksanaan ujian sekolah berbasis
          komputer secara aman, tertib, dan terintegrasi.
        </Text>
      </View>

      <View style={styles.bottomArea}>
        <PrimaryButton
          title="Login"
          onPress={() => navigation.navigate('Login')}
          style={styles.loginButton}
        />
        <CopyrightFooter />
      </View>
    </BackgroundLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingBottom: 60,
    justifyContent: 'space-between',
  },
  topSpacer: { flex: 1 },
  content: {
    marginBottom: 40,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: '#E2E8F0',
    textAlign: 'center',
  },
  bottomArea: {
    alignItems: 'center',
  },
  loginButton: {
    width: '100%',
  },
});