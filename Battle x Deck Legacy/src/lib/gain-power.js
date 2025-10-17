// src/lib/gain-power.js
import { characterDB } from '../data/character-data.js'; // Perbaikan path impor
import { listenRoom, updateRoomData } from './network.js'; // Perbaikan path impor
import { setState } from './sceneManager.js'; // Perbaikan path impor

// --- Konstanta Gain Power ---
const MAX_GAIN_POWER_POINTS = 8;
const MIN_GAIN_POWER_POINTS = 0;
const DEFAULT_GAIN_POWER_POINTS = 6;
const STAT_INCREMENT_PER_POINT = {
  STR: { ATTACK: 4, PENETRATION: 1 },
  VIT: { HEALTH: 0.03, PROTECTION: 0.002 }, // Per 1 VIT
  ABI: { HEALTH: 0.01, DEFENSE: 0.01, PROTECTION: 0.01 }, // Per 1 ABI
  DEX: { 'Basic Attack Bonus (%)': 5, PENETRATION: 0.01 }, // Per 1 DEX
  SPELL_MASTERY: 0.10 // Per 1 SPELL_MASTERY -> +10% efek skill
};

// --- State Global Gain Power ---
let currentGainPowerState = {
  roomId: null,
  playerRole: null, // 'A' atau 'B'
  picksTeamLocal: [], // Array key karakter yang dipilih oleh tim lokal
  gainPowerAllocations: {}, // { karakterKey: { STR: 0, VIT: 0, ABI: 0, DEX: 0, SPELL_MASTERY: 0 } }
  fortuneEffects: {}, // Efek dari Fortune Wheels & Card
  timer: 20, // 20 detik untuk alokasi
  totalPoints: DEFAULT_GAIN_POWER_POINTS,
  remainingPoints: DEFAULT_GAIN_POWER_POINTS,
  unsubscribe: null,
  onAllocationComplete: null,
};

let countdownInterval = null;

// --- Fungsi Utilitas ---
function createSeededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Fungsi Utama ---
/**
 * Memulai fase Gain Power.
 * @param {string} roomId - ID room Firebase.
 * @param {string} playerRole - Role pemain lokal ('A' atau 'B').
 * @param {Array<string>} picksTeamLocal - Array key karakter yang dipilih oleh tim lokal.
 * @param {Object} fortuneEffects - Efek dari Fortune Wheels & Card.
 * @param {Function} onAllocationComplete - Callback saat alokasi selesai: (gainPowerAllocations) => void
 */
export function startGainPower(roomId, playerRole, picksTeamLocal, fortuneEffects, onAllocationComplete) {
  console.log(`🎯 Memulai fase Gain Power untuk Tim ${playerRole} di room: ${roomId}`);
  
  // Reset state sebelumnya
  clearInterval(countdownInterval);
  if (currentGainPowerState.unsubscribe) {
    currentGainPowerState.unsubscribe();
    currentGainPowerState.unsubscribe = null;
  }

  // Inisialisasi state baru
  currentGainPowerState.roomId = roomId;
  currentGainPowerState.playerRole = playerRole;
  currentGainPowerState.picksTeamLocal = [...picksTeamLocal];
  currentGainPowerState.fortuneEffects = { ...fortuneEffects };
  currentGainPowerState.onAllocationComplete = onAllocationComplete;
  
  // Hitung poin Gain Power awal berdasarkan Fortune Wheels/Card
  let initialPoints = DEFAULT_GAIN_POWER_POINTS;
  if (fortuneEffects.power && fortuneEffects.power.gain !== undefined) {
    initialPoints += fortuneEffects.power.gain;
  }
  // Batasi antara MIN dan MAX
  initialPoints = Math.max(MIN_GAIN_POWER_POINTS, Math.min(MAX_GAIN_POWER_POINTS, initialPoints));
  currentGainPowerState.totalPoints = initialPoints;
  currentGainPowerState.remainingPoints = initialPoints;

  // Inisialisasi alokasi untuk setiap karakter
  currentGainPowerState.gainPowerAllocations = {};
  currentGainPowerState.picksTeamLocal.forEach(key => {
    currentGainPowerState.gainPowerAllocations[key] = { STR: 0, VIT: 0, ABI: 0, DEX: 0, SPELL_MASTERY: 0 };
  });

  // Tampilkan UI Gain Power
  updateGainPowerUI();

  // Mulai timer
  startTimer();

  // Dengarkan perubahan dari Firebase (jika diperlukan untuk sinkronisasi)
  // Untuk sekarang, kita asumsikan alokasi dilakukan secara lokal dan dikirim ke Firebase saat selesai.
  // Jika kamu ingin sinkronisasi real-time alokasi, kamu bisa menambahkan listener di sini.
  // currentGainPowerState.unsubscribe = listenRoom(roomId, (data) => {
  //   if (data && data.gainPower) {
  //     // Perbarui UI jika ada perubahan dari Firebase
  //     // Misalnya, jika server membatalkan alokasi karena waktu habis
  //   }
  // });

  console.log("🧩 Gain Power UI created.");
  return { log: () => {} }; // Kembalikan objek kosong untuk konsistensi API
}

