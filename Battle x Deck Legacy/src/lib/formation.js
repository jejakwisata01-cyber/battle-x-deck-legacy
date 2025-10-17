// src/lib/formation.js
import { characterDB } from '../data/character-data.js'; // Perbaikan path impor
import { listenRoom, updateRoomData } from './network.js'; // Perbaikan path impor
import { setState } from './sceneManager.js'; // Perbaikan path impor

// --- State Global Formasi ---
let currentFormationState = {
  roomId: null,
  localPlayerRole: null, // 'A' atau 'B'
  picksTeamLocal: [], // Karakter yang dipilih oleh tim lokal
  formationLocal: [null, null, null, null, null, null], // Formasi 3x2 untuk tim lokal: [Baris1-Kiri, Baris1-Tengah, Baris1-Kanan, Baris2-Kiri, Baris2-Tengah, Baris2-Kanan]
  timer: 30, // Detik
  unsubscribe: null,
  onFormationComplete: null,
};

let countdownInterval = null;
let isConfirmed = false; // Flag untuk mencegah pengiriman konfirmasi ganda

// --- Fungsi Utilitas ---
function resetFormationState() {
  clearInterval(countdownInterval);
  if (currentFormationState.unsubscribe) {
    currentFormationState.unsubscribe();
    currentFormationState.unsubscribe = null;
  }
  isConfirmed = false; // Reset flag konfirmasi
  currentFormationState = {
    ...currentFormationState,
    roomId: null,
    localPlayerRole: null,
    picksTeamLocal: [],
    formationLocal: [null, null, null, null, null, null],
    timer: 30,
    unsubscribe: null,
    onFormationComplete: null,
  };
}

// --- Fungsi Utama ---
/**
 * Memulai fase formasi.
 * @param {string} roomId - ID room Firebase.
 * @param {string} playerRole - Role pemain lokal ('A' atau 'B').
 * @param {Array<string>} picksTeamLocal - Array key karakter yang dipilih oleh tim lokal.
 * @param {Function} onFormationComplete - Callback saat formasi selesai: (formation) => void
 */
export function startFormation(roomId, playerRole, picksTeamLocal, onFormationComplete) {
  console.log(`🎯 Memulai Formasi untuk room: ${roomId}, Tim: ${playerRole}`);
  resetFormationState();
  currentFormationState.roomId = roomId;
  currentFormationState.localPlayerRole = playerRole;
  currentFormationState.picksTeamLocal = [...picksTeamLocal]; // Salin array
  currentFormationState.onFormationComplete = onFormationComplete;

  // Mulai mendengarkan perubahan di room
  currentFormationState.unsubscribe = listenRoom(roomId, (roomData) => {
    if (roomData) {
        onRoomDataUpdate(roomData);
    } else {
        console.error("❌ Room data tidak ditemukan atau formasi telah dihentikan.");
        resetFormationState();
        // TODO: Navigasi ke state error atau lobby
        // setState('lobby');
    }
  });

  // Tampilkan UI awal
  updateFormationUI();
  startTimer();
}

/**
 * Menangani pembaruan data room dari Firebase.
 * @param {Object} roomData - Data terbaru dari /gameRooms/{roomId}.
 */
