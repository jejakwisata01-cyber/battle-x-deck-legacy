// src/lib/fortune.js
import { characterDB } from '../data/character-data.js'; // Perbaikan path impor
import { listenRoom, updateRoomData } from './network.js'; // Perbaikan path impor
import { setState } from './sceneManager.js'; // Perbaikan path impor

// --- Data Fortune Wheels & Card ---
const fortuneWheels = [
  { name: "Number 1", description: "Semua karakter setiap pemain mendapatkan Daya Tahan Tubuh.", effect: { HEALTH: 1.10 } },
  { name: "Number 2", description: "Semua Karakter setiap pemain mendapatkan Bakat Kemampuan.", effect: { SKILL_BONUS: 1.05 } },
  { name: "Number 3", description: "Setiap pemain akan mendapatkan Gain Power tambahan.", effect: { gain: 1 } },
  { name: "Number 4", description: "Kehilangan Fortune Card.", effect: { noCard: true } },
  { name: "Number 5", description: "Setiap pemain akan kehilangan Gain Power mereka.", effect: { gain: -1 } },
  { name: "Number 6", description: "Kalian mendapatkan akan Memiliki Fortune Card Spesial.", effect: { card: "scaling x2" } }
];

const fortuneCards = [
  { name: "Ace of All (AoA)", description: "Pemain akan mendapatkan Gain Power tambahan.", effect: { gain: 1 } },
  { name: "Black Joker", description: "Selama permainan para karakter unggul dalam perlengkapan.", effect: { PROTECTION: 1.50 } },
  { name: "King of Land", description: "Perang atas nama raja membawa kemenangan.", effect: { enemyHealthReduction: 0.05 } },
  { name: "Red Joker", description: "Selama permainan para karakter unggul dalam kekuatan.", effect: { PENETRATION: 1.15 } },
  { name: "Queen Castle", description: "Restu dan Doa sang ratu menyertai.", effect: { teamHealthRegen: 0.03 } },
  { name: "Prince Jack", description: "Perang bersama pangeran menambah moral pasukan.", effect: { allStats: 1.03 } }
];

