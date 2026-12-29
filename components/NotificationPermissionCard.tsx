import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PrimaryButton from './PrimaryButton';
import { colors } from '../styles';

interface Props {
  permissionGranted: boolean | null;
  busy: boolean;
  onRequest: () => void;
}

export default function NotificationPermissionCard({ permissionGranted, busy, onRequest }: Props) {
  const label = permissionGranted === null ? 'Memeriksa...' : permissionGranted ? 'Aktif' : 'Belum diizinkan';
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.iconWrap}><Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} /></View>
        <View style={styles.flex}>
          <Text style={styles.title}>Izin Notifikasi</Text>
          <Text style={styles.desc}>Diperlukan sebelum notifikasi lokal dapat tampil.</Text>
        </View>
        <View style={[styles.pill, permissionGranted ? styles.pillOk : styles.pillWarn]}>
          {permissionGranted === null
            ? <ActivityIndicator size="small" color={colors.warning} />
            : <Text style={[styles.pillText, permissionGranted ? styles.textOk : styles.textWarn]}>{label}</Text>}
        </View>
      </View>
      {!permissionGranted && permissionGranted !== null && (
        <PrimaryButton title="Minta Izin Notifikasi" icon="shield-checkmark-outline" onPress={onRequest} disabled={busy} style={styles.btn} />
      )}
    </View>
  );
}

export function NotificationFeedback({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.feedback}>
      <Ionicons name="checkmark-circle-outline" size={18} color={colors.success} />
      <Text style={styles.feedbackText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: { width: 40, height: 40, borderRadius: 10, backgroundColor: colors.primarySoft, justifyContent: 'center', alignItems: 'center' },
  flex: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  desc: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  pillOk: { backgroundColor: colors.successSoft },
  pillWarn: { backgroundColor: colors.warningSoft },
  pillText: { fontSize: 11, fontWeight: '700' },
  textOk: { color: colors.success },
  textWarn: { color: colors.warning },
  btn: { marginTop: 12 },
  feedback: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: colors.successSoft, borderRadius: 10, borderWidth: 1, borderColor: colors.success, padding: 12, marginBottom: 14 },
  feedbackText: { flex: 1, fontSize: 12, lineHeight: 17, color: colors.textPrimary },
});
