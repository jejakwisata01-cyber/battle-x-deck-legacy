// src/draft.js
// Draft system untuk BATTLE X DECK : LEGACY
// Support: Solo Mode & PvP Mode (Room & Matchmaking)

import { characterDB } from './data/character-data.js';
import { listenRoom, updateRoomData } from './network.js';
import { setState } from './lib/sceneManager.js';
import { getCharacterImage } from './asset-loader.js';

// --- State Global Draft ---
let currentDraftState = {
  // Data karakter
  allCharacters: Object.keys(characterDB), // 18 karakter
  availableCharacters: [],
  
  // State draft
  bannedCharacters: [],
  picksTeamA: [],
  picksTeamB: [],
  turn: 'A',
  timer: 30,
  phase: 'ban', // 'ban', 'pick'
  pickOrder: [], // Untuk snake draft
  
  // Room & Player info
  roomId: null,
  gameMode: 'solo', // 'solo', 'pvp_room', 'pvp_matchmaking'
  localPlayerRole: null, // 'A' atau 'B'
  localPlayerDid: null,
  
  // References
  unsubscribe: null,
  onDraftComplete: null,
};

let countdownInterval = null;
let isConfirmed = false; // Mencegah double-click

// --- Fungsi Utilitas ---
function resetDraftState() {
  clearInterval(countdownInterval);
  if (currentDraftState.unsubscribe) {
    currentDraftState.unsubscribe();
    currentDraftState.unsubscribe = null;
  }
  isConfirmed = false;
  currentDraftState = {
    ...currentDraftState,
    availableCharacters: [...Object.keys(characterDB)],
    bannedCharacters: [],
    picksTeamA: [],
    picksTeamB: [],
    turn: 'A',
    timer: 30,
    phase: 'ban',
    pickOrder: [],
    localPlayerRole: null,
    unsubscribe: null,
  };
}

// --- Fungsi Utama ---
/**
 * Memulai draft
 * @param {string} roomId - ID room Firebase
 * @param {string} playerDid - DID pemain lokal
 * @param {string} gameMode - Mode game: 'solo', 'pvp_room', 'pvp_matchmaking'
 * @param {Function} onDraftComplete - Callback: (picksTeamA, picksTeamB) => void
 */
export function startDraft(roomId, playerDid, gameMode = 'solo', onDraftComplete) {
  console.log(`🎯 Memulai Draft untuk room: ${roomId}, Mode: ${gameMode}`);
  resetDraftState();
  
  currentDraftState.roomId = roomId;
  currentDraftState.localPlayerDid = playerDid;
  currentDraftState.gameMode = gameMode;
  currentDraftState.onDraftComplete = onDraftComplete;

  // Untuk mode solo, langsung set role pemain sebagai A, BOT sebagai B
  if (gameMode === 'solo') {
    currentDraftState.localPlayerRole = 'A';
    console.log('🤖 Mode Solo: Player = Tim A, BOT = Tim B');
    // Dalam mode solo, BOT tidak ban, langsung pick
    // Server akan generate BOT picks di awal
  }

  // Mulai listener
  currentDraftState.unsubscribe = listenRoom(roomId, (roomData) => {
    if (roomData) {
      onRoomDataUpdate(roomData);
    } else {
      console.error("❌ Room tidak ditemukan.");
      resetDraftState();
      setState('lobby');
    }
  });

  // Tampilkan UI
  updateDraftUI();
  startTimer();
}

/**
 * Handler update dari Firebase
 */
function onRoomDataUpdate(roomData) {
  // Tentukan role pemain (untuk PvP)
  if (currentDraftState.localPlayerRole === null && 
      currentDraftState.gameMode !== 'solo' && 
      roomData.players) {
    const playerDids = Object.keys(roomData.players);
    const localIndex = playerDids.indexOf(currentDraftState.localPlayerDid);
    currentDraftState.localPlayerRole = localIndex === 0 ? 'A' : 'B';
    console.log(`👤 Role: Tim ${currentDraftState.localPlayerRole}`);
  }

  // Update state dari Firebase
  const draftData = roomData.draft || {};
  currentDraftState.bannedCharacters = draftData.bannedCharacters || [];
  currentDraftState.picksTeamA = draftData.picksTeamA || [];
  currentDraftState.picksTeamB = draftData.picksTeamB || [];
  currentDraftState.availableCharacters = currentDraftState.allCharacters.filter(
    k => !currentDraftState.bannedCharacters.includes(k) &&
         !currentDraftState.picksTeamA.includes(k) &&
         !currentDraftState.picksTeamB.includes(k)
  );

  currentDraftState.turn = draftData.turn || 'A';
  currentDraftState.phase = draftData.phase || 'ban';
  
  // Update timer dari server (sync)
  if (draftData.timer !== undefined) {
    currentDraftState.timer = draftData.timer;
  }

  // Inisialisasi pick order untuk snake draft
  if (currentDraftState.phase === 'pick' && currentDraftState.pickOrder.length === 0) {
    initializePickOrder();
  }

  // Update UI
  updateDraftUI();

  // Cek apakah draft selesai
  checkDraftCompletion();
}