// --- State Global Fortune ---
let currentFortuneState = {
  roomId: null,
  playerRole: null, // 'A' atau 'B'
  timer: 15, // 15 detik untuk Fortune Wheels & Card
  wheelResult: null,
  cardResult: null,
  fortuneEffects: {}, // { power: { gain: 0, effects: [] }, card: { effects: [] } }
  unsubscribe: null,
  onFortuneComplete: null,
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
 * Memulai fase Fortune Wheels & Card.
 * @param {string} roomId - ID room Firebase.
 * @param {string} playerRole - Role pemain lokal ('A' atau 'B').
 * @param {Array<string>} picksTeamLocal - Array key karakter yang dipilih oleh tim lokal.
 * @param {Function} onFortuneComplete - Callback saat fortune selesai: (fortuneEffects) => void
 */
export function startFortune(roomId, playerRole, picksTeamLocal, onFortuneComplete) {
  console.log(`🎯 Memulai fase Fortune Wheels & Card untuk Tim ${playerRole} di room: ${roomId}`);
  
  // Reset state sebelumnya
  clearInterval(countdownInterval);
  if (currentFortuneState.unsubscribe) {
    currentFortuneState.unsubscribe();
    currentFortuneState.unsubscribe = null;
  }

  // Inisialisasi state baru
  currentFortuneState.roomId = roomId;
  currentFortuneState.playerRole = playerRole;
  currentFortuneState.onFortuneComplete = onFortuneComplete;
  
  // Simpan hasil Fortune Wheels & Card
  currentFortuneState.wheelResult = null;
  currentFortuneState.cardResult = null;
  currentFortuneState.fortuneEffects = { power: { gain: 0, effects: [] }, card: { effects: [] } };

  // Tampilkan UI Fortune
  updateFortuneUI();

  // Mulai timer
  startTimer();

  // Dengarkan perubahan dari Firebase
  currentFortuneState.unsubscribe = listenRoom(roomId, (data) => {
    if (data && data.fortune) {
      onFortuneUpdate(data.fortune);
    } else {
      console.log("Room tidak ditemukan atau telah dibubarkan.");
      setState('lobby');
    }
  });

  console.log("🧩 Fortune UI created.");
  return { log: () => {} }; // Kembalikan objek kosong untuk konsistensi API
}

/**
 * Memperbarui tampilan UI Fortune berdasarkan state saat ini.
 */
function updateFortuneUI() {
  const root = document.getElementById('ui-root');
  root.innerHTML = `
    <div class="ui-panel">
      <h1>🔮 Fortune Wheels & Card (${currentFortuneState.timer}s)</h1>
      <div id="timer">Sisa Waktu: <span id="timeLeft">${currentFortuneState.timer}</span>s</div>
      <div id="wheelSection">
        <h3>🎡 Fortune Wheels</h3>
        <button id="spinWheelButton">Putar Roda</button>
        <div id="wheelResult">Menunggu putaran...</div>
      </div>
      <div id="cardSection">
        <h3>🃏 Fortune Card</h3>
        <button id="drawCardButton">Ambil Kartu</button>
        <div id="cardResult">Menunggu kartu...</div>
      </div>
      <div id="statusLog">Pilih untuk memutar roda atau mengambil kartu.</div>
    </div>
  `;

  const log = (msg) => {
    document.getElementById('statusLog').textContent = msg;
  };

  // Tampilkan hasil Fortune Wheels & Card jika sudah ada
  if (currentFortuneState.wheelResult) {
    document.getElementById('wheelResult').textContent = `Hasil: ${currentFortuneState.wheelResult.name} - ${currentFortuneState.wheelResult.description}`;
  }
  if (currentFortuneState.cardResult) {
    document.getElementById('cardResult').textContent = `Hasil: ${currentFortuneState.cardResult.name} - ${currentFortuneState.cardResult.description}`;
  }

  // Tambahkan event listener ke tombol
  document.getElementById('spinWheelButton').addEventListener('click', async () => {
    if (currentFortuneState.wheelResult) {
      log('❌ Roda Fortune sudah diputar.');
      return;
    }
    log('🌀 Memutar roda Fortune...');
    try {
        // Simulasikan putaran roda
        const rng = createSeededRandom(Date.now());
        const wheelResult = fortuneWheels[Math.floor(rng() * fortuneWheels.length)];
        currentFortuneState.wheelResult = wheelResult;
        document.getElementById('wheelResult').textContent = `Hasil: ${wheelResult.name} - ${wheelResult.description}`;
        log('✅ Roda Fortune diputar.');

        // Kirim hasil ke Firebase
        await updateRoomData(currentFortuneState.roomId, {
            [`fortune/wheelResultTeam${currentFortuneState.playerRole}`]: wheelResult
        });

        // Periksa apakah kedua pemain sudah selesai
        checkFortuneCompletion();
    } catch (e) {
        log(`❌ Gagal memutar roda: ${e.message}`);
    }
  });

  document.getElementById('drawCardButton').addEventListener('click', async () => {
    if (currentFortuneState.cardResult) {
      log('❌ Kartu Fortune sudah diambil.');
      return;
    }
    log('🃏 Mengambil kartu Fortune...');
    try {
        // Simulasikan pengambilan kartu
        const rng = createSeededRandom(Date.now() + 1); // Seed berbeda untuk kartu
        const cardResult = fortuneCards[Math.floor(rng() * fortuneCards.length)];
        currentFortuneState.cardResult = cardResult;
        document.getElementById('cardResult').textContent = `Hasil: ${cardResult.name} - ${cardResult.description}`;
        log('✅ Kartu Fortune diambil.');

        // Kirim hasil ke Firebase
        await updateRoomData(currentFortuneState.roomId, {
            [`fortune/cardResultTeam${currentFortuneState.playerRole}`]: cardResult
        });

        // Periksa apakah kedua pemain sudah selesai
        checkFortuneCompletion();
    } catch (e) {
        log(`❌ Gagal mengambil kartu: ${e.message}`);
    }
  });

  console.log("🧩 Fortune UI updated.");
}

/**
 * Memperbarui state fortune dari Firebase.
 * @param {Object} fortuneData - Data fortune dari Firebase.
 */
function onFortuneUpdate(fortuneData) {
  // Perbarui UI jika ada perubahan dari Firebase
  // Misalnya, jika server membatalkan fortune karena waktu habis
  console.log("🔄 Fortune data updated from Firebase:", fortuneData);
}

/**
 * Memulai timer mundur untuk fase Fortune.
 */
function startTimer() {
  currentFortuneState.timer = 15; // Reset timer ke 15 detik
  updateTimerDisplay();

  countdownInterval = setInterval(() => {
    currentFortuneState.timer--;
    updateTimerDisplay();

    if (currentFortuneState.timer <= 0) {
      clearInterval(countdownInterval);
      console.log("⏰ Waktu Fortune habis.");
      // Secara otomatis konfirmasi fortune saat ini jika belum dikonfirmasi
      // atau tampilkan pesan error dan kembali ke lobby
      if (!currentFortuneState.wheelResult || !currentFortuneState.cardResult) {
        // Jika belum selesai, pilih secara acak
        if (!currentFortuneState.wheelResult) {
            const rng = createSeededRandom(Date.now());
            currentFortuneState.wheelResult = fortuneWheels[Math.floor(rng() * fortuneWheels.length)];
        }
        if (!currentFortuneState.cardResult) {
            const rng = createSeededRandom(Date.now() + 1);
            currentFortuneState.cardResult = fortuneCards[Math.floor(rng() * fortuneCards.length)];
        }
        updateFortuneUI(); // Perbarui UI dengan hasil acak
      }
      checkFortuneCompletion();
    }
  }, 1000);
}

/**
 * Memperbarui tampilan timer di UI.
 */
function updateTimerDisplay() {
  const timeLeftElement = document.getElementById('timeLeft');
  if (timeLeftElement) {
    timeLeftElement.textContent = currentFortuneState.timer;
  }
}

/**
 * Memeriksa apakah Fortune selesai untuk kedua pemain.
 */
async function checkFortuneCompletion() {
  // Simulasikan: Tunggu hasil dari tim lawan (dalam implementasi nyata, ini akan didengarkan dari Firebase)
  // Untuk sekarang, kita asumsikan tim lawan juga sudah selesai
  setTimeout(async () => {
    // Ambil data fortune dari Firebase (simulasi)
    // Dalam implementasi nyata, ini akan didengarkan dari Firebase
    const fortuneEffectsTeamA = currentFortuneState.playerRole === 'A' ? 
        { power: currentFortuneState.wheelResult?.effect || {}, card: currentFortuneState.cardResult?.effect || {} } : 
        { power: { gain: 0 }, card: {} }; // Dummy
    const fortuneEffectsTeamB = currentFortuneState.playerRole === 'B' ? 
        { power: currentFortuneState.wheelResult?.effect || {}, card: currentFortuneState.cardResult?.effect || {} } : 
        { power: { gain: 0 }, card: {} }; // Dummy

    // Gabungkan efek dari kedua tim
    const combinedFortuneEffects = {
      power: {
        gain: (fortuneEffectsTeamA.power.gain || 0) + (fortuneEffectsTeamB.power.gain || 0),
        effects: [...(fortuneEffectsTeamA.power.effects || []), ...(fortuneEffectsTeamB.power.effects || [])]
      },
      card: {
        effects: [...(fortuneEffectsTeamA.card.effects || []), ...(fortuneEffectsTeamB.card.effects || [])]
      }
    };

    console.log("🔮 Fortune Effects gabungan:", combinedFortuneEffects);

    // Simpan hasil ke Firebase
    try {
        await updateRoomData(currentFortuneState.roomId, {
            [`fortune/fortuneEffectsTeam${currentFortuneState.playerRole}`]: combinedFortuneEffects
        });
        console.log(`💾 Fortune Effects Tim ${currentFortuneState.playerRole} disimpan ke Firebase.`);

        // Panggil callback dengan hasil fortune
        if (currentFortuneState.onFortuneComplete) {
            currentFortuneState.onFortuneComplete(combinedFortuneEffects);
        }
    } catch (e) {
        console.error("❌ Gagal menyimpan Fortune Effects ke Firebase:", e);
    }
  }, 2000); // Simulasi 2 detik menunggu tim lawan
}