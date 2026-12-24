import React from 'react';
import {
  ImageBackground,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

// Sesuai SSOT Bagian 9.1: padding standar Atas 60, Kanan 24, Bawah 60, Kiri 24
export const STANDARD_PADDING = {
  paddingTop: 60,
  paddingRight: 24,
  paddingBottom: 60,
  paddingLeft: 24,
};

interface BackgroundLayoutProps {
  children: React.ReactNode;
  variant?: 'full-photo' | 'dark-gradient';
  style?: ViewStyle;
}

export const BackgroundLayout: React.FC<BackgroundLayoutProps> = ({
  children,
  variant = 'dark-gradient',
  style,
}) => {
  // Jika assets/exam-bg.jpg belum ditambahkan, pakai background gelap sebagai fallback sementara
  let bgSource: any = null;
  try {
    bgSource = require('../../assets/exam-bg.jpg');
  } catch {
    bgSource = null;
  }

  const content = (
    <LinearGradient
      colors={
        variant === 'full-photo'
          ? ['rgba(0,0,0,0.15)', 'rgba(0,0,0,0.65)']
          : ['rgba(15,23,42,0.72)', 'rgba(2,6,23,0.96)']
      }
      style={[styles.overlay, variant !== 'full-photo' && STANDARD_PADDING, style]}
    >
      {children}
    </LinearGradient>
  );

  if (bgSource) {
    return (
      <ImageBackground source={bgSource} style={styles.flex} resizeMode="cover">
        {content}
      </ImageBackground>
    );
  }

  return <View style={[styles.flex, styles.fallbackBg]}>{content}</View>;
};

export const CopyrightFooter: React.FC<{ light?: boolean }> = ({
  light = true,
}) => (
  <View style={styles.footerContainer}>
    <Text style={[styles.footerText, { color: light ? '#CBD5E1' : '#64748B' }]}>
      © 2026 Moch. Khahfi.
    </Text>
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fallbackBg: { backgroundColor: '#0F172A' },
  overlay: { flex: 1 },
  footerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  footerText: {
    fontSize: 12,
    letterSpacing: 0.3,
  },
});