import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  useWindowDimensions,
  ScrollView,
  Pressable,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { Brand, PuzzleArt } from '../../components/Brand';
import { colors, globalStyles } from '../../styles';
import { showMessage } from '../../utils/dialog';
import PrimaryButton from '../../components/PrimaryButton';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();
    const cleanFullName = fullName.trim();

    if (!cleanEmail || !cleanPassword) {
      showMessage('Data Belum Lengkap', 'Mohon isi email dan kata sandi terlebih dahulu.');
      return;
    }

    if (isRegistering && !cleanFullName) {
      showMessage('Nama Belum Diisi', 'Setiap peserta wajib memiliki nama untuk didaftarkan.');
      return;
    }

    setLoading(true);
    try {
      if (isRegistering) {
        const { error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: cleanPassword,
          options: {
            data: {
              full_name: cleanFullName,
            },
          },
        });

        if (error) {
          showMessage('Pendaftaran Gagal', error.message);
        } else {
          showMessage('Pendaftaran Berhasil!', 'Akun Anda telah terdaftar. Silakan masuk untuk melanjutkan.');
          setIsRegistering(false);
          setPassword('');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPassword,
        });

        if (error) {
          showMessage('Masuk Gagal', error.message);
        } else {
          router.replace('/');
        }
      }
    } catch (err: any) {
      showMessage('Terjadi Kesalahan', 'Tidak dapat terhubung ke server. Silakan coba lagi.');
      console.error('Auth Exception:', err);
    } finally {
      setLoading(false);
    }
  };

  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 850 && fontScale <= 1.35;
  const [visible, setVisible] = useState(false);

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView contentContainerStyle={[styles.page, wide && styles.widePage]}
        keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={[styles.panel, wide && styles.widePanel]}>
          <View style={[styles.cover, wide && styles.wideCover]}>
            <Brand inverse />
            {wide ? (
              <>
                <View style={styles.art}><PuzzleArt size={280} /></View>
                <Text style={styles.slogan}>Latih pikiran,{'\n'}<Text style={styles.mint}>temukan pola.</Text></Text>
                <Text style={styles.copy}>Asah logika, angka, bahasa, dan penalaran visual dalam satu tempat.</Text>
              </>
            ) : (
              <View style={styles.compactIntro}>
                <Text style={styles.mobileSlogan}>Latih pikiran,{'\n'}<Text style={styles.mint}>temukan pola.</Text></Text>
                {width >= 340 && fontScale < 1.4 && <PuzzleArt size={98} />}
              </View>
            )}
          </View>
          <View style={[styles.form, wide && styles.wideForm]}>
            <View>
              <Text style={styles.heading}>{isRegistering ? 'Buat akun' : 'Selamat datang!'}</Text>
              <Text style={[globalStyles.body, styles.subtitle]}>
                {isRegistering ? 'Daftar untuk menyimpan hasil latihanmu.' : 'Masuk untuk melanjutkan latihanmu.'}
              </Text>
            </View>
            {isRegistering && (
              <View>
                <Text style={styles.label}>Nama lengkap</Text>
                <View style={styles.field}>
                  <Ionicons name="person-outline" size={19} color={colors.textMuted} />
                  <TextInput accessibilityLabel="Nama lengkap" style={styles.input} placeholder="Nama lengkap"
                    placeholderTextColor={colors.textMuted} value={fullName}
                    onChangeText={setFullName} autoCapitalize="words" />
                </View>
              </View>
            )}
            <View>
              <Text style={styles.label}>Email</Text>
              <View style={styles.field}>
                <Ionicons name="mail-outline" size={19} color={colors.textMuted} />
                <TextInput accessibilityLabel="Email" style={styles.input} placeholder="nama@email.com"
                  placeholderTextColor={colors.textMuted} value={email} onChangeText={setEmail}
                  keyboardType="email-address" autoComplete="email" autoCapitalize="none" autoCorrect={false} />
              </View>
            </View>
            <View>
              <Text style={styles.label}>Kata sandi</Text>
              <View style={styles.field}>
                <Ionicons name="lock-closed-outline" size={19} color={colors.textMuted} />
                <TextInput accessibilityLabel="Kata sandi" style={styles.input}
                  placeholder={isRegistering ? 'Minimal 6 karakter' : 'Masukkan kata sandi'}
                  placeholderTextColor={colors.textMuted} value={password} onChangeText={setPassword}
                  secureTextEntry={!visible} autoComplete={isRegistering ? 'new-password' : 'current-password'}
                  autoCapitalize="none" returnKeyType="go" onSubmitEditing={loading ? undefined : handleAuth} />
                <Pressable accessibilityRole="button" style={styles.eye}
                  accessibilityLabel={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  onPress={() => setVisible(v => !v)}>
                  <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textSecondary} />
                </Pressable>
              </View>
            </View>
            <PrimaryButton title={loading ? 'Memproses…' : isRegistering ? 'Daftar' : 'Masuk'}
              icon={loading ? undefined : 'arrow-forward'} onPress={handleAuth} disabled={loading} size="lg" />
            <Pressable accessibilityRole="button" style={styles.switchButton}
              onPress={() => { setVisible(false); setIsRegistering(!isRegistering); }} disabled={loading}>
              <Text style={styles.switchText}>
                {isRegistering ? 'Sudah punya akun? ' : 'Belum punya akun? '}
                <Text style={styles.link}>{isRegistering ? 'Masuk' : 'Daftar sekarang'}</Text>
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 14 },
  widePage: { padding: 36 },
  panel: { width: '100%', maxWidth: 500, backgroundColor: colors.surface,
    borderRadius: 26, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  widePanel: { flexDirection: 'row', maxWidth: 1024 },
  cover: { backgroundColor: '#4234BA', padding: 20, gap: 8 },
  wideCover: { width: '47%', padding: 40, gap: 16 },
  art: { alignSelf: 'center' },
  compactIntro: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  slogan: { color: 'white', fontWeight: '800', fontSize: 39, letterSpacing: -1.4 },
  mobileSlogan: { color: 'white', fontWeight: '800', fontSize: 23, letterSpacing: -0.7, flexShrink: 1 },
  mint: { color: '#9FF8DB' },
  copy: { color: '#EEECFF', fontSize: 16, lineHeight: 24 },
  form: { padding: 22, gap: 20, justifyContent: 'center' },
  wideForm: { flex: 1, paddingHorizontal: '5%', paddingVertical: 40, gap: 24 },
  heading: { color: colors.textPrimary, fontWeight: '800', fontSize: 27, letterSpacing: -0.9 },
  subtitle: { marginTop: 6 },
  label: { color: colors.textPrimary, fontSize: 14, fontWeight: '600', marginBottom: 8 },
  field: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14, borderRadius: 12,
    borderColor: colors.borderStrong, borderWidth: 1, gap: 8 },
  input: { flex: 1, minWidth: 0, minHeight: 50, paddingVertical: 12, fontSize: 15, color: colors.textPrimary },
  eye: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  switchButton: { minHeight: 44, justifyContent: 'center' },
  switchText: { textAlign: 'center', color: colors.textSecondary, lineHeight: 22 },
  link: { color: colors.primary, fontWeight: '700' },
});
