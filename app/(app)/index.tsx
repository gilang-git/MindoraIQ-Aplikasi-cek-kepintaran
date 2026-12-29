import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Brand, PuzzleArt } from '../../components/Brand';
import CategoryGrid from '../../components/CategoryGrid';
import TimeWidget from '../../components/TimeWidget';
import { useQuiz } from '../../context/QuizContext';
import { useAuth } from '../../context/AuthContext';
import { getCategories, getTotalQuestionCount } from '../../database/questionBank';
import { CategoryItem } from '../../types/quiz';
import { colors, globalStyles } from '../../styles';
import { confirmAction } from '../../utils/dialog';
import { MINDORAIQ_DISCLAIMER } from '../../utils/scoring';

export default function HomeScreen() {
  const router = useRouter();
  const { userName, setUserName, history } = useQuiz();
  const { user, signOut } = useAuth();

  const [tempName, setTempName] = useState<string>(userName);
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
      setTempName(userName);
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

  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 1000 && fontScale <= 1.25;
  const showArt = width >= 660 && fontScale <= 1.35;
  const latest = history[0];

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={styles.nav}>
          <View style={[styles.frame, styles.bar]}>
            <Brand />
            <View style={styles.spacer} />
            {wide && <Text numberOfLines={1} style={styles.email}>{user?.email}</Text>}
            <Pressable accessibilityRole="button" accessibilityLabel="Pengaturan"
              style={styles.control} onPress={() => router.push('/settings')}>
              <Ionicons name="settings-outline" size={22} color={colors.textSecondary} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Keluar akun"
              style={styles.control} onPress={handleSignOut}>
              <Ionicons name="log-out-outline" size={22} color={colors.danger} />
            </Pressable>
          </View>
        </View>
        <View style={[styles.frame, styles.page]}>
          <View style={styles.profile}>
            {isEditing ? (
              <View style={globalStyles.row}>
                <TextInput style={styles.input} value={tempName} onChangeText={setTempName}
                  accessibilityLabel="Nama peserta" placeholder="Nama peserta" maxLength={30}
                  autoFocus onSubmitEditing={handleSaveName} />
                <Pressable accessibilityRole="button" style={styles.save} onPress={handleSaveName}>
                  <Text style={styles.link}>Simpan</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable accessibilityRole="button" accessibilityHint="Ubah nama peserta"
                style={styles.greeting} onPress={() => { setTempName(userName); setIsEditing(true); }}>
                <Text style={[globalStyles.heading, styles.shrink]}>Halo, {userName}!</Text>
                <Ionicons name="pencil-outline" size={18} color={colors.textMuted} />
              </Pressable>
            )}
            {!wide && <Text style={styles.email} numberOfLines={1}>{user?.email}</Text>}
          </View>
          <View style={[styles.hero, showArt && styles.largeHero]}>
            <View style={styles.intro}>
              <Text style={styles.kicker}>LATIHAN KOGNITIF</Text>
              <Text style={[styles.headline, showArt && styles.largeHeadline]}>Siap mengasah pikiran?</Text>
              <Text style={styles.caption}>
                {totalQuestions ? totalQuestions + ' soal dalam ' + categories.length + ' kategori. ' : ''}
                Pilih satu topik atau latihan campuran.
              </Text>
              <View style={styles.launch}>
                <Pressable accessibilityRole="button" onPress={() => router.push('/category')}
                  style={({ pressed }) => [styles.start, pressed && styles.pressed]}>
                  <Text style={styles.startText}>Mulai latihan</Text>
                  <Ionicons name="arrow-forward" size={20} color={colors.textPrimary} />
                </Pressable>
                {!showArt && width >= 375 && fontScale <= 1.1 && <PuzzleArt size={84} />}
              </View>
            </View>
            {showArt && <PuzzleArt size={wide ? 248 : 194} />}
          </View>
          <View style={[styles.sections, wide && styles.columns]}>
            <View style={wide && styles.spacer}>
              <Text style={styles.sectionTitle}>Latihan per kategori</Text>
              {isLoadingCategories ? (
                <ActivityIndicator accessibilityLabel="Memuat kategori" color={colors.primary} />
              ) : categories.length ? (
                <CategoryGrid items={categories}
                  onSelect={category => router.push({ pathname: '/quiz', params: { category } })} />
              ) : <Text style={globalStyles.body}>Kategori belum tersedia. Periksa koneksi internetmu.</Text>}
            </View>
            <View style={wide && styles.sidebar}>
              <Text style={styles.sectionTitle}>Aktivitasmu</Text>
              <View style={globalStyles.card}>
                <Pressable accessibilityRole="button" style={styles.action} onPress={() => router.push('/history')}>
                  <Ionicons name="time-outline" size={23} color={colors.primary} />
                  <View style={styles.spacer}>
                    <Text style={styles.actionTitle}>Riwayat latihan ({history.length})</Text>
                    <Text style={styles.hint}>{latest ? 'Terakhir: ' + latest.category + ' · ' + latest.percentage + '%' : 'Belum ada sesi latihan'}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
                <Pressable accessibilityRole="button" style={[styles.action, styles.divider]} onPress={() => router.push('/local')}>
                  <Ionicons name="notifications-outline" size={23} color={colors.primary} />
                  <Text style={[styles.actionTitle, styles.spacer]}>Notifikasi & pengingat</Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
                <TimeWidget />
              </View>
            </View>
          </View>
          <Text style={styles.note}>{MINDORAIQ_DISCLAIMER}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', maxWidth: 1120, paddingHorizontal: 16, alignSelf: 'center' },
  nav: { backgroundColor: 'white', borderBottomWidth: 1, borderColor: colors.border },
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: 68, flexWrap: 'wrap', alignContent: 'center', paddingVertical: 8 },
  page: { paddingTop: 16, paddingBottom: 42, gap: 20 },
  spacer: { flex: 1 },
  shrink: { flexShrink: 1 },
  email: { flexShrink: 1, color: colors.textMuted, fontSize: 14, marginRight: 10 },
  control: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  profile: { gap: 2 },
  greeting: { ...globalStyles.row, alignSelf: 'flex-start', minHeight: 44 },
  input: { flex: 1, minWidth: 0, backgroundColor: 'white', padding: 12, borderRadius: 12,
    color: colors.textPrimary, borderColor: colors.primary, borderWidth: 1, fontSize: 16 },
  save: { padding: 14, backgroundColor: colors.primarySoft, borderRadius: 12 },
  link: { color: colors.primary, fontWeight: '700' },
  hero: { backgroundColor: '#4234BA', borderRadius: 24, padding: 20 },
  largeHero: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 36, paddingVertical: 12, gap: 16 },
  intro: { gap: 10, flexShrink: 1, flexGrow: 1, paddingVertical: 4 },
  kicker: { fontSize: 12, fontWeight: '700', color: '#ABF6DF', letterSpacing: 1.6 },
  headline: { fontSize: 28, fontWeight: '800', letterSpacing: -1, color: 'white' },
  largeHeadline: { fontSize: 36 },
  caption: { color: '#F1EFFF', fontSize: 16, lineHeight: 24, maxWidth: 490 },
  launch: { ...globalStyles.row, justifyContent: 'space-between', marginTop: 6 },
  start: { ...globalStyles.row, flexShrink: 1, backgroundColor: '#A4F1D9', borderRadius: 14,
    paddingHorizontal: 20, minHeight: 50 },
  startText: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  pressed: { opacity: 0.85 },
  sections: { gap: 24 },
  columns: { flexDirection: 'row', gap: 32 },
  sectionTitle: { ...globalStyles.heading, fontSize: 20, marginBottom: 16 },
  sidebar: { width: '32%' },
  action: { ...globalStyles.row, minHeight: 48 },
  divider: { borderTopColor: colors.border, borderTopWidth: 1, marginTop: 12, paddingTop: 12 },
  actionTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  hint: { color: colors.textSecondary, fontSize: 13, marginTop: 4 },
  note: { fontSize: 13, lineHeight: 20, color: colors.textMuted, maxWidth: 750 },
});
