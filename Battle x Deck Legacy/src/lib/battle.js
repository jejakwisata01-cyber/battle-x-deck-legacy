// src/lib/battle.js
import { BattleEngine } from './battle-engine.js'; // Impor mesin pertempuran utama
import { createBattleUI } from './battle-ui.js'; // Impor fungsi untuk membuat UI pertempuran
import { loadCharacterAssets } from './asset-loader.js'; // Impor pemuat aset
import { listenRoom, updateRoomData } from './network.js'; // Impor fungsi jaringan (jika diperlukan untuk sinkronisasi/validasi)
import { audioManager, playSFX, playMusic } from './audio.js'; // Impor manajer audio (opsional)

// --- State Global Battle ---
let currentBattleState = {
  engine: null, // Instance dari BattleEngine
  ui: null,     // Referensi ke UI (jika diperlukan untuk update manual)
  isRunning: false,
  isPaused: false,
  battleSpeed: 2000, // ms per turn (bisa diatur oleh UI)
  unsubscribe: null, // Fungsi untuk berhenti mendengarkan Firebase (jika digunakan)
  onBattleEnd: null, // Callback saat pertarungan selesai
};

let battleInterval = null;

// --- Fungsi Utama ---

/**
 * Memulai pertarungan PvP.
 * @param {string} roomId - ID room Firebase.
 * @param {Array<string>} picksTeamA - Array key karakter untuk Tim A.
 * @param {Array<string>} picksTeamB - Array key karakter untuk Tim B.
 * @param {Object} fortuneEffects - Efek Fortune Wheels & Card.
 * @param {Object} gainPowerAllocations - Alokasi Gain Power untuk setiap karakter.
 * @param {Function} onBattleEnd - Callback saat pertarungan selesai: (winner) => void
 */
export async function startBattle(roomId, picksTeamA, picksTeamB, fortuneEffects, gainPowerAllocations, onBattleEnd) {
  console.log(`⚔️ Memulai pertarungan di room: ${roomId}`);

  // Reset state sebelumnya
  resetBattleState();

  // Muat aset karakter terlebih dahulu
  console.log("📦 Memuat aset karakter...");
  const characterImages = await loadCharacterAssets(); // Pastikan ini selesai sebelum melanjutkan
  console.log("✅ Aset karakter siap.");

  // Inisialisasi BattleEngine
  const seed = Date.now(); // Atau ambil dari Firebase untuk sinkronisasi
  currentBattleState.engine = new BattleEngine(picksTeamA, picksTeamB, seed, fortuneEffects, gainPowerAllocations);
  console.log(`🎲 BattleEngine diinisialisasi dengan seed: ${seed}`);

  // Inisialisasi Battle UI
  // Fungsi createBattleUI harus menerima engine dan/atau data untuk render
  // Untuk saat ini, kita kirim picks dan effects. Engine bisa diakses nanti oleh UI jika perlu.
  createBattleUI(roomId, picksTeamA, picksTeamB, fortuneEffects, gainPowerAllocations);
  console.log("🎨 Battle UI dibuat.");

  // Set callback
  currentBattleState.onBattleEnd = onBattleEnd;

  // Mulai loop pertarungan
  currentBattleState.isRunning = true;
  startBattleLoop();

  // (Opsional) Mulai mendengarkan perubahan dari Firebase untuk validasi
  // currentBattleState.unsubscribe = listenRoom(roomId, (roomData) => {
  //   if (roomData && roomData.battleState) {
  //     // Validasi state pertarungan lokal dengan Firebase
  //     // Jika berbeda, hentikan pertarungan dan tampilkan error
  //     // Ini adalah bagian dari "Validate Battle" di cetak biru.
  //   }
  // });

  console.log("✅ Pertarungan dimulai.");
}

/**
 * Menghentikan pertarungan saat ini.
 */
export function stopBattle() {
  console.log("🛑 Menghentikan pertarungan...");
  clearInterval(battleInterval);
  currentBattleState.isRunning = false;
  currentBattleState.isPaused = false;

  if (currentBattleState.unsubscribe) {
    currentBattleState.unsubscribe();
    currentBattleState.unsubscribe = null;
  }

  // Reset state
  resetBattleState();
  console.log("🧹 Battle state direset.");
}