/**
 * Inisialisasi urutan pick (snake draft)
 * A -> B -> B -> A -> A -> B -> B -> A -> A -> B -> B -> A
 */
function initializePickOrder() {
  const order = [];
  const roundTrips = 6; // 6 karakter per tim = 6 round trip
  for (let i = 0; i < roundTrips; i++) {
    if (i % 2 === 0) {
      order.push('A', 'B');
    } else {
      order.push('B', 'A');
    }
  }
  currentDraftState.pickOrder = order;
  console.log('🔄 Pick order:', order);
}

/**
 * Update UI Draft
 */
function updateDraftUI() {
  const root = document.getElementById('ui-root');
  if (!root) return;

  const isSolo = currentDraftState.gameMode === 'solo';
  const isMyTurn = currentDraftState.turn === currentDraftState.localPlayerRole;
  const phaseText = currentDraftState.phase === 'ban' ? 'BAN' : 'PICK';

  root.innerHTML = `
    <div class="draft-ui-container">
      <div class="draft-header">
        <h1>DRAFT - ${phaseText} PHASE</h1>
        <div class="timer">⏱️ <span id="timeLeft">${currentDraftState.timer}</span>s</div>
        <div class="turn-info">
          ${isSolo ? '🤖 Mode Solo' : `🎲 Giliran: Tim ${currentDraftState.turn}`}
          ${isSolo ? '' : `<br>👤 Kamu: Tim ${currentDraftState.localPlayerRole || '...'}`}
        </div>
      </div>

      <div class="draft-body">
        <!-- Banned Characters -->
        <div class="draft-section">
          <h3>🚫 Banned (${currentDraftState.bannedCharacters.length}/${isSolo ? 2 : 2})</h3>
          <div class="char-grid" id="bannedList"></div>
        </div>

        <!-- Picks -->
        <div class="draft-picks">
          <div class="draft-section">
            <h3>🔵 Tim A (${currentDraftState.picksTeamA.length}/6) ${isSolo ? '- Kamu' : ''}</h3>
            <div class="char-grid" id="picksA"></div>
          </div>
          <div class="draft-section">
            <h3>🔴 Tim B (${currentDraftState.picksTeamB.length}/6) ${isSolo ? '- BOT' : ''}</h3>
            <div class="char-grid" id="picksB"></div>
          </div>
        </div>

        <!-- Available Characters -->
        <div class="draft-section">
          <h3>📋 Karakter Tersedia (${currentDraftState.availableCharacters.length})</h3>
          <div class="char-grid-large" id="charList"></div>
        </div>
      </div>

      <div class="draft-status" id="statusLog">
        ${isMyTurn ? (phaseText === 'BAN' ? 'Pilih karakter untuk di-ban!' : 'Pilih karakter untuk timmu!') : 'Menunggu...'}
      </div>
    </div>
  `;

  // Render banned characters
  renderCharacterList('bannedList', currentDraftState.bannedCharacters, false);

  // Render picks
  renderCharacterList('picksA', currentDraftState.picksTeamA, false);
  renderCharacterList('picksB', currentDraftState.picksTeamB, false);

  // Render available characters (clickable jika giliran pemain)
  renderCharacterList('charList', currentDraftState.availableCharacters, isMyTurn);
}

/**
 * Render list karakter
 */
function renderCharacterList(containerId, charKeys, isClickable) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = '';

  if (charKeys.length === 0) {
    container.innerHTML = '<div class="empty-slot">Kosong</div>';
    return;
  }

  charKeys.forEach(key => {
    const char = characterDB[key];
    if (!char) return;

    const charDiv = document.createElement('div');
    charDiv.className = 'char-card' + (isClickable ? ' clickable' : '');
    charDiv.innerHTML = `
      <img src="./assets/images/${key.replace(/([A-Z])/g, '_$1').toLowerCase().substring(1)}.png" 
           alt="${char.name}" 
           onerror="this.src='./assets/images/placeholder.png'">
      <div class="char-name">${char.name}</div>
    `;

    if (isClickable) {
      charDiv.onclick = () => selectCharacter(key);
    }

    container.appendChild(charDiv);
  });
}

