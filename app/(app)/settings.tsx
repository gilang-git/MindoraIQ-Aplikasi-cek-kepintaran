import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import TestLocationCard from '../../components/TestLocationCard';
import { colors } from '../../styles';

export default function SettingsScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionHeader}>Perangkat</Text>
      <TestLocationCard />

      <Text style={styles.sectionHeader}>Notifikasi</Text>
      <Pressable style={styles.menuCard} onPress={() => router.push('/local')}>
        <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="notifications-outline" size={18} color={colors.primary} />
        </View>
        <View style={styles.menuText}>
          <Text style={styles.menuTitle}>Notifikasi Lokal & Terjadwal</Text>
          <Text style={styles.menuDesc}>
            Uji trigger instan, alarm harian, dan pembatalan pengingat misi.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>

      <Pressable style={styles.menuCard} onPress={() => router.push('/push')}>
        <View style={[styles.iconWrap, { backgroundColor: colors.accentSoft }]}>
          <Ionicons name="send-outline" size={18} color={colors.accent} />
        </View>
        <View style={styles.menuText}>
          <Text style={styles.menuTitle}>Push Token & Pengujian Cloud</Text>
          <Text style={styles.menuDesc}>
            Ambil ExponentPushToken, salin, dan uji notifikasi push jarak jauh.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>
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
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuText: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  menuDesc: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.textSecondary,
    marginTop: 1,
  },
});
