import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types';
import { PrimaryButton } from '../components/Buttons';
import { CopyrightFooter } from '../components/Layout';

type Props = NativeStackScreenProps<RootStackParamList, 'ExamCompleted'>;

export const ExamCompletedPage: React.FC<Props> = ({ navigation, route }) => {
  const { namaUjian } = route.params;

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Ionicons name="checkmark-circle" size={84} color="#16A34A" />
        <Text style={styles.title}>Ujian Selesai!</Text>
        <Text style={styles.desc}>
          Jawaban Anda untuk ujian "{namaUjian}" telah berhasil disimpan ke
          server.
        </Text>
        <PrimaryButton
          title="Kembali ke Beranda"
          onPress={() =>
            navigation.reset({ index: 0, routes: [{ name: 'ExamCode' }] })
          }
          style={styles.btn}
        />
      </View>
      <CopyrightFooter light={false} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 60,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 16,
  },
  desc: {
    fontSize: 15,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 10,
    marginBottom: 28,
  },
  btn: {
    width: '100%',
  },
});