/**
 * Timer countdown
 */
function startTimer() {
  clearInterval(countdownInterval);
  updateTimerDisplay();

  countdownInterval = setInterval(() => {
    currentDraftState.timer--;
    updateTimerDisplay();

    if (currentDraftState.timer <= 0) {
      clearInterval(countdownInterval);
      console.log('⏰ Waktu habis!');
      
      // Auto-select random jika giliran pemain
      if (currentDraftState.turn === currentDraftState.localPlayerRole && 
          currentDraftState.availableCharacters.length > 0 && 
          !isConfirmed) {
        const randomChar = currentDraftState.availableCharacters[
          Math.floor(Math.random() * currentDraftState.availableCharacters.length)
        ];
        selectCharacter(randomChar);
      }
    }
  }, 1000);
}

function updateTimerDisplay() {
  const el = document.getElementById('timeLeft');
  if (el) el.textContent = currentDraftState.timer;
}

/**
 * Pilih karakter (ban/pick)
 */
async function selectCharacter(characterKey) {
  if (isConfirmed) return;
  
  if (currentDraftState.turn !== currentDraftState.localPlayerRole) {
    console.log('❌ Bukan giliranmu');
    return;
  }

  if (!currentDraftState.availableCharacters.includes(characterKey)) {
    console.log('❌ Karakter tidak tersedia');
    return;
  }

  isConfirmed = true;
  clearInterval(countdownInterval);

  console.log(`✅ Memilih ${characterKey} untuk ${currentDraftState.phase}`);

  try {
    const updateData = {};
    
    if (currentDraftState.phase === 'ban') {
      updateData[`draft/bannedCharacters`] = [...currentDraftState.bannedCharacters, characterKey];
      
      // Untuk solo mode, setelah player ban 2, langsung ke pick phase
      if (currentDraftState.gameMode === 'solo' && 
          currentDraftState.bannedCharacters.length + 1 >= 2) {
        updateData[`draft/phase`] = 'pick';
        updateData[`draft/timer`] = 60;
      }
    } else if (currentDraftState.phase === 'pick') {
      if (currentDraftState.turn === 'A') {
        updateData[`draft/picksTeamA`] = [...currentDraftState.picksTeamA, characterKey];
      } else {
        updateData[`draft/picksTeamB`] = [...currentDraftState.picksTeamB, characterKey];
      }
    }

    // Next turn
    const nextTurn = currentDraftState.turn === 'A' ? 'B' : 'A';
    updateData[`draft/turn`] = nextTurn;
    updateData[`draft/timer`] = currentDraftState.phase === 'ban' ? 30 : 60;

    await updateRoomData(currentDraftState.roomId, updateData);
    
    // Reset flag setelah berhasil
    setTimeout(() => { isConfirmed = false; }, 1000);

  } catch (error) {
    console.error('❌ Gagal update:', error);
    isConfirmed = false;
  }
}

/**
 * Cek apakah draft selesai
 */
function checkDraftCompletion() {
  const isSolo = currentDraftState.gameMode === 'solo';
  const totalBans = isSolo ? 2 : 2; // Solo: player ban 2, PvP: 1+1
  const totalPicks = 6; // 6 karakter per tim

  // Transisi ban -> pick
  if (currentDraftState.phase === 'ban' && 
      currentDraftState.bannedCharacters.length >= totalBans) {
    console.log('🏁 Fase Ban selesai');
    return;
  }

  // Draft selesai
  if (currentDraftState.phase === 'pick' &&
      currentDraftState.picksTeamA.length >= totalPicks &&
      currentDraftState.picksTeamB.length >= totalPicks) {
    
    console.log('🏆 Draft selesai!');
    clearInterval(countdownInterval);
    
    if (currentDraftState.unsubscribe) {
      currentDraftState.unsubscribe();
    }

    if (currentDraftState.onDraftComplete) {
      currentDraftState.onDraftComplete(
        [...currentDraftState.picksTeamA],
        [...currentDraftState.picksTeamB]
      );
    }

    resetDraftState();
  }
}

/**
 * Cleanup
 */
export function cleanupDraft() {
  resetDraftState();
  console.log('🧹 Draft dibersihkan');
}
