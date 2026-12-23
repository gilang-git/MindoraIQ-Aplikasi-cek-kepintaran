import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import PrimaryButton from '../../components/PrimaryButton';
import TimeWidget from '../../components/TimeWidget';
import { useQuiz } from '../../context/QuizContext';
import { useAuth } from '../../context/AuthContext';
import { getCategories, getTotalQuestionCount } from '../../database/questionBank';
import { CategoryItem } from '../../types/quiz';
import { colors } from '../../styles';
import { confirmAction } from '../../utils/dialog';
import { MINDORAIQ_DISCLAIMER } from '../../utils/scoring';

export default function HomeScreen() {
  const router = useRouter();
  const { userName, setUserName, history } = useQuiz();
  const { user, signOut } = useAuth();

  const [tempName, setTempName] = useState<string>(userName || 'Gilang');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [totalQuestions, setTotalQuestions] = useState<number>(0);
  const [isLoadingCategories, setIsLoadingCategories] = useState<boolean>(true);

  useEffect(() => {
    let isActive = true;

    const loadCatalog = async () => {
      try {
        const [loadedCategories, count] = await Promise.all([
          getCategories(),
          getTotalQuestionCount(),
        ]);
        if (!isActive) return;
        setCategories(loadedCategories);
        setTotalQuestions(count);
      } catch (error) {
        console.warn('Gagal memuat bank soal dari Supabase:', error);
      } finally {
        if (isActive) setIsLoadingCategories(false);
      }
    };

    loadCatalog();

    return () => {
      isActive = false;
    };
  }, []);

  const handleSaveName = () => {
    if (tempName.trim().length > 0) {
      setUserName(tempName.trim());
    } else {
      setTempName(userName || 'Gilang');
    }
    setIsEditing(false);
  };

  const handleSignOut = () => {
    confirmAction({
      title: 'Keluar Akun',
      message: 'Anda akan keluar dari sesi saat ini. Lanjutkan?',
      confirmText: 'Keluar',
      destructive: true,
      onConfirm: () => signOut(),
    });
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView
        contentContainerStyle={styles.scrollArea}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerCard}>
          <View style={styles.brandRow}>
            <View style={styles.logoMark}>
              <Text style={styles.logoMarkText}>M</Text>
            </View>
            <View style={styles.brandTextCol}>
              <Text style={styles.brandTitle}>MindoraIQ</Text>
              <Text style={styles.brandSubtitle}>Praktikum Pemrograman Mobile</Text>
            </View>
            <Pressable style={styles.settingsBtn} onPress={() => router.push('/settings')}>
              <Ionicons name="settings-outline" size={18} color={colors.textSecondary} />
            </Pressable>
            <Pressable style={styles.signOutBtn} onPress={handleSignOut}>
              <Ionicons name="log-out-outline" size={16} color={colors.danger} />
              <Text style={styles.signOutBtnText}>Keluar</Text>
            </Pressable>
          </View>

          {user?.email && (
            <View style={styles.accountBadge}>
              <Ionicons name="person-circle-outline" size={14} color={colors.textSecondary} />
              <Text style={styles.accountBadgeText} numberOfLines={1}>
                Masuk sebagai {user.email}
              </Text>
            </View>
          )}

          <View style={styles.studentCard}>
            <Text style={styles.studentLabel}>Nama Peserta / Mahasiswa</Text>
            {isEditing ? (
              <View style={styles.editRow}>
                <TextInput
                  style={styles.textInput}
                  value={tempName}
                  onChangeText={setTempName}
                  placeholder="Ketik nama Anda..."
                  placeholderTextColor={colors.textMuted}
                  maxLength={30}
                  autoFocus
                />
                <Pressable style={styles.saveBtn} onPress={handleSaveName}>
                  <Text style={styles.saveBtnText}>Simpan</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={styles.nameRow}
                onPress={() => setIsEditing(true)}
              >
                <Text style={styles.studentName}>{userName || 'Gilang'}</Text>
                <View style={styles.editPencil}>
                  <Ionicons name="pencil-sharp" size={14} color={colors.primaryLight} />
                  <Text style={styles.editHint}>Ubah</Text>
                </View>
              </Pressable>
            )}
          </View>

          <TimeWidget />
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{categories.length}</Text>
            <Text style={styles.statDesc}>Kategori</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{totalQuestions}</Text>
            <Text style={styles.statDesc}>Total Soal</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{history.length}</Text>
            <Text style={styles.statDesc}>Sesi Riwayat</Text>
          </View>
        </View>

        <View style={styles.actionBlock}>
          <PrimaryButton
            title="Mulai Pengerjaan Tes"
            icon="play"
            onPress={() => router.push('/category')}
            size="lg"
          />
          <PrimaryButton
            title={`Lihat Riwayat Hasil (${history.length})`}
            icon="time-outline"
            variant="outline"
            onPress={() => router.push('/history')}
            style={styles.secondaryAction}
          />
          <PrimaryButton
            title="Notifikasi & Pengingat"
            icon="notifications-outline"
            variant="outline"
            onPress={() => router.push('/local')}
            style={styles.secondaryAction}
          />
        </View>

        <View style={styles.sectionWrap}>
          <View style={styles.sectionTop}>
            <Text style={styles.sectionHeader}>Daftar Kategori Soal</Text>
            <Text style={styles.sectionNote}>Pilih untuk mulai cepat</Text>
          </View>

          {isLoadingCategories ? (
            <View style={styles.catalogLoading}>
              <ActivityIndicator size="small" color={colors.primaryLight} />
              <Text style={styles.catalogLoadingText}>Memuat bank soal dari Supabase...</Text>
            </View>
          ) : (
            <View style={styles.categoryStack}>
              {categories.map((cat) => (
                <Pressable
                  key={cat.id}
                  style={styles.catItem}
                  onPress={() => router.push({ pathname: '/quiz', params: { category: cat.id } })}
                >
                  <View style={styles.catLeft}>
                    <View style={styles.catIconWrap}>
                      <Ionicons name={cat.icon as any} size={20} color={colors.dark} />
                    </View>
                    <View>
                      <Text style={styles.catTitle}>{cat.name}</Text>
                      <Text style={styles.catDetail}>{cat.questionCount} soal latihan</Text>
                    </View>
                  </View>

                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View style={styles.footerNote}>
          <Ionicons name="information-circle-outline" size={16} color={colors.textSecondary} />
          <Text style={styles.footerNoteText}>{MINDORAIQ_DISCLAIMER}</Text>
        </View>

        <View style={styles.authorFooter}>
          <Text style={styles.authorText}>MindoraIQ • Tugas Praktikum Pemrograman Mobile</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollArea: {
    padding: 18,
    backgroundColor: colors.background,
    minHeight: '100%',
  },
  headerCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 20,
    marginTop: -8,
    marginBottom: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoMark: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  logoMarkText: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textOnPrimary,
  },
  brandTextCol: {
    flex: 1,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: 0.3,
  },
  brandSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  settingsBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  signOutBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  accountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  accountBadgeText: {
    flex: 1,
    fontSize: 12,
    color: colors.textSecondary,
  },
  studentCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  studentLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  editPencil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editHint: {
    fontSize: 12,
    color: colors.primaryLight,
    fontWeight: '600',
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  textInput: {
    flex: 1,
    height: 38,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 8,
    paddingHorizontal: 12,
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '500',
  },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveBtnText: {
    color: colors.textOnPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  actionBlock: {
    gap: 10,
    marginBottom: 20,
  },
  secondaryAction: {
    backgroundColor: colors.surface,
  },
  sectionWrap: {
    marginBottom: 20,
  },
  sectionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionNote: {
    fontSize: 12,
    color: colors.textMuted,
  },
  categoryStack: {
    gap: 8,
  },
  catalogLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  catalogLoadingText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  catItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  catIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  catDetail: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  footerNote: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.surfaceAlt,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  footerNoteText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  authorFooter: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  authorText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '500',
  },
});