function onRoomDataUpdate(roomData) {
    // Perbarui timer jika ada di data room
    if (roomData.formation && roomData.formation.timer !== undefined) {
        currentFormationState.timer = roomData.formation.timer;
        updateTimerDisplay();
    }

    // Periksa apakah formasi lawan sudah selesai
    const opponentRole = currentFormationState.localPlayerRole === 'A' ? 'B' : 'A';
    const opponentFormationKey = `formationTeam${opponentRole}`;
    const isOpponentDone = roomData.formation && roomData.formation[opponentFormationKey];

    if (isOpponentDone) {
        console.log(`👥 Formasi Tim ${opponentRole} telah selesai.`);
        // Bisa menampilkan indikator di UI bahwa lawan sudah siap
    }

    // Periksa apakah formasi lokal sudah dikonfirmasi di server
    const localFormationKey = `formationTeam${currentFormationState.localPlayerRole}`;
    const isLocalConfirmed = roomData.formation && roomData.formation[localFormationKey];

    if (isLocalConfirmed && !isConfirmed) {
        // Jika server sudah mencatat formasi lokal, tandai sebagai selesai
        console.log("✅ Formasi lokal telah dikonfirmasi oleh server.");
        isConfirmed = true;
        clearInterval(countdownInterval); // Hentikan timer
        // Tombol konfirmasi bisa dinonaktifkan via UI update
    }

    // Periksa apakah kedua tim sudah selesai
    const isTeamADone = roomData.formation && roomData.formation.formationTeamA !== undefined;
    const isTeamBDone = roomData.formation && roomData.formation.formationTeamB !== undefined;

    if (isTeamADone && isTeamBDone) {
      console.log('✅ Formasi selesai. Memasuki tahap selanjutnya...');
      if (currentFormationState.onFormationComplete) {
        // Panggil callback hanya sekali saat kedua tim selesai
        // Kirim formasi lokal, formasi lawan biasanya akan diterima di state berikutnya
        currentFormationState.onFormationComplete([...currentFormationState.formationLocal]); // Kirim salinan
      }
    }
  }


// --- Fungsi UI dan Interaksi ---
/**
 * Memperbarui tampilan UI formasi berdasarkan state saat ini.
 */
function updateFormationUI() {
  const root = document.getElementById('ui-root');
  if (!root) {
    console.error("❌ Elemen UI root tidak ditemukan.");
    return;
  }

  root.innerHTML = `
    <div class="ui-panel">
      <h1>FORMASI TIM (${currentFormationState.timer}s)</h1>
      <div id="timer">⏱️ Sisa Waktu: <span id="timeLeft">${currentFormationState.timer}</span>s</div>
      <div id="teamInfo">👥 Tim Kamu: ${currentFormationState.localPlayerRole}</div>

      <!-- Grid Formasi 3x2 -->
      <div id="formationGrid" class="grid-3x2">
        <div class="slot" data-index="0" data-row="1" data-col="1"></div>
        <div class="slot" data-index="1" data-row="1" data-col="2"></div>
        <div class="slot" data-index="2" data-row="1" data-col="3"></div>
        <div class="slot" data-index="3" data-row="2" data-col="1"></div>
        <div class="slot" data-index="4" data-row="2" data-col="2"></div>
        <div class="slot" data-index="5" data-row="2" data-col="3"></div>
      </div>

      <!-- Daftar Karakter yang Bisa Ditempatkan -->
      <div id="availableCharacters">
        <h3>📋 Karakter yang Dipilih:</h3>
        <div id="charPool"></div>
      </div>

      <button id="confirmFormationBtn" class="primary-btn">Konfirmasi Formasi</button>
      <div id="statusLog">Seret karakter ke slot untuk mengatur formasi.</div>
    </div>
  `;

  const log = (msg) => {
    const statusLog = document.getElementById('statusLog');
    if (statusLog) statusLog.textContent = msg;
  };

  // Isi slot formasi
  const slots = document.querySelectorAll('#formationGrid .slot');
  slots.forEach((slot, index) => {
    const charKey = currentFormationState.formationLocal[index];
    slot.innerHTML = ''; // Kosongkan dulu
    if (charKey && characterDB[charKey]) {
      const char = characterDB[charKey];
      const charDiv = document.createElement('div');
      charDiv.className = 'char-in-slot';
      charDiv.draggable = true;
      charDiv.dataset.key = charKey;
      charDiv.dataset.index = `slot-${index}`; // Untuk identifikasi asal
      charDiv.innerHTML = `
        <img src="./assets/images/${charKey}.png" alt="${char.name}" class="char-img-small">
        <span class="char-name-small">${char.name}</span>
      `;
      // Tambahkan event listener untuk drag
      charDiv.addEventListener('dragstart', handleDragStart);
      slot.appendChild(charDiv);
    }
  });

  // Tambahkan event listener ke slot untuk drop
  slots.forEach(slot => {
    slot.addEventListener('dragover', handleDragOver);
    slot.addEventListener('drop', handleDrop);
  });

  // Isi pool karakter
  const charPool = document.getElementById('charPool');
  if (charPool) {
    charPool.innerHTML = '';
    currentFormationState.picksTeamLocal.forEach((key, i) => {
      // Cek apakah karakter sudah ditempatkan di formasi
      if (currentFormationState.formationLocal.includes(key)) return;

      const char = characterDB[key];
      if (char) {
        const btn = document.createElement('button');
        btn.className = 'char-button';
        btn.draggable = true;
        btn.dataset.key = key;
        btn.dataset.index = `pool-${i}`; // Untuk identifikasi asal
        btn.innerHTML = `
            <img src="./assets/images/${key}.png" alt="${char.name}" class="char-img-small">
            <span class="char-name-small">${char.name}</span>
        `;
        btn.addEventListener('dragstart', handleDragStart);
        // Optional: Tambahkan event click untuk menempatkan di slot kosong pertama
        btn.addEventListener('click', () => placeCharacterInFirstEmptySlot(key));
        charPool.appendChild(btn);
      }
    });
  }

  // Event listener untuk tombol konfirmasi
  const confirmBtn = document.getElementById('confirmFormationBtn');
  if (confirmBtn) {
    if (isConfirmed) {
        confirmBtn.disabled = true;
        confirmBtn.textContent = "✅ Dikonfirmasi";
        log("Menunggu lawan...");
    } else {
        confirmBtn.disabled = false;
        confirmBtn.textContent = "Konfirmasi Formasi";
        confirmBtn.addEventListener('click', confirmFormation);
    }
  }
}

