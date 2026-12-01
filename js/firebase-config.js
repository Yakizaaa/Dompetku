/**
 * DompetKu — Konfigurasi Firebase (SDK v10 Modular via CDN ESM)
 *
 * CARA MENGISI:
 * 1. Buka Firebase Console (https://console.firebase.google.com/)
 * 2. Pilih project Anda -> Project Settings (ikon roda gigi) -> General
 * 3. Scroll ke "Your apps" -> pilih Web App (ikon </>) -> salin objek `firebaseConfig`
 * 4. Tempelkan nilai-nilai tersebut ke objek `firebaseConfig` di bawah ini.
 *
 * CATATAN KEAMANAN:
 * File ini aman dipublikasikan di repository GitHub publik. Keamanan data
 * pengguna dijaga oleh Cloud Firestore Security Rules (`firestore.rules`),
 * bukan dari kerahasiaan `apiKey`.
 */

import { getApp, getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  browserLocalPersistence,
  getAuth,
  setPersistence
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

export const firebaseConfig = {
  apiKey: "AIzaSyBBPKop3sMGiamCMfO8hrpXwyZ6Ymwnyts",
  authDomain: "dompetku-20b0b.firebaseapp.com",
  projectId: "dompetku-20b0b",
  storageBucket: "dompetku-20b0b.firebasestorage.app",
  messagingSenderId: "804774718256",
  appId: "1:804774718256:web:3f80e45eb2d61809f6b6f5",
};

/**
 * Periksa apakah konfigurasi Firebase sudah diisi (bukan placeholder).
 * @returns {boolean}
 */
export function isFirebaseConfigured() {
  const { apiKey, authDomain, projectId, appId } = firebaseConfig;
  if (!apiKey || !authDomain || !projectId || !appId) return false;
  return (
    !apiKey.includes('GANTI_DENGAN') &&
    !projectId.includes('GANTI_DENGAN') &&
    !appId.includes('GANTI_DENGAN')
  );
}

let cachedServices = null;

/**
 * Inisialisasi Firebase App, Auth (browserLocalPersistence), dan Firestore
 * dengan offline persistence multi-tab (`persistentLocalCache`).
 * Mengembalikan `{ configured: false }` jika config belum diisi.
 */
export async function getFirebaseServices() {
  if (!isFirebaseConfigured()) {
    return { configured: false, app: null, auth: null, db: null };
  }

  if (cachedServices) return cachedServices;

  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  const auth = getAuth(app);

  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    // Fallback jika browser membatasi storage persistence
  }

  let db;
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });
  } catch {
    db = getFirestore(app);
  }

  cachedServices = { configured: true, app, auth, db };
  return cachedServices;
}
