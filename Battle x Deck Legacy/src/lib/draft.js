// src/lib/draft.js
// Impor modul yang dibutuhkan
import { characterDB } from '../data/character-data.js'; // Perbaikan path impor
import { listenRoom, updateRoomData } from './network.js'; // Perbaikan path impor
import { setState } from './sceneManager.js'; // Perbaikan path impor

// --- State Global Draft ---
let currentDraftState = {
  // --- Data Karakter ---
  allCharacters: Object.keys(characterDB), // Daftar semua karakter yang tersedia
  availableCharacters: [], // Karakter yang belum dibanned/dipick

  // --- State Draft ---
  bannedCharacters: [],   // Karakter yang telah dibanned
  picksTeamA: [],         // Karakter yang dipilih oleh Tim A
  picksTeamB: [],         // Karakter yang dipilih oleh Tim B
  turn: 'A',              // Giliran saat ini ('A' atau 'B')
  timer: 30,              // Timer untuk fase/giliran saat ini (detik)
  phase: 'ban',           // Fase saat ini ('ban' atau 'pick')
  pickOrder: [],          // Urutan pick (misal: ['A', 'B', 'B', 'A', ...])

  // --- Informasi Room dan Pemain ---
  roomId: null,
  localPlayerRole: null,  // Role pemain lokal ('A' atau 'B')
  localPlayerDid: null,   // DID pemain lokal (diperlukan dari context login/room)

  // --- Referensi dan Callback ---
  unsubscribe: null,      // Fungsi untuk berhenti mendengarkan Firebase
  onDraftComplete: null,  // Callback ketika draft selesai
};

let countdownInterval = null;

// --- Fungsi Utilitas ---
function resetDraftState() {
  clearInterval(countdownInterval);
  if (currentDraftState.unsubscribe) {
    currentDraftState.unsubscribe();
    currentDraftState.unsubscribe = null;
  }
  // Reset ke nilai default, pertahankan roomId dan callback jika diperlukan ulang
  currentDraftState = {
    ...currentDraftState,
    availableCharacters: [...currentDraftState.allCharacters],
    bannedCharacters: [],
    picksTeamA: [],
    picksTeamB: [],
    turn: 'A',
    timer: 30,
    phase: 'ban',
    pickOrder: [],
    localPlayerRole: null, // Perlu ditentukan ulang dari room data
    unsubscribe: null,
  };
}

// --- Fungsi Utama ---
/**
 * Memulai fase draft.
 * @param {string} roomId - ID room Firebase.
 * @param {string} playerDid - DID pemain lokal.
 * @param {Function} onDraftComplete - Callback saat draft selesai: (picksTeamA, picksTeamB) => void
 */
export function startDraft(roomId, playerDid, onDraftComplete) {
  console.log(`🎯 Memulai Draft untuk room: ${roomId}`);
  resetDraftState(); // Reset state sebelum memulai
  currentDraftState.roomId = roomId;
  currentDraftState.localPlayerDid = playerDid;
  currentDraftState.onDraftComplete = onDraftComplete;

  // Tentukan role pemain lokal berdasarkan data room (akan diperbarui saat mendengar room)
  // Untuk sementara, kita asumsikan role berdasarkan logika sederhana atau default 'A'
  // Role yang benar akan ditentukan saat mendengar data room pertama kali.

  // Mulai mendengarkan perubahan di room
  currentDraftState.unsubscribe = listenRoom(roomId, (roomData) => {
    if (roomData) {
        onRoomDataUpdate(roomData);
    } else {
        console.error("❌ Room data tidak ditemukan atau draft telah dihentikan.");
        // Hentikan draft jika room tidak ada
        resetDraftState();
        // Navigasi kembali ke lobby atau tampilkan pesan error
        // setState('lobby'); // Atau state error yang sesuai
    }
  });

  // Tampilkan UI awal
  updateDraftUI();
}

/**
 * Menangani pembaruan data room dari Firebase.
 * @param {Object} roomData - Data terbaru dari /gameRooms/{roomId}.
 */