/**
 * Memulai timer mundur untuk formasi.
 */
function startTimer() {
  clearInterval(countdownInterval);
  updateTimerDisplay();

  countdownInterval = setInterval(() => {
    currentFormationState.timer--;
    updateTimerDisplay();

    if (currentFormationState.timer <= 0) {
      clearInterval(countdownInterval);
      console.log("⏰ Waktu formasi habis.");
      // Otomatis konfirmasi formasi saat ini jika belum dikonfirmasi
      if (!isConfirmed) {
        confirmFormation();
      }
    }
  }, 1000);
}

/**
 * Memperbarui tampilan timer di UI.
 */
function updateTimerDisplay() {
  const timeLeftElement = document.getElementById('timeLeft');
  if (timeLeftElement) {
    timeLeftElement.textContent = currentFormationState.timer;
  }
}

/**
 * Menempatkan karakter di slot kosong pertama.
 * @param {string} charKey - Key karakter.
 */
function placeCharacterInFirstEmptySlot(charKey) {
    if (isConfirmed) {
        console.log("❌ Formasi sudah dikonfirmasi, tidak bisa mengubah.");
        return;
    }
    const emptyIndex = currentFormationState.formationLocal.indexOf(null);
    if (emptyIndex !== -1) {
        currentFormationState.formationLocal[emptyIndex] = charKey;
        updateFormationUI(); // Perbarui UI
        console.log(`✅ ${charKey} ditempatkan di slot ${emptyIndex + 1}.`);
    } else {
        console.log("❌ Tidak ada slot kosong.");
        const statusLog = document.getElementById('statusLog');
        if (statusLog) statusLog.textContent = "Tidak ada slot kosong.";
    }
}

// --- Fungsi Drag and Drop ---
let draggedElement = null;

function handleDragStart(e) {
  draggedElement = e.target;
  e.dataTransfer.setData('text/plain', e.target.dataset.key);
  e.dataTransfer.setData('source', e.target.dataset.index); // Index asal (pool/slot)
  e.dataTransfer.effectAllowed = 'move';
  console.log(`🪄 Memulai drag untuk ${e.target.dataset.key} dari ${e.target.dataset.index}`);
}

function handleDragOver(e) {
  e.preventDefault(); // Wajib untuk membolehkan drop
  e.dataTransfer.dropEffect = 'move';
}

