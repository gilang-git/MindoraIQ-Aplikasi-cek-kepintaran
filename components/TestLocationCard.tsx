import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuiz } from '../context/QuizContext';
import { colors } from '../styles';
import { captureTestLocation, requestLocationPermission } from '../utils/location';

export default function TestLocationCard() {
  const { testLocation, setTestLocation } = useQuiz();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGetLocation = async () => {
    setErrorMsg(null);
    if (!(await requestLocationPermission())) {
      setErrorMsg('Izin lokasi belum diberikan. Lokasi tes tidak dicatat.');
      return;
    }

    setIsLoading(true);
    try {
      setTestLocation(await captureTestLocation());
    } catch (error) {
      console.warn('Gagal mengambil lokasi:', error);
      setErrorMsg('Lokasi tidak dapat diambil. Pastikan GPS aktif lalu coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.iconWrap}>
          <Ionicons name="location-outline" size={18} color={colors.primary} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>Lokasi Tes</Text>
          <Text style={styles.subtitle}>Catat lokasi tempat Anda mengerjakan tes</Text>
        </View>
        <Pressable style={styles.actionBtn} onPress={handleGetLocation} disabled={isLoading}>
          {isLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Text style={styles.actionText}>{testLocation ? 'Perbarui' : 'Ambil'}</Text>
          )}
        </Pressable>
      </View>

      {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

      {testLocation && (
        <View style={styles.infoBox}>
          {testLocation.address && <Text style={styles.address}>{testLocation.address}</Text>}
          <Text style={styles.infoText}>Latitude: {testLocation.latitude.toFixed(6)}</Text>
          <Text style={styles.infoText}>Longitude: {testLocation.longitude.toFixed(6)}</Text>
          <Text style={styles.infoText}>
            Akurasi: {testLocation.accuracy != null ? `±${Math.round(testLocation.accuracy)} m` : '-'}
          </Text>
          <Text style={styles.timeText}>Dicatat {testLocation.capturedAt}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  actionBtn: {
    minWidth: 72,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    marginTop: 10,
  },
  infoBox: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    gap: 2,
  },
  address: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  timeText: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
  },
});
