import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { TestLocation } from '../types/quiz';
import { requestPermissionWithExplanation } from './permissions';

export function requestLocationPermission(): Promise<boolean> {
  return requestPermissionWithExplanation({
    title: 'Izinkan Akses Lokasi',
    message: 'MindoraIQ akan mencatat lokasi (GPS) tempat Anda mengerjakan tes. Izinkan akses lokasi?',
    deniedMessage: 'Aktifkan izin lokasi di pengaturan agar lokasi tes bisa dicatat.',
    getPermission: Location.getForegroundPermissionsAsync,
    requestPermission: Location.requestForegroundPermissionsAsync,
  });
}

async function getAddress(latitude: number, longitude: number): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (!place) return null;
    const parts = [place.district ?? place.subregion, place.city, place.region].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : null;
  } catch {
    return null;
  }
}

export async function captureTestLocation(): Promise<TestLocation> {
  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  const { latitude, longitude, accuracy } = position.coords;

  return {
    latitude,
    longitude,
    accuracy,
    address: await getAddress(latitude, longitude),
    capturedAt: new Date(position.timestamp).toLocaleString('id-ID'),
  };
}
