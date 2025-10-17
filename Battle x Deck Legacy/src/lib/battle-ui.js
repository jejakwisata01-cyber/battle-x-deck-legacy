// src/lib/battle-ui.js
// Catatan: File ini saat ini menggunakan DOM HTML untuk menampilkan informasi pertarungan.
// Rendering visual karakter dan efek sebenarnya (sprite, animasi) biasanya ditangani oleh Kontra.js
// di canvas yang dipisahkan, dan file ini bisa berfungsi untuk *menginformasikan* state
// dari BattleEngine ke sistem rendering Kontra.js.
// Untuk saat ini, kita tetap dengan DOM UI sebagai contoh dasar.

import { BattleEngine } from './battle-engine.js'; // Perbaikan path impor
import { characterDB } from './data/character-data.js'; // Perbaikan path impor - untuk mendapatkan nama gambar

/**
 * Fungsi untuk membuat dan menampilkan UI pertarungan.
 * @param {string} roomId - ID ruangan permainan.
 * @param {Array<string>} picksA - Array karakter (string key) untuk tim A.
 * @param {Array<string>} picksB - Array karakter (string key) untuk tim B.
 * @param {Object} fortuneEffects - Efek Fortune Wheels & Card.
 * @param {Object} gainPowerAllocations - Alokasi Gain Power untuk setiap karakter.
 */
export function createBattleUI(roomId, picksA, picksB, fortuneEffects = {}, gainPowerAllocations = {}) {
  const root = document.getElementById('ui-root');
  if (!root) {
    console.error("❌ Elemen UI root (id='ui-root') tidak ditemukan.");
    return;
  }

  root.innerHTML = `
    <div class="battle-ui-container">
      <!-- Panel Tim A -->
      <div class="team-panel team-a">
        <h3>Tim A</h3>
        <div class="team-characters" id="teamACharacters">
          <!-- Karakter Tim A akan ditampilkan di sini -->
        </div>
      </div>

      <!-- Panel Log Pertarungan -->
      <div class="battle-log-panel">
        <h3>Log Pertempuran</h3>
        <div class="battle-log" id="battleLog">
          <!-- Log pertarungan akan ditampilkan di sini -->
        </div>
        <div class="battle-controls">
          <button id="pauseResumeButton">Pause</button>
          <button id="speedUpButton">Speed Up</button>
        </div>
      </div>

      <!-- Panel Tim B -->
      <div class="team-panel team-b">
        <h3>Tim B</h3>
        <div class="team-characters" id="teamBCharacters">
          <!-- Karakter Tim B akan ditampilkan di sini -->
        </div>
      </div>
    </div>
  `;

  // --- Inisialisasi Battle Engine ---
  const engine = new BattleEngine(picksA, picksB, Date.now(), fortuneEffects, gainPowerAllocations);

  // --- Tampilkan Karakter Tim A dan B ---
  const teamAContainer = document.getElementById('teamACharacters');
  const teamBContainer = document.getElementById('teamBCharacters');
  const logContainer = document.getElementById('battleLog');

  if (!teamAContainer || !teamBContainer || !logContainer) {
    console.error("❌ Elemen kontainer untuk karakter atau log tidak ditemukan di UI.");
    return;
  }

  // Fungsi untuk memperbarui tampilan karakter
  function updateCharacterDisplays() {
    teamAContainer.innerHTML = '';
    teamBContainer.innerHTML = '';

    engine.teamA.forEach(char => {
      const charDiv = document.createElement('div');
      charDiv.className = 'character-card';
      charDiv.innerHTML = `
        <div class="character-name">${characterDB[char.key].name}</div>
        <div class="character-stats">
          <div>HP: ${Math.max(0, Math.floor(char.currentHealth))}/${char.maxHealth}</div>
          <div>ATK: ${Math.floor(char.stats.ATTACK)}</div>
          <div>DEF: ${Math.floor(char.stats.DEFENSE)}</div>
        </div>
        <div class="health-bar">
          <div class="health-bar-fill" style="width: ${(char.currentHealth / char.maxHealth) * 100}%; background-color: ${char.currentHealth / char.maxHealth < 0.3 ? 'red' : 'green'};"></div>
        </div>
      `;
      teamAContainer.appendChild(charDiv);
    });

    engine.teamB.forEach(char => {
      const charDiv = document.createElement('div');
      charDiv.className = 'character-card';
      charDiv.innerHTML = `
        <div class="character-name">${characterDB[char.key].name}</div>
        <div class="character-stats">
          <div>HP: ${Math.max(0, Math.floor(char.currentHealth))}/${char.maxHealth}</div>
          <div>ATK: ${Math.floor(char.stats.ATTACK)}</div>
          <div>DEF: ${Math.floor(char.stats.DEFENSE)}</div>
        </div>
        <div class="health-bar">
          <div class="health-bar-fill" style="width: ${(char.currentHealth / char.maxHealth) * 100}%; background-color: ${char.currentHealth / char.maxHealth < 0.3 ? 'red' : 'green'};"></div>
        </div>
      `;
      teamBContainer.appendChild(charDiv);
    });
  }

  // --- Tampilkan Log ---
  function logToUI(message) {
    const logEntry = document.createElement('div');
    logEntry.className = 'log-entry';
    logEntry.textContent = message;
    logContainer.appendChild(logEntry);
    logContainer.scrollTop = logContainer.scrollHeight; // Auto-scroll ke bawah
  }

  // --- Inisialisasi Tampilan Awal ---
  updateCharacterDisplays();
  logToUI(`[Turn ${engine.turn}] Pertarungan dimulai!`);

  // --- Tombol Kontrol ---
  let battleRunning = true;
  let battleSpeed = 2000; // ms per turn (default 2 detik)

  const pauseResumeButton = document.getElementById('pauseResumeButton');
  const speedUpButton = document.getElementById('speedUpButton');

  if (!pauseResumeButton || !speedUpButton) {
    console.error("❌ Elemen tombol kontrol tidak ditemukan di UI.");
    return;
  }

  pauseResumeButton.addEventListener('click', () => {
    battleRunning = !battleRunning;
    pauseResumeButton.textContent = battleRunning ? 'Pause' : 'Resume';
    if (battleRunning) {
      runBattleLoop(); // Lanjutkan loop jika di-resume
    }
  });

  speedUpButton.addEventListener('click', () => {
    battleSpeed = battleSpeed === 2000 ? 500 : 2000; // Toggle antara 2s dan 0.5s
    speedUpButton.textContent = battleSpeed === 500 ? 'Normal Speed' : 'Speed Up';
  });

  // --- Loop Pertarungan ---
  function runBattleLoop() {
    if (!battleRunning || engine.isFinished()) {
      if (engine.isFinished()) {
        const winner = engine.getWinner();
        logToUI(`🏆 PERTARUNGAN SELESAI! Pemenang: ${winner}`);
        battleRunning = false; // Hentikan loop jika selesai
        pauseResumeButton.textContent = 'Selesai'; // Update tombol
        pauseResumeButton.disabled = true;
        speedUpButton.disabled = true;
      }
      return;
    }

    // Jalankan satu giliran
    engine.nextTurn();

    // Update UI
    updateCharacterDisplays();
    engine.battleLog.forEach(logToUI); // Tambahkan log dari engine ke UI
    engine.battleLog = []; // Kosongkan log engine setelah ditampilkan

    // Atur timeout untuk giliran berikutnya
    setTimeout(runBattleLoop, battleSpeed);
  }

  // Mulai loop pertarungan
  runBattleLoop();
}