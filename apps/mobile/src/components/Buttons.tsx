import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const BackButton: React.FC<{ onPress: () => void }> = ({ onPress }) => (
  <TouchableOpacity style={styles.iconBtn} onPress={onPress} activeOpacity={0.8}>
    <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
  </TouchableOpacity>
);

export const ProfileButton: React.FC<{ onPress: () => void }> = ({
  onPress,
}) => (
  <TouchableOpacity style={styles.iconBtn} onPress={onPress} activeOpacity={0.8}>
    <Ionicons name="person-circle-outline" size={26} color="#FFFFFF" />
  </TouchableOpacity>
);

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'success' | 'neutral' | 'warning';
  style?: ViewStyle;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  style,
}) => {
  const bgMap = {
    primary: '#2563EB',
    success: '#16A34A',
    neutral: '#64748B',
    warning: '#FACC15',
  };
  const textColor = variant === 'warning' ? '#0F172A' : '#FFFFFF';

  return (
    <TouchableOpacity
      style={[
        styles.primaryBtn,
        { backgroundColor: bgMap[variant] },
        (disabled || loading) && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.primaryBtnText, { color: textColor }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.6,
  },
});