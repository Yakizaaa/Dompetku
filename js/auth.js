/**
 * DompetKu — Firebase Authentication Module (Google & Email/Password)
 * Menggunakan Firebase JS SDK v10+ modular via CDN ESM.
 */

import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirebaseServices } from './firebase-config.js';

const AUTH_ERROR_MESSAGES = {
  'auth/invalid-email': 'Format alamat email tidak valid.',
  'auth/user-disabled': 'Akun ini telah dinonaktifkan. Hubungi dukungan.',
  'auth/user-not-found': 'Akun dengan email ini belum terdaftar.',
  'auth/wrong-password': 'Kata sandi salah. Silakan coba lagi.',
  'auth/invalid-credential': 'Email atau kata sandi tidak cocok.',
  'auth/email-already-in-use': 'Email ini sudah terdaftar. Silakan masuk saja.',
  'auth/weak-password': 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.',
  'auth/too-many-requests': 'Terlalu banyak percobaan gagal. Tunggu beberapa saat lalu coba lagi.',
  'auth/network-request-failed': 'Koneksi internet bermasalah. Periksa jaringan kamu.',
  'auth/popup-closed-by-user': 'Jendela login Google ditutup sebelum selesai.',
  'auth/cancelled-popup-request': 'Permintaan login dibatalkan.',
  'auth/popup-blocked': 'Popup diblokir browser. Mengalihkan lewat halaman Google…',
  'auth/unauthorized-domain': 'Domain ini belum didaftarkan di Firebase Authentication > Settings > Authorized domains.',
  'auth/operation-not-allowed': 'Metode login ini belum diaktifkan di Firebase Console.'
};

/**
 * Terjemahkan kode error Firebase Auth ke pesan ramah bahasa Indonesia.
 * @param {unknown} err
 * @returns {string}
 */
export function mapAuthError(err) {
  const code = err?.code || '';
  if (AUTH_ERROR_MESSAGES[code]) return AUTH_ERROR_MESSAGES[code];
  return err?.message || 'Terjadi kendala saat proses autentikasi. Silakan coba lagi.';
}

/**
 * Daftarkan listener status autentikasi (`onAuthStateChanged`).
 * @param {(info: { configured: boolean, user: import('firebase/auth').User | null }) => void} callback
 * @returns {Promise<() => void>} unsubscribe
 */
export async function subscribeAuthState(callback) {
  const { configured, auth } = await getFirebaseServices();
  if (!configured || !auth) {
    callback({ configured: false, user: null });
    return () => {};
  }

  // Tangkap hasil redirect login Google (jika fallback redirect digunakan di mobile)
  try {
    await getRedirectResult(auth);
  } catch {
    // Abaikan jika tidak ada redirect tertunda
  }

  return onAuthStateChanged(auth, (user) => {
    callback({ configured: true, user: user || null });
  });
}

/**
 * Login menggunakan Google Sign-In.
 */
export async function loginWithGoogle() {
  const { configured, auth } = await getFirebaseServices();
  if (!configured || !auth) {
    throw new Error('Firebase belum dikonfigurasi di js/firebase-config.js.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (err) {
    if (err?.code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw new Error(mapAuthError(err));
  }
}

/**
 * Daftar akun baru menggunakan Email & Password.
 */
export async function registerWithEmail({ name, email, password }) {
  const { configured, auth } = await getFirebaseServices();
  if (!configured || !auth) {
    throw new Error('Firebase belum dikonfigurasi di js/firebase-config.js.');
  }

  const cleanName = String(name || '').trim().slice(0, 60);
  const cleanEmail = String(email || '').trim();
  if (!cleanName) throw new Error('Nama lengkap wajib diisi.');
  if (!cleanEmail) throw new Error('Email wajib diisi.');
  if (!password || password.length < 6) {
    throw new Error('Kata sandi minimal 6 karakter.');
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    await updateProfile(cred.user, { displayName: cleanName });
    return cred.user;
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

/**
 * Masuk menggunakan Email & Password.
 */
export async function loginWithEmail({ email, password }) {
  const { configured, auth } = await getFirebaseServices();
  if (!configured || !auth) {
    throw new Error('Firebase belum dikonfigurasi di js/firebase-config.js.');
  }

  const cleanEmail = String(email || '').trim();
  if (!cleanEmail || !password) {
    throw new Error('Email dan kata sandi wajib diisi.');
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    return cred.user;
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

/**
 * Kirim email reset kata sandi.
 */
export async function sendPasswordReset(email) {
  const { configured, auth } = await getFirebaseServices();
  if (!configured || !auth) {
    throw new Error('Firebase belum dikonfigurasi di js/firebase-config.js.');
  }

  const cleanEmail = String(email || '').trim();
  if (!cleanEmail) throw new Error('Masukkan alamat email terlebih dahulu.');

  try {
    await sendPasswordResetEmail(auth, cleanEmail);
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

/**
 * Perbarui nama tampilan pengguna di Firebase Auth.
 */
export async function updateAuthDisplayName(name) {
  const { configured, auth } = await getFirebaseServices();
  if (!configured || !auth?.currentUser) return;
  const clean = String(name || '').trim().slice(0, 60);
  if (!clean) throw new Error('Nama tidak boleh kosong.');
  await updateProfile(auth.currentUser, { displayName: clean });
}

/**
 * Keluar dari akun aktif.
 */
export async function logoutUser() {
  const { configured, auth } = await getFirebaseServices();
  if (!configured || !auth) return;
  await signOut(auth);
}
