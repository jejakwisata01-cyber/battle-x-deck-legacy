// src/lib/firebase-auth-service.js
// Layanan untuk berinteraksi dengan Firebase Authentication

// Impor dari Firebase SDK
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';

/**
 * Mendapatkan instance Auth Firebase.
 * Diasumsikan Firebase App sudah diinisialisasi di tempat lain (misalnya network.js).
 * @returns {import('firebase/auth').Auth} Instance Auth Firebase.
 */
export function getFirebaseAuth() {
  // getAuth() secara otomatis menggunakan instance app default yang sudah diinisialisasi.
  const auth = getAuth();
  return auth;
}

/**
 * Mendaftarkan pengguna baru dengan email dan password.
 * @param {string} email Email pengguna.
 * @param {string} password Password pengguna.
 * @returns {Promise<import('firebase/auth').UserCredential>} Promise yang resolve ke UserCredential.
 */
export async function registerUser(email, password) {
  const auth = getFirebaseAuth();
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    console.log("✅ Pengguna berhasil didaftarkan:", userCredential.user.email);
    return userCredential;
  } catch (error) {
    console.error("❌ Gagal mendaftarkan pengguna:", error.code, error.message);
    throw error; // Lempar kembali error untuk ditangani oleh pemanggil
  }
}

/**
 * Memasukkan pengguna dengan email dan password.
 * @param {string} email Email pengguna.
 * @param {string} password Password pengguna.
 * @returns {Promise<import('firebase/auth').UserCredential>} Promise yang resolve ke UserCredential.
 */
export async function loginUser(email, password) {
  const auth = getFirebaseAuth();
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    console.log("✅ Pengguna berhasil masuk:", userCredential.user.email);
    return userCredential;
  } catch (error) {
    console.error("❌ Gagal masuk pengguna:", error.code, error.message);
    throw error; // Lempar kembali error untuk ditangani oleh pemanggil
  }
}

/**
 * Mengeluarkan pengguna saat ini.
 * @returns {Promise<void>} Promise yang resolve ketika pengguna berhasil keluar.
 */
export async function logoutUser() {
  const auth = getFirebaseAuth();
  try {
    await signOut(auth);
    console.log("✅ Pengguna berhasil keluar.");
  } catch (error) {
    console.error("❌ Gagal mengeluarkan pengguna:", error);
    throw error; // Lempar kembali error untuk ditangani oleh pemanggil
  }
}

// Tambahkan fungsi lain yang dibutuhkan seperti resetPassword, dll.