async function onRoomDataUpdate(roomData) {
  // 1. Tentukan Role Pemain Lokal (hanya sekali saat data pertama kali diterima)
  if (currentDraftState.localPlayerRole === null && roomData.players) {
    const playerDids = Object.keys(roomData.players);
    const localIndex = playerDids.indexOf(currentDraftState.localPlayerDid);
    if (localIndex !== -1) {
        currentDraftState.localPlayerRole = localIndex === 0 ? 'A' : 'B';
        console.log(`🧑‍🤝‍🧑 Role pemain lokal ditentukan: Tim ${currentDraftState.localPlayerRole}`);
    } else {
        console.warn("⚠️ DID pemain lokal tidak ditemukan dalam data room.");
        // Tangani error: Pemain tidak valid untuk room ini
        resetDraftState();
        // setState('error', { message: "Anda bukan bagian dari room ini." });
        return;
    }
  }

  // 2. Perbarui state draft dari data room
  const draftData = roomData.draft || {};
  currentDraftState.bannedCharacters = draftData.bannedCharacters || [];
  currentDraftState.picksTeamA = draftData.picksTeamA || [];
  currentDraftState.picksTeamB = draftData.picksTeamB || [];
  // Filter karakter yang tersedia berdasarkan yang belum dibanned/dipick
  currentDraftState.availableCharacters = currentDraftState.allCharacters.filter(
    k => !currentDraftState.bannedCharacters.includes(k) &&
         !currentDraftState.picksTeamA.includes(k) &&
         !currentDraftState.picksTeamB.includes(k)
  );

  currentDraftState.turn = draftData.turn || 'A';
  currentDraftState.timer = draftData.timer !== undefined ? draftData.timer : (currentDraftState.phase === 'ban' ? 30 : 60);
  currentDraftState.phase = draftData.phase || 'ban';

  // 3. Inisialisasi urutan pick jika belum ada dan fase pick dimulai
  if (currentDraftState.phase === 'pick' && currentDraftState.pickOrder.length === 0) {
     initializePickOrder();
  }

  // 4. Perbarui UI
  updateDraftUI();

  // 5. Periksa kondisi akhir draft
  checkDraftCompletion();
}

/**
 * Menginisialisasi urutan pick berdasarkan aturan snake pick.
 * Misalnya untuk 6 karakter: A -> B -> B -> A -> A -> B
 */
function initializePickOrder() {
    const order = [];
    const totalPicks = 6; // Jumlah karakter yang dipilih per tim
    let isSnake = false;
    for (let i = 0; i < totalPicks; i++) {
        if (isSnake) {
            order.push('B', 'A');
        } else {
            order.push('A', 'B');
        }
        isSnake = !isSnake;
    }
    currentDraftState.pickOrder = order;
    console.log("🔄 Urutan pick diinisialisasi:", currentDraftState.pickOrder);
}

/**
 * Memperbarui tampilan UI draft berdasarkan state saat ini.
 */