/**
 * Memperbarui tampilan UI Gain Power berdasarkan state saat ini.
 */
function updateGainPowerUI() {
  const root = document.getElementById('ui-root');
  if (!root) {
    console.error("❌ Elemen UI root tidak ditemukan.");
    return;
  }

  root.innerHTML = `
    <div class="ui-panel">
      <h1>Gain Power (${currentGainPowerState.timer}s)</h1>
      <div id="timer">Sisa Waktu: <span id="timeLeft">${currentGainPowerState.timer}</span>s</div>
      <div id="pointsInfo">
        <h3>Poin Gain Power Tersedia: <span id="remainingPoints">${currentGainPowerState.remainingPoints}</span>/<span id="totalPoints">${currentGainPowerState.totalPoints}</span></h3>
      </div>
      <div id="charactersList">
        <h3>Alokasi Stat untuk Karakter:</h3>
        <div id="charsAllocation"></div>
      </div>
      <button id="confirmAllocationButton" disabled>Konfirmasi Alokasi</button>
      <div id="statusLog">Alokasikan poin Gain Power ke stat potensial karakter kamu.</div>
    </div>
  `;

  const log = (msg) => {
    document.getElementById('statusLog').textContent = msg;
  };

  const charsAllocationDiv = document.getElementById('charsAllocation');
  charsAllocationDiv.innerHTML = '';

  currentGainPowerState.picksTeamLocal.forEach(key => {
    const char = characterDB[key];
    if (char) {
      const charDiv = document.createElement('div');
      charDiv.className = 'char-allocation';
      charDiv.innerHTML = `
        <h4>${char.name}</h4>
        <div class="stat-controls">
          <label>STR: <span id="${key}_STR_value">0</span></label>
          <button class="stat-btn" data-char="${key}" data-stat="STR" data-action="inc">+</button>
          <button class="stat-btn" data-char="${key}" data-stat="STR" data-action="dec">-</button>
        </div>
        <div class="stat-controls">
          <label>VIT: <span id="${key}_VIT_value">0</span></label>
          <button class="stat-btn" data-char="${key}" data-stat="VIT" data-action="inc">+</button>
          <button class="stat-btn" data-char="${key}" data-stat="VIT" data-action="dec">-</button>
        </div>
        <div class="stat-controls">
          <label>ABI: <span id="${key}_ABI_value">0</span></label>
          <button class="stat-btn" data-char="${key}" data-stat="ABI" data-action="inc">+</button>
          <button class="stat-btn" data-char="${key}" data-stat="ABI" data-action="dec">-</button>
        </div>
        <div class="stat-controls">
          <label>DEX: <span id="${key}_DEX_value">0</span></label>
          <button class="stat-btn" data-char="${key}" data-stat="DEX" data-action="inc">+</button>
          <button class="stat-btn" data-char="${key}" data-stat="DEX" data-action="dec">-</button>
        </div>
        <div class="stat-controls">
          <label>SPELL_MASTERY: <span id="${key}_SPELL_MASTERY_value">0</span></label>
          <button class="stat-btn" data-char="${key}" data-stat="SPELL_MASTERY" data-action="inc">+</button>
          <button class="stat-btn" data-char="${key}" data-stat="SPELL_MASTERY" data-action="dec">-</button>
        </div>
      `;
      charsAllocationDiv.appendChild(charDiv);
    }
  });

  // Tambahkan event listener ke tombol +/-
  document.querySelectorAll('.stat-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const charKey = e.target.dataset.char;
      const stat = e.target.dataset.stat;
      const action = e.target.dataset.action;

      const currentAllocation = currentGainPowerState.gainPowerAllocations[charKey][stat];
      let newAllocation = currentAllocation;

      if (action === 'inc' && currentGainPowerState.remainingPoints > 0) {
        newAllocation = currentAllocation + 1;
        currentGainPowerState.remainingPoints--;
      } else if (action === 'dec' && currentAllocation > 0) {
        newAllocation = currentAllocation - 1;
        currentGainPowerState.remainingPoints++;
      }

      if (newAllocation !== currentAllocation) {
        currentGainPowerState.gainPowerAllocations[charKey][stat] = newAllocation;
        document.getElementById(`${charKey}_${stat}_value`).textContent = newAllocation;
        document.getElementById('remainingPoints').textContent = currentGainPowerState.remainingPoints;
        
        // Aktifkan tombol konfirmasi jika semua poin dialokasikan
        const confirmBtn = document.getElementById('confirmAllocationButton');
        if (currentGainPowerState.remainingPoints === 0) {
          confirmBtn.disabled = false;
        } else {
          confirmBtn.disabled = true;
        }
        
        log(`Alokasi ${stat} untuk ${characterDB[charKey].name} diubah menjadi ${newAllocation}.`);
      }
    });
  });

  // Tambahkan event listener ke tombol konfirmasi
  document.getElementById('confirmAllocationButton').addEventListener('click', async () => {
    log('Mengonfirmasi alokasi Gain Power...');
    try {
        // Simpan alokasi ke Firebase
        const updateData = {
            [`gainPower/gainPowerAllocationsTeam${currentGainPowerState.playerRole}`]: { ...currentGainPowerState.gainPowerAllocations },
            [`gainPower/timer`]: 0 // Set timer ke 0
        };
        await updateRoomData(currentGainPowerState.roomId, updateData);
        
        log('✅ Alokasi Gain Power berhasil disimpan.');
        clearInterval(countdownInterval);
        if (currentGainPowerState.unsubscribe) {
            currentGainPowerState.unsubscribe();
        }
        
        // Panggil callback dengan alokasi yang telah dikonfirmasi
        if (currentGainPowerState.onAllocationComplete) {
            currentGainPowerState.onAllocationComplete({ ...currentGainPowerState.gainPowerAllocations });
        }
    } catch (e) {
        log(`❌ Gagal menyimpan alokasi: ${e.message}`);
    }
  });

  console.log("🧩 Gain Power UI updated.");
}

