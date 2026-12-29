import React from 'react';
import { Stack } from 'expo-router';
import { QuizProvider } from '../../context/QuizContext';
import { colors } from '../../styles';

export default function AppLayout() {
  return (
    <QuizProvider>
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.surface,
          },
          headerTitleAlign: 'center',
          headerTintColor: colors.primary,
          headerTitleStyle: {
            fontWeight: '700',
            fontSize: 17,
            color: colors.textPrimary,
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: 'MindoraIQ',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="category"
          options={{
            title: 'Pilihan Kategori',
            headerBackTitle: 'Beranda',
          }}
        />
        <Stack.Screen
          name="quiz"
          options={{
            title: 'Pengerjaan Kuis',
            headerBackTitle: 'Keluar',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="result"
          options={{
            title: 'Hasil Evaluasi',
            headerBackVisible: false,
          }}
        />
        <Stack.Screen
          name="history"
          options={{
            title: 'Riwayat Kuis',
            headerBackTitle: 'Beranda',
          }}
        />
        <Stack.Screen
          name="history/[id]"
          options={{
            title: 'Rincian Hasil',
            headerBackTitle: 'Riwayat',
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            title: 'Pengaturan',
            headerBackTitle: 'Beranda',
          }}
        />
        <Stack.Screen
          name="local"
          options={{
            title: 'Notifikasi Lokal',
            headerBackTitle: 'Kembali',
          }}
        />
        <Stack.Screen
          name="notifikasi/instan"
          options={{ title: 'Instan & Tertunda', headerBackTitle: 'Notifikasi' }}
        />
        <Stack.Screen
          name="notifikasi/alarm-harian"
          options={{ title: 'Alarm Harian', headerBackTitle: 'Notifikasi' }}
        />
        <Stack.Screen
          name="notifikasi/misi"
          options={{ title: 'Misi Belajar', headerBackTitle: 'Notifikasi' }}
        />
        <Stack.Screen
          name="notifikasi/daftar"
          options={{ title: 'Notifikasi Terjadwal', headerBackTitle: 'Notifikasi' }}
        />
        <Stack.Screen
          name="push"
          options={{
            title: 'Token Push',
            headerBackTitle: 'Kembali',
          }}
        />
      </Stack>
    </QuizProvider>
  );
}