function updateDraftUI() {
  const root = document.getElementById('ui-root');
  if (!root) {
    console.error("❌ Elemen UI root tidak ditemukan.");
    return;
  }

  root.innerHTML = `
    <div class="ui-panel">
      <h1>DRAFT - Fase ${currentDraftState.phase === 'ban' ? 'Ban' : 'Pick'} (${currentDraftState.timer}s)</h1>
      <div id="timer">⏱️ Sisa Waktu: <span id="timeLeft">${currentDraftState.timer}</span>s</div>
      <div id="turnInfo">🎲 Giliran: Tim ${currentDraftState.turn}</div>
      <div id="playerRoles" style="margin-bottom: 10px;">
        👤 Kamu: Tim ${currentDraftState.localPlayerRole || '...'}
      </div>

      <div id="banned">
        <h3>🚫 Karakter Dibanned:</h3>
        <div id="bannedList"></div>
      </div>

      <div id="picks">
        <h3>🔵 Karakter Tim A:</h3>
        <div id="picksA"></div>
        <h3>🔴 Karakter Tim B:</h3>
        <div id="picksB"></div>
      </div>

      <div id="available">
        <h3>📋 Karakter Tersedia:</h3>
        <div id="charList"></div>
      </div>

      <div id="statusLog">Menunggu giliran...</div>
    </div>
  `;

  const log = (msg) => {
    document.getElementById('statusLog').textContent = msg;
  };

  // Tampilkan karakter yang dibanned
  const bannedList = document.getElementById('bannedList');
  if (bannedList) {
    bannedList.innerHTML = currentDraftState.bannedCharacters.map(k => `<span class="char-name">${characterDB[k]?.name || k}</span>`).join(', ') || '<em>Belum ada.</em>';
  }

  // Tampilkan karakter yang dipilih
  const picksA = document.getElementById('picksA');
  const picksB = document.getElementById('picksB');
  if (picksA) {
    picksA.innerHTML = currentDraftState.picksTeamA.map(k => `<span class="char-name">${characterDB[k]?.name || k}</span>`).join(', ') || '<em>Belum ada.</em>';
  }
  if (picksB) {
    picksB.innerHTML = currentDraftState.picksTeamB.map(k => `<span class="char-name">${characterDB[k]?.name || k}</span>`).join(', ') || '<em>Belum ada.</em>';
  }

  // Tampilkan karakter tersedia
  const charList = document.getElementById('charList');
  if (charList) {
    charList.innerHTML = '';
    if (currentDraftState.availableCharacters.length === 0) {
        charList.innerHTML = '<em>Semua karakter telah dipilih/dibanned.</em>';
    } else {
        currentDraftState.availableCharacters.forEach(key => {
        const char = characterDB[key];
        if (char) { // Pastikan karakter ada di DB
            const btn = document.createElement('button');
            btn.className = 'char-button';
            btn.textContent = char.name;
            btn.dataset.key = key;
            btn.onclick = () => selectCharacter(key);
            // Nonaktifkan tombol jika bukan giliran pemain lokal atau karakter tidak tersedia
            if (currentDraftState.turn !== currentDraftState.localPlayerRole) {
                btn.disabled = true;
                btn.title = "Bukan giliranmu.";
            }
            charList.appendChild(btn);
        }
        });
    }
  }

  // Perbarui log status
  if (currentDraftState.turn === currentDraftState.localPlayerRole) {
    log(currentDraftState.phase === 'ban' ? "Pilih karakter untuk dibanned." : "Pilih karakter untuk timmu.");
  } else {
    log(`Menunggu Tim ${currentDraftState.turn}...`);
  }

  // Mulai atau restart timer UI
  startOrUpdateUITimer();
}

/**
 * Memulai atau memperbarui timer mundur di UI.
 */
function startOrUpdateUITimer() {
  clearInterval(countdownInterval); // Hentikan timer sebelumnya jika ada
  const timeLeftElement = document.getElementById('timeLeft');
  if (timeLeftElement) {
    timeLeftElement.textContent = currentDraftState.timer;
  }

  countdownInterval = setInterval(() => {
    currentDraftState.timer--;
    if (timeLeftElement) {
        timeLeftElement.textContent = currentDraftState.timer;
    }
    if (currentDraftState.timer <= 0) {
        clearInterval(countdownInterval);
        // Timer habis, bisa ditangani di sini (misal, pilih karakter acak, atau biarkan server menangani)
        console.log("⏰ Waktu draft habis untuk giliran ini.");
        // Tidak perlu tindakan khusus di klien, server akan mengupdate giliran.
    }
  }, 1000);
}


/**
 * Memilih karakter (ban atau pick) oleh pemain lokal.
 * @param {string} characterKey - Key karakter yang dipilih.
 */
