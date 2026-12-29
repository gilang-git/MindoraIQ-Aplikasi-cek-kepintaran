export type NotificationPayload = Record<string, unknown> | null | undefined;

// Route yang boleh dibuka dari payload notifikasi. Route di luar daftar
// akan diarahkan kembali ke beranda demi keamanan.
const ALLOWED_ROUTES = new Set([
  '/',
  '/category',
  '/quiz',
  '/result',
  '/history',
  '/settings',
  '/local',
  '/notifikasi/instan',
  '/notifikasi/alarm-harian',
  '/notifikasi/misi',
  '/notifikasi/daftar',
  '/push',
]);

function isAllowedPath(path: string): boolean {
  return ALLOWED_ROUTES.has(path) || /^\/history\/[^/]+$/.test(path);
}

// Mengubah payload notifikasi menjadi href Expo Router.
// Jika tujuan tidak ditentukan atau tidak valid, fallback ke beranda ('/').
export function resolveMissionRoute(payload: NotificationPayload): string {
  const rawScreen = typeof payload?.screen === 'string' ? payload.screen.trim() : '';
  const [rawPath, rawQuery = ''] = rawScreen.split('?');
  const path = isAllowedPath(rawPath) ? rawPath : '/';

  if (path === '/') return '/';

  const queryParts: string[] = [];
  if (rawQuery) {
    queryParts.push(rawQuery);
  }

  // Teruskan data payload primitif sebagai query param ke layar tujuan.
  Object.entries(payload ?? {}).forEach(([key, value]) => {
    if (key === 'screen' || value === null || value === undefined) return;
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  });

  return queryParts.length > 0 ? `${path}?${queryParts.join('&')}` : path;
}