/**
 * Menjeda atau melanjutkan pertarungan.
 */
export function togglePause() {
  currentBattleState.isPaused = !currentBattleState.isPaused;
  console.log(currentBattleState.isPaused ? "⏸️ Pertarungan dijeda." : "▶️ Pertarungan dilanjutkan.");
  // Update UI untuk menampilkan status pause (jika UI mendukung)
  const pauseBtn = document.getElementById('battlePauseBtn');
  if (pauseBtn) {
    pauseBtn.textContent = currentBattleState.isPaused ? "Resume" : "Pause";
  }

  // Restart loop jika tidak dijeda dan sebelumnya berjalan
  if (!currentBattleState.isPaused && currentBattleState.isRunning) {
    startBattleLoop();
  }
}

/**
 * Mengatur kecepatan pertarungan.
 * @param {number} speed - Kecepatan dalam ms per turn.
 */
export function setBattleSpeed(speed) {
  currentBattleState.battleSpeed = Math.max(100, speed); // Batasi kecepatan minimum
  console.log(`⏩ Kecepatan pertarungan diubah menjadi ${currentBattleState.battleSpeed}ms/turn`);
  // Jika loop sedang berjalan, restart dengan kecepatan baru
  if (battleInterval) {
    clearInterval(battleInterval);
    startBattleLoop();
  }
}

// --- Fungsi Internal ---

/**
 * Mereset state global battle.
 */
function resetBattleState() {
  clearInterval(battleInterval);
  currentBattleState = {
    engine: null,
    ui: null,
    isRunning: false,
    isPaused: false,
    battleSpeed: 2000,
    unsubscribe: null,
    onBattleEnd: null,
  };
  battleInterval = null;
}

/**
 * Memulai loop utama pertarungan menggunakan setInterval.
 * Fungsi ini memanggil engine.nextTurn() dan update UI.
 */
function startBattleLoop() {
  if (battleInterval) {
    clearInterval(battleInterval); // Hentikan loop sebelumnya jika ada
  }

  battleInterval = setInterval(() => {
    if (!currentBattleState.isRunning || currentBattleState.isPaused) {
      return; // Jangan lanjutkan jika tidak berjalan atau dijeda
    }

    if (currentBattleState.engine.isFinished()) {
      // Jika pertarungan selesai, hentikan loop
      clearInterval(battleInterval);
      const winner = currentBattleState.engine.getWinner();
      console.log(`🏆 PERTARUNGAN SELESAI! Pemenang: ${winner}`);
      // Panggil callback jika tersedia
      if (currentBattleState.onBattleEnd) {
        currentBattleState.onBattleEnd(winner);
      }
      // (Opsional) Kirim hasil ke Firebase
      // updateRoomData(roomId, { result: { winner, log: engine.battleLog } });
      return;
    }

    // Panggil nextTurn pada engine
    currentBattleState.engine.nextTurn();

    // (Opsional) Update UI secara manual di sini jika tidak menggunakan event listener
    // atau jika UI dibuat untuk "mengikuti" state engine secara langsung.
    // Misalnya, UI bisa mendengarkan perubahan pada `engine.battleLog` atau `engine.turn`
    // dan merender ulang bagian-bagian tertentu.
    // Untuk saat ini, kita asumsikan UI mengupdate sendiri atau diberi tahu oleh engine.

    // (Opsional) Mainkan SFX berdasarkan log terakhir
    // const lastLog = engine.battleLog[engine.battleLog.length - 1];
    // if (lastLog.includes('menyerang')) playSFX('attack');
    // if (lastLog.includes('skill')) playSFX('skill');

  }, currentBattleState.battleSpeed);
}

// Fungsi untuk membersihkan jika diperlukan (misalnya saat meninggalkan scene)
export function cleanupBattle() {
    stopBattle();
    console.log("🧹 Battle state dibersihkan.");
}