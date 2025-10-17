// src/main.js
import { init } from './lib/kontra.mjs';
import { loadCharacterAssets } from './lib/asset-loader.js'; // Impor dari src/lib
import { initSceneManager } from './lib/sceneManager.js'; // Impor dari src/lib
import { initFirebase } from './lib/network.js'; // Impor dari src/lib
import { initAuth } from './lib/auth.js'; // Impor dari src/lib (asumsi fungsi initAuth ada)
import { loadPlayerData } from './lib/player-data.js'; // Impor dari src/lib (asumsi fungsi loadPlayerData ada)

console.log('🔥 BATTLE X DECK : LEGACY loaded');

// === Inisialisasi Kanvas ===
// Inisialisasi canvas dan konteks Kontra.js
const { canvas, context } = init('gameCanvas');
// Simpan konteks ke variabel global agar dapat diakses oleh sprite dan game loop Kontra.js
window._kontra_context = context;

// === Firebase Setup ===
// Fungsi untuk menginisialisasi koneksi ke Firebase
async function connectFirebase() {
  try {
    console.log("🔌 Menginisialisasi Firebase...");
    await initFirebase();
    console.log("✅ Firebase connected successfully.");
    // Fungsi testConnection mungkin diperlukan, tambahkan jika didefinisikan di network.js
    // await testConnection();
  } catch (err) {
    console.error("❌ Firebase init failed:", err);
    // Tampilkan error ke UI
    const statusLog = document.getElementById('statusLog');
    if (statusLog) {
        statusLog.textContent = `Error: Firebase init failed - ${err.message}`;
    }
    throw err; // Re-throw untuk ditangani di tempat lain jika perlu
  }
}

// === Inisialisasi Otentikasi ===
// Fungsi untuk menginisialisasi sistem otentikasi (login, register)
async function initializeAuth() {
  try {
    console.log("🔐 Menginisialisasi otentikasi...");
    // Asumsikan initAuth mengatur state global untuk playerDid, dll.
    await initAuth();
    console.log("✅ Otentikasi siap.");
  } catch (err) {
    console.error("❌ Gagal menginisialisasi otentikasi:", err);
    // Tampilkan error ke UI
    const statusLog = document.getElementById('statusLog');
    if (statusLog) {
        statusLog.textContent = `Error: Gagal menginisialisasi otentikasi - ${err.message}`;
    }
    throw err;
  }
}

// === Inisialisasi Data Pemain ===
// Fungsi untuk memuat data pemain (rank, deck, dll.) setelah login
async function initializePlayerData() {
  try {
    console.log("💾 Memuat data pemain...");
    // Asumsikan loadPlayerData memuat data ke state global atau menyimpannya secara lokal
    await loadPlayerData();
    console.log("✅ Data pemain dimuat.");
  } catch (err) {
    console.error("⚠️ Gagal memuat data pemain (mungkin baru):", err);
    // Ini mungkin bukan error fatal jika pemain baru, bisa lanjutkan
    console.log("ℹ️ Melanjutkan tanpa data pemain sebelumnya.");
  }
}

// === Main Game Start ===
// Fungsi utama untuk memulai aplikasi game
async function startGame() {
  console.log("🚀 Memulai game...");
  try {
    // 1. Hubungkan ke Firebase
    await connectFirebase();

    // 2. Muat aset karakter
    console.log("📦 Memuat aset karakter...");
    await loadCharacterAssets();
    console.log("✅ Aset karakter dimuat.");

    // 3. Inisialisasi otentikasi (menampilkan UI Login)
    await initializeAuth();

    // 4. Inisialisasi Scene Manager (ini akan menampilkan UI Login jika belum login)
    console.log("LayoutPanel...");
    initSceneManager();

    // 5. (Opsional) Muat data pemain setelah login (jika diperlukan segera)
    // await initializePlayerData(); // Ini bisa dipanggil setelah login sukses di sceneManager

    console.log("✅ Game started successfully!");
  } catch (err) {
    console.error("💥 Gagal memulai game:", err);
    // Tampilkan error kritis ke UI
    const statusLog = document.getElementById('statusLog');
    if (statusLog) {
        statusLog.textContent = `Error Kritis: Gagal memulai game - ${err.message}`;
    }
  }
}

// Jalankan fungsi startGame ketika halaman dimuat
// Menggunakan DOMContentLoaded agar memastikan DOM siap
document.addEventListener('DOMContentLoaded', startGame);

// Atau, jika Anda ingin memanggilnya secara manual setelah semua dependensi siap:
// startGame();