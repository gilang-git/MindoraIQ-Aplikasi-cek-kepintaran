import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Device from 'expo-device';
import PrimaryButton from '../../components/PrimaryButton';
import { colors } from '../../styles';
import { showMessage } from '../../utils/dialog';
import {
  getCachedPushToken,
  getExpoProjectId,
  getNotificationPermissionGranted,
  registerForPushNotificationsAsync,
} from '../../lib/notificationService';

const SAMPLE_PAYLOAD = '{"screen": "/push", "orderId": "ORD-771", "discount": 99}';

const monoFont = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export default function PushTokenScreen() {
  const params = useLocalSearchParams();
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [isLoadingToken, setIsLoadingToken] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const refreshState = useCallback(async () => {
    const [cachedToken, granted] = await Promise.all([
      getCachedPushToken(),
      getNotificationPermissionGranted(),
    ]);
    if (cachedToken) setExpoPushToken(cachedToken);
    setPermissionGranted(granted);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshState();
    }, [refreshState])
  );

  const handleRegister = async () => {
    if (Platform.OS === 'web') {
      showMessage('Tidak Didukung di Browser', 'Jalankan aplikasi di Expo Go atau perangkat fisik.');
      return;
    }

    setIsLoadingToken(true);
    setStatusMessage(null);

    try {
      if (!Device.isDevice) {
        const message =
          'Gunakan perangkat fisik (bukan emulator/simulator) untuk mendapatkan token push.';
        setStatusMessage(message);
        showMessage('Perangkat Fisik Diperlukan', message);
        return;
      }

      const token = await registerForPushNotificationsAsync();

      if (!token) {
        const granted = await getNotificationPermissionGranted();
        const message = !granted
          ? 'Izin notifikasi ditolak. Aktifkan izin untuk mendapatkan token push.'
          : Platform.OS === 'android'
            ? 'Token push tidak tersedia. Di Android, push jarak jauh membutuhkan development build (bukan Expo Go) sejak SDK 53. Notifikasi lokal tetap berfungsi.'
            : 'Gagal mendapatkan token push. Pastikan perangkat fisik, internet aktif, dan projectId EAS sudah benar.';

        setStatusMessage(message);
        showMessage('Pendaftaran Push Belum Berhasil', message);
        return;
      }

      setExpoPushToken(token);
      setStatusMessage('Perangkat berhasil terdaftar. Token push siap disalin.');
      showMessage(
        'Token Push Ditemukan',
        'Salin token lalu uji pengiriman lewat Expo Push Tool.'
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Terjadi kesalahan saat mendaftarkan perangkat.';
      setStatusMessage(message);
      showMessage('Gagal', message);
    } finally {
      setIsLoadingToken(false);
      await refreshState();
    }
  };

  const handleCopyToken = async () => {
    if (!expoPushToken) return;
    await Clipboard.setStringAsync(expoPushToken);
    showMessage('Token Disalin', 'Tempel token di https://expo.dev/notifications.');
  };

  const handleOpenPushTool = async () => {
    try {
      await Linking.openURL('https://expo.dev/notifications');
    } catch {
      showMessage('Gagal Membuka Browser', 'Buka https://expo.dev/notifications secara manual.');
    }
  };

  const payloadEntries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== ''
  );
  const hasPayload = payloadEntries.length > 0;
  const projectId = getExpoProjectId();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heroCard}>
        <View style={styles.heroRow}>
          <View style={styles.heroIcon}>
            <Ionicons name="send-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.heroText}>
            <Text style={styles.heroTitle}>Notifikasi Push Jarak Jauh</Text>
            <Text style={styles.heroDesc}>
              Validasi perangkat, minta izin, ambil ExponentPushToken, lalu uji kirim dari cloud.
            </Text>
          </View>
        </View>

        <View style={styles.infoGrid}>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Perangkat</Text>
            <Text style={styles.infoValue}>
              {Device.isDevice ? 'Fisik' : 'Emulator / Simulator'}
            </Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Platform</Text>
            <Text style={styles.infoValue}>{Platform.OS.toUpperCase()}</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Izin Notifikasi</Text>
            <Text
              style={[
                styles.infoValue,
                permissionGranted ? styles.infoOk : styles.infoWarn,
              ]}
            >
              {permissionGranted === null
                ? 'Memeriksa...'
                : permissionGranted
                  ? 'Aktif'
                  : 'Belum'}
            </Text>
          </View>
        </View>
      </View>

      {Platform.OS === 'android' && (
        <View style={styles.noteBox}>
          <Ionicons name="information-circle-outline" size={18} color={colors.warning} />
          <Text style={styles.noteText}>
            Catatan Android: jika memakai Expo Go, remote push tidak tersedia sejak SDK 53.
            Gunakan development build/EAS untuk uji push jarak jauh; notifikasi lokal tetap berjalan.
          </Text>
        </View>
      )}

      <Text style={styles.sectionLabel}>Pendaftaran Perangkat</Text>
      <View style={styles.card}>
        <PrimaryButton
          title={isLoadingToken ? 'Mendaftarkan Perangkat...' : 'Daftarkan & Ambil Token Push'}
          icon="notifications-outline"
          onPress={handleRegister}
          disabled={isLoadingToken}
        />

        {isLoadingToken && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.loadingText}>Menghubungi Expo Push Service...</Text>
          </View>
        )}

        {statusMessage && <Text style={styles.statusMessage}>{statusMessage}</Text>}

        <Text style={styles.helperText}>
          Alur: Device.isDevice → channel Android → izin → getExpoPushTokenAsync.
        </Text>
        <Text style={styles.metaText}>Project ID: {projectId ?? 'Tidak ditemukan'}</Text>
      </View>

      <Text style={styles.sectionLabel}>Token Perangkat</Text>
      <View style={styles.card}>
        <View style={styles.tokenBox}>
          <Text style={[styles.tokenText, { fontFamily: monoFont }]} selectable>
            {expoPushToken ?? 'Token belum tersedia. Tekan tombol di atas untuk mendaftar.'}
          </Text>
        </View>

        <PrimaryButton
          title="Salin Token"
          icon="copy-outline"
          variant="outline"
          onPress={handleCopyToken}
          disabled={!expoPushToken}
          style={styles.cardButton}
        />
        <PrimaryButton
          title="Buka Expo Push Tool"
          icon="open-outline"
          variant="secondary"
          onPress={handleOpenPushTool}
          style={styles.cardButton}
        />
      </View>

      <Text style={styles.sectionLabel}>Cara Uji Push Jarak Jauh</Text>
      <View style={styles.card}>
        <Text style={styles.stepText}>
          1. Salin ExponentPushToken dari layar ini.
        </Text>
        <Text style={styles.stepText}>
          2. Buka https://expo.dev/notifications di browser komputer.
        </Text>
        <Text style={styles.stepText}>
          3. Isi Token Push Expo, judul, isi, dan Data (JSON) di bawah ini.
        </Text>
        <Text style={styles.stepText}>
          4. Klik Kirim Notifikasi, lalu cek notifikasi di perangkat.
        </Text>
        <Text style={styles.stepText}>
          5. Ketuk notifikasi (foreground/background/cold-start) untuk menguji perutean.
        </Text>

        <View style={styles.codeBox}>
          <Text style={styles.codeLabel}>Judul</Text>
          <Text style={[styles.codeText, { fontFamily: monoFont }]}>Misi Baru MindoraIQ</Text>
          <Text style={styles.codeLabel}>Isi</Text>
          <Text style={[styles.codeText, { fontFamily: monoFont }]}>
            Buka payload ini untuk masuk ke layar push.
          </Text>
          <Text style={styles.codeLabel}>Data (JSON)</Text>
          <Text style={[styles.codeText, { fontFamily: monoFont }]} selectable>
            {SAMPLE_PAYLOAD}
          </Text>
        </View>
      </View>

      <Text style={styles.sectionLabel}>Payload Diterima</Text>
      <View style={styles.card}>
        {hasPayload ? (
          <>
            <View style={styles.payloadHeader}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={styles.payloadTitle}>Notifikasi berhasil dirutekan ke /push</Text>
            </View>
            <View style={styles.codeBox}>
              <Text style={[styles.codeText, { fontFamily: monoFont }]} selectable>
                {JSON.stringify(params, null, 2)}
              </Text>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.emptyPayloadText}>
              Belum ada payload yang diterima dari notifikasi.
            </Text>
            <Pressable style={styles.examplePayload} disabled>
              <Text style={styles.codeLabel}>Contoh payload yang diuji</Text>
              <Text style={[styles.codeText, { fontFamily: monoFont }]}>
                {SAMPLE_PAYLOAD}
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 14,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroText: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  heroDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
    marginTop: 2,
  },
  infoGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 14,
  },
  infoCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  infoDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
    textAlign: 'center',
  },
  infoOk: {
    color: colors.success,
  },
  infoWarn: {
    color: colors.warning,
  },
  noteBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.warningSoft,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.warning,
    padding: 12,
    marginBottom: 14,
  },
  noteText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: colors.textPrimary,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 18,
  },
  cardButton: {
    marginTop: 10,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  loadingText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  statusMessage: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textPrimary,
    marginTop: 10,
  },
  helperText: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
    marginTop: 10,
  },
  metaText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
  },
  tokenBox: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  tokenText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textPrimary,
  },
  stepText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  codeBox: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
  },
  codeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 3,
    marginTop: 6,
  },
  codeText: {
    fontSize: 11,
    lineHeight: 17,
    color: '#E2E8F0',
    marginBottom: 4,
  },
  payloadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  payloadTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.success,
  },
  emptyPayloadText: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  examplePayload: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
  },
});