async function selectCharacter(characterKey) {
  // Validasi awal di klien
  if (currentDraftState.turn !== currentDraftState.localPlayerRole) {
    console.log("❌ Bukan giliranmu.");
    return;
  }

  if (!currentDraftState.availableCharacters.includes(characterKey)) {
    console.log("❌ Karakter tidak tersedia.");
    return;
  }

  if (currentDraftState.phase === 'ban' && currentDraftState.bannedCharacters.includes(characterKey)) {
    console.log("❌ Karakter sudah dibanned.");
    return;
  }

  if (currentDraftState.phase === 'pick') {
    if (currentDraftState.picksTeamA.includes(characterKey) || currentDraftState.picksTeamB.includes(characterKey)) {
      console.log("❌ Karakter sudah dipilih.");
      return;
    }
    // Validasi urutan pick jika diperlukan
    // ...
  }

  console.log(`✅ ${currentDraftState.localPlayerRole} memilih ${characterKey} untuk ${currentDraftState.phase}`);

  try {
    // Tentukan path dan data update berdasarkan fase dan tim
    let updateData = {};
    if (currentDraftState.phase === 'ban') {
      updateData = {
        [`draft/bannedCharacters`]: [...currentDraftState.bannedCharacters, characterKey],
        [`draft/availableCharacters`]: currentDraftState.availableCharacters.filter(k => k !== characterKey),
      };
    } else if (currentDraftState.phase === 'pick') {
      // Tentukan tim untuk pick berdasarkan urutan
      const pickIndex = currentDraftState.picksTeamA.length + currentDraftState.picksTeamB.length;
      const expectedTurn = currentDraftState.pickOrder[pickIndex] || 'A'; // Default ke A jika tidak ada

      if (expectedTurn !== currentDraftState.turn) {
         console.warn(`Giliran tidak sesuai dengan urutan pick. Diharapkan: ${expectedTurn}, Saat ini: ${currentDraftState.turn}`);
         // Bisa memilih untuk tidak mengizinkan pick, atau membiarkan server memvalidasi
      }

      if (currentDraftState.turn === 'A') {
        updateData[`draft/picksTeamA`] = [...currentDraftState.picksTeamA, characterKey];
      } else if (currentDraftState.turn === 'B') {
        updateData[`draft/picksTeamB`] = [...currentDraftState.picksTeamB, characterKey];
      }
      // Update available characters
      updateData[`draft/availableCharacters`] = currentDraftState.availableCharacters.filter(k => k !== characterKey);
    }

    // Update giliran berikutnya (logika sederhana, sebenarnya server yang mengatur)
    const nextTurn = currentDraftState.turn === 'A' ? 'B' : 'A';
    updateData[`draft/turn`] = nextTurn;

    // Kirim update ke Firebase
    await updateRoomData(currentDraftState.roomId, updateData);

  } catch (error) {
    console.error("❌ Gagal memperbarui draft di Firebase:", error);
    // Tampilkan pesan error ke UI
    const logElement = document.getElementById('statusLog');
    if (logElement) logElement.textContent = "Gagal memilih karakter. Coba lagi.";
  }
}

/**
 * Memeriksa apakah draft telah selesai dan memanggil callback jika ya.
 */
function checkDraftCompletion() {
  const totalBans = 2; // 1 per tim
  const totalPicks = 6; // 6 per tim

  // Cek transisi fase ban -> pick
  if (currentDraftState.phase === 'ban' && currentDraftState.bannedCharacters.length >= totalBans) {
    console.log("🏁 Fase Ban selesai. Memasuki fase Pick.");
    // Update state untuk fase pick di Firebase (biasanya dilakukan oleh server/logika room)
    // Untuk simulasi, kita bisa mengasumsikan server telah melakukannya.
    // UI akan diperbarui melalui onRoomDataUpdate saat server mengirim data baru.
    return; // Tidak perlu lakukan apa-apa di klien untuk transisi ini
  }

  // Cek akhir draft
  if (currentDraftState.phase === 'pick' &&
      currentDraftState.picksTeamA.length >= totalPicks &&
      currentDraftState.picksTeamB.length >= totalPicks) {

    console.log("🏆 Draft selesai!");
    clearInterval(countdownInterval);
    if (currentDraftState.unsubscribe) {
        currentDraftState.unsubscribe();
    }

    // Panggil callback dengan hasil akhir
    if (currentDraftState.onDraftComplete) {
        currentDraftState.onDraftComplete(
            [...currentDraftState.picksTeamA],
            [...currentDraftState.picksTeamB]
        );
    }
    // Reset state untuk sesi draft berikutnya jika diperlukan
    resetDraftState();
  }
}

// Fungsi untuk membersihkan jika diperlukan (misalnya saat meninggalkan scene)
export function cleanupDraft() {
    resetDraftState();
    console.log("🧹 Draft state dibersihkan.");
}