/**
 * Memulai timer mundur untuk fase Gain Power.
 */
function startTimer() {
  currentGainPowerState.timer = 20; // Reset timer ke 20 detik
  updateTimerDisplay();

  countdownInterval = setInterval(() => {
    currentGainPowerState.timer--;
    updateTimerDisplay();

    if (currentGainPowerState.timer <= 0) {
      clearInterval(countdownInterval);
      console.log("⏰ Waktu alokasi Gain Power habis.");
      // Secara otomatis konfirmasi alokasi saat ini jika belum dikonfirmasi
      // atau tampilkan pesan error dan kembali ke lobby
      const confirmBtn = document.getElementById('confirmAllocationButton');
      if (confirmBtn && !confirmBtn.disabled) {
        confirmBtn.click(); // Klik tombol konfirmasi secara otomatis
      } else {
        // Jika tidak ada alokasi yang bisa dikonfirmasi, kembali ke lobby
        const log = (msg) => {
          document.getElementById('statusLog').textContent = msg;
        };
        log('❌ Waktu habis dan tidak ada alokasi yang bisa dikonfirmasi. Kembali ke lobby...');
        setTimeout(() => {
          // Kembali ke lobby (gantilah dengan setState('lobby') jika menggunakan sceneManager)
          window.location.href = '/';
        }, 3000);
      }
    }
    updateGainPowerUI();
  }, 1000);
}

/**
 * Memperbarui tampilan timer di UI.
 */
function updateTimerDisplay() {
  const timeLeftElement = document.getElementById('timeLeft');
  if (timeLeftElement) {
    timeLeftElement.textContent = currentGainPowerState.timer;
  }
}

/**
 * Menghitung peningkatan stat berdasarkan alokasi Gain Power.
 * @param {string} characterKey - Key karakter.
 * @param {Object} allocations - Alokasi Gain Power untuk karakter tersebut.
 * @returns {Object} Objek berisi peningkatan stat.
 */
export function calculateStatIncreases(characterKey, allocations) {
  const char = characterDB[characterKey];
  if (!char) return {};

  const { STR = 0, VIT = 0, ABI = 0, DEX = 0, SPELL_MASTERY = 0 } = allocations;
  const increments = STAT_INCREMENT_PER_POINT;

  // Perhitungan peningkatan stat berdasarkan alokasi dan rasio
  const calculatedIncreases = {
    ATTACK: STR * increments.STR.ATTACK,
    PENETRATION: (STR * increments.STR.PENETRATION) + (DEX * increments.DEX.PENETRATION), // PENETRATION dari STR dan DEX
    HEALTH: (VIT * increments.VIT.HEALTH * char.stats.HEALTH) + (ABI * increments.ABI.HEALTH * char.stats.HEALTH), // % dari HEALTH dasar
    PROTECTION: (VIT * increments.VIT.PROTECTION * char.stats.PROTECTION) + (ABI * increments.ABI.PROTECTION * char.stats.PROTECTION), // % dari PROTECTION dasar
    DEFENSE: ABI * increments.ABI.DEFENSE,
    'Basic Attack Bonus (%)': DEX * increments.DEX['Basic Attack Bonus (%)'],
    SPELL_MASTERY: SPELL_MASTERY * increments.SPELL_MASTERY // Peningkatan efek skill
  };

  return calculatedIncreases;
}