function handleDrop(e) {
  e.preventDefault();
  if (isConfirmed) {
    console.log("❌ Formasi sudah dikonfirmasi, tidak bisa mengubah.");
    return;
  }

  const charKey = e.dataTransfer.getData('text/plain');
  const sourceIndex = e.dataTransfer.getData('source');
  const targetElement = e.target.closest('.slot'); // Pastikan drop ke slot

  if (!targetElement) {
    console.log("❌ Drop tidak di slot yang valid.");
    return;
  }

  const targetIndex = parseInt(targetElement.dataset.index);

  console.log(`🔽 Drop ${charKey} ke slot ${targetIndex} (dari ${sourceIndex})`);

  // Logika pemindahan
  const isFromPool = sourceIndex.startsWith('pool');
  const isFromSlot = sourceIndex.startsWith('slot');
  const sourceSlotIndex = isFromSlot ? parseInt(sourceIndex.split('-')[1]) : null;

  if (isFromPool) {
    // Dari pool ke slot
    if (currentFormationState.formationLocal[targetIndex] === null) {
        currentFormationState.formationLocal[targetIndex] = charKey;
        console.log(`✅ ${charKey} ditempatkan di slot ${targetIndex + 1}.`);
        updateFormationUI(); // Perbarui UI
    } else {
        console.log(`❌ Slot ${targetIndex + 1} sudah terisi oleh ${currentFormationState.formationLocal[targetIndex]}.`);
        const statusLog = document.getElementById('statusLog');
        if (statusLog) statusLog.textContent = `Slot ${targetIndex + 1} sudah terisi.`;
    }
  } else if (isFromSlot) {
    // Dari slot ke slot (tukar/tempatkan)
    if (sourceSlotIndex === targetIndex) {
        console.log("ℹ️ Karakter diletakkan di slot yang sama.");
        return; // Tidak ada perubahan
    }

    const charInTargetSlot = currentFormationState.formationLocal[targetIndex];
    // Tukar karakter
    currentFormationState.formationLocal[sourceSlotIndex] = charInTargetSlot;
    currentFormationState.formationLocal[targetIndex] = charKey;
    console.log(`🔄 Karakter di slot ${sourceSlotIndex + 1} dan ${targetIndex + 1} ditukar.`);
    updateFormationUI(); // Perbarui UI
  }
}


// --- Fungsi Konfirmasi ---
/**
 * Mengonfirmasi formasi yang telah disusun dan menyimpannya ke Firebase.
 */
async function confirmFormation() {
  if (isConfirmed) {
    console.log("ℹ️ Formasi sudah dikonfirmasi sebelumnya.");
    return;
  }

  isConfirmed = true; // Set flag segera untuk mencegah double-click
  clearInterval(countdownInterval);

  console.log("✅ Formasi dikonfirmasi:", currentFormationState.formationLocal);

  const logElement = document.getElementById('statusLog');
  if (logElement) logElement.textContent = "Mengirim formasi...";

  try {
    const updateData = {
      [`formation/timer`]: 0, // Set timer ke 0
      [`formation/formationTeam${currentFormationState.localPlayerRole}`]: [...currentFormationState.formationLocal]
    };
    await updateRoomData(currentFormationState.roomId, updateData);

    const confirmBtn = document.getElementById('confirmFormationBtn');
    if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.textContent = "✅ Dikonfirmasi";
    }
    if (logElement) logElement.textContent = "✅ Formasi terkirim. Menunggu lawan...";

    console.log("📡 Formasi dikirim ke Firebase.");

    // Tidak perlu memanggil callback di sini, karena akan dipanggil oleh onRoomDataUpdate
    // ketika server mengkonfirmasi bahwa kedua tim sudah selesai.

  } catch (error) {
    console.error("❌ Gagal menyimpan formasi ke Firebase:", error);
    isConfirmed = false; // Reset flag jika gagal
    if (logElement) logElement.textContent = "Gagal mengirim formasi. Coba lagi.";
    // Re-enable button?
  }
}

// --- Fungsi Cleanup ---
/**
 * Membersihkan state dan listener saat meninggalkan scene formasi.
 */
export function cleanupFormation() {
    resetFormationState();
    console.log("🧹 Formation state dibersihkan.");
}