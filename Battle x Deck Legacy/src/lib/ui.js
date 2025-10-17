// src/lib/ui.js
// Impor fungsi dan modul yang dibutuhkan
import { setState } from './sceneManager.js'; // ✅ Sesuai struktur: ./sceneManager.js
import { deriveKeys } from './auth.js'; // ✅ Sesuai struktur: ./auth.js (bukan ./lib/auth.js)
import { BattleEngine } from './battle-engine.js'; // ✅ Sesuai struktur: ./battle-engine.js (bukan ./lib/battle-engine.js)
// ✅ Sesuai struktur: ./network.js (bukan ./lib/network.js)
import { createPrivateRoom, joinRoom, getRoomData, updateRoomData, listenRoom } from './network.js';

// --- Login UI ---
export function createLoginUI() {
  const root = document.getElementById('ui-root');
  if (!root) {
    console.error("❌ Elemen UI root (id='ui-root') tidak ditemukan.");
    return;
  }

  root.innerHTML = `
    <div class="ui-panel">
      <h1>BATTLE X DECK : LEGACY</h1>
      <input type="text" id="accountCodeInput" placeholder="Kode Akun ID">
      <input type="password" id="pinInput" placeholder="PIN (6 digit)">
      <button id="loginButton">Login</button>
      <button id="createAccountButton">Buat Akun</button>
      <div id="statusLog">Masukkan Kode Akun dan PIN.</div>
    </div>
  `;

  const log = (msg) => {
    const statusLogElement = document.getElementById('statusLog');
    if (statusLogElement) statusLogElement.textContent = msg;
  };

  document.getElementById('loginButton').addEventListener('click', async () => {
    const code = document.getElementById('accountCodeInput').value;
    const pin = document.getElementById('pinInput').value;
    if (!code || !pin) {
      log('⚠️ Kode Akun dan PIN harus diisi.');
      return;
    }
    log('🔐 Memverifikasi identitas...');
    try {
      // Pastikan deriveKeys diimpor dengan benar dari auth.js
      const { did, seed } = await deriveKeys(code, pin);
      log('✅ Login berhasil. Memasuki lobby...');
      // Simpan did ke state global untuk digunakan di scene lain
      window._GAME_STATE = window._GAME_STATE || {};
      window._GAME_STATE.playerDid = did;
      // Pindah ke scene lobby
      setState('lobby');
    } catch (e) {
      log('❌ Login gagal: ' + e.message);
    }
  });

  document.getElementById('createAccountButton').addEventListener('click', () => {
    log('📝 Fitur pembuatan akun akan segera hadir.');
  });

  console.log("🧩 Login UI created.");
  return { log };
}

// --- Lobby UI ---
export function createLobbyUI() {
  const root = document.getElementById('ui-root');
  if (!root) {
    console.error("❌ Elemen UI root (id='ui-root') tidak ditemukan.");
    return;
  }

  root.innerHTML = `
    <div class="ui-panel">
      <h1>Lobby</h1>
      <button id="matchmakingButton">Matchmaking PvP Acak</button>
      <button id="createRoomButton">Buat Room PvP</button>
      <button id="joinRoomButton">Gabung Room PvP</button>
      <button id="soloButton">Mode Solo vs BOT</button>
      <button id="rankButton">Lihat Rank</button>
      <div id="statusLog">Pilih mode permainan.</div>
    </div>
  `;

  const log = (msg) => {
    const statusLogElement = document.getElementById('statusLog');
    if (statusLogElement) statusLogElement.textContent = msg;
  };

  document.getElementById('matchmakingButton').addEventListener('click', () => {
    log('🕹️ Mencari lawan secara acak...');
    // Panggil fungsi matchmaking (akan diimplementasikan nanti)
    // startMatchmaking();
  });

  document.getElementById('createRoomButton').addEventListener('click', async () => {
    log('🏠 Membuat room pribadi...');
    try {
      // Gunakan playerDid yang sebenarnya dari state global
      const playerDid = window._GAME_STATE?.playerDid;
      if (!playerDid) {
        log('❌ Gagal mendapatkan identitas pemain. Silakan login ulang.');
        return;
      }
      // Pastikan createPrivateRoom diimpor dengan benar dari network.js
      const roomId = await createPrivateRoom(playerDid);
      log(`✅ Room berhasil dibuat! Kode Room: ${roomId}`);
      // Pindah ke scene room dengan parameter roomId
      setState('room', { roomId });
    } catch (e) {
      log(`❌ Gagal membuat room: ${e.message}`);
    }
  });

  document.getElementById('joinRoomButton').addEventListener('click', () => {
    const roomId = prompt("Masukkan kode room:");
    if (roomId) {
      log(`🚪 Mencoba bergabung ke room: ${roomId}...`);
      // Gunakan playerDid yang sebenarnya dari state global
      const playerDid = window._GAME_STATE?.playerDid;
      if (!playerDid) {
        log('❌ Gagal mendapatkan identitas pemain. Silakan login ulang.');
        return;
      }
      // Pastikan joinRoom diimpor dengan benar dari network.js
      joinRoom(roomId, playerDid)
        .then(() => {
          log(`✅ Berhasil bergabung ke room: ${roomId}`);
          // Pindah ke scene room dengan parameter roomId
          setState('room', { roomId });
        })
        .catch(e => log(`❌ Gagal bergabung: ${e.message}`));
    }
  });

  document.getElementById('soloButton').addEventListener('click', () => {
    log('🤖 Melawan BOT...');
    // Panggil fungsi vs BOT
    // startSoloGame();
  });

  document.getElementById('rankButton').addEventListener('click', () => {
    log('🏆 Menampilkan rank...');
    // Panggil fungsi tampil rank
    // showRankings();
  });

  console.log("🧩 Lobby UI created.");
  return { log };
}

// --- Room UI ---
export function createRoomUI(roomId) {
  const root = document.getElementById('ui-root');
  if (!root) {
    console.error("❌ Elemen UI root (id='ui-root') tidak ditemukan.");
    return;
  }

  root.innerHTML = `
    <div class="ui-panel">
      <h1>Room: ${roomId}</h1>
      <div id="playerList">
        <!-- Daftar pemain akan ditampilkan di sini -->
      </div>
      <button id="readyButton">Siap</button>
      <button id="leaveRoomButton">Keluar Room</button>
      <div id="statusLog">Menunggu pemain lain...</div>
    </div>
  `;

  const log = (msg) => {
    const statusLogElement = document.getElementById('statusLog');
    if (statusLogElement) statusLogElement.textContent = msg;
  };

  function updatePlayerList(roomData) {
    const playerListDiv = document.getElementById('playerList');
    if (!playerListDiv) return;
    playerListDiv.innerHTML = '<h3>Pemain di Room:</h3>';
    // Perbaikan: roomData.players sekarang adalah objek { did: { ready: boolean }, ... }
    if (roomData && roomData.players) {
      for (const [did, info] of Object.entries(roomData.players)) {
        // Ekstrak bagian unik dari did untuk ditampilkan
        const displayName = did.length > 20 ? `${did.substring(0, 10)}...${did.substring(did.length - 10)}` : did;
        const playerDiv = document.createElement('div');
        playerDiv.textContent = `${displayName} - ${info.ready ? '✅ Siap' : '⏳ Belum Siap'}`;
        playerListDiv.appendChild(playerDiv);
      }
    }
  }

  // Pastikan listenRoom diimpor dengan benar dari network.js
  const unsubscribe = listenRoom(roomId, (data) => {
    if (data) {
      updatePlayerList(data);
      // Periksa apakah semua pemain siap untuk memulai draft
      // Perbaikan: logika ini perlu disesuaikan dengan struktur data room
      // Misalnya, kita bisa memeriksa data.state === "all_players_ready"
      // if (data.state === "all_players_ready") {
      //    log("Semua pemain siap! Memulai draft...");
      //    setState('draft', { roomId });
      // }
    } else {
      log("Room tidak ditemukan atau telah dibubarkan.");
      // Hentikan listener dan kembali ke lobby
      if (unsubscribe) unsubscribe();
      setState('lobby');
    }
  });

  document.getElementById('readyButton').addEventListener('click', async () => {
    log('Menandai diri sebagai siap...');
    // Gunakan playerDid yang sebenarnya dari state global
    const playerDid = window._GAME_STATE?.playerDid;
    if (!playerDid) {
      log('❌ Gagal mendapatkan identitas pemain. Silakan login ulang.');
      return;
    }
    try {
        // Pastikan updateRoomData diimpor dengan benar dari network.js
        await updateRoomData(roomId, {
            [`players/${playerDid}/ready`]: true
        });
        log('Status siap terkirim.');
    } catch (e) {
        log(`Gagal mengirim status siap: ${e.message}`);
    }
  });

  document.getElementById('leaveRoomButton').addEventListener('click', () => {
    log('Meninggalkan room...');
    // Hentikan listener sebelum keluar
    if (unsubscribe) unsubscribe();
    setState('lobby');
  });

  // Pastikan getRoomData diimpor dengan benar dari network.js
  getRoomData(roomId).then(data => {
    updatePlayerList(data);
  }).catch(e => {
    log(`Gagal mengambil data room: ${e.message}`);
    // Hentikan listener dan kembali ke lobby jika gagal
    if (unsubscribe) unsubscribe();
    setState('lobby');
  });

  console.log(`🧩 Room UI for ${roomId} created.`);
  return { log, unsubscribe };
}

// --- Battle UI (Terintegrasi dengan BattleEngine) ---
// CATATAN: Fungsi ini mungkin lebih tepat ditempatkan di src/lib/battle-ui.js
// dan diimpor di sini jika sceneManager memanggilnya dari sini.
// Untuk saat ini, kita biarkan di sini seperti yang Anda kirimkan.
export function createBattleUI(roomId, picksA, picksB, gainPowerAllocations, fortuneEffects) {
  const root = document.getElementById('ui-root');
  if (!root) {
    console.error("❌ Elemen UI root (id='ui-root') tidak ditemukan.");
    return;
  }

  root.innerHTML = `
    <div class="ui-panel">
      <h1>Pertarungan Sedang Berlangsung</h1>
      <div id="battleLog" style="max-height: 200px; overflow-y: auto; border: 1px solid #ccc; padding: 10px; margin-bottom: 10px;"></div>
      <div id="battleControls">
        <button id="pauseResumeButton">Pause</button>
        <button id="speedUpButton">Speed Up</button>
      </div>
      <div id="statusLog">Pertandingan sedang berlangsung...</div>
    </div>
  `;

  const logElement = document.getElementById('battleLog');
  const statusLogElement = document.getElementById('statusLog');

  if (!logElement || !statusLogElement) {
    console.error("❌ Elemen log atau status log tidak ditemukan di UI battle.");
    return;
  }

  const log = (msg) => {
    const logEntry = document.createElement('div');
    logEntry.textContent = msg;
    logElement.appendChild(logEntry);
    logElement.scrollTop = logElement.scrollHeight; // Auto-scroll
  };

  // Pastikan BattleEngine diimpor dengan benar dari battle-engine.js
  const battleEngine = new BattleEngine(picksA, picksB, Date.now(), fortuneEffects, gainPowerAllocations);
  log(`[Turn ${battleEngine.turn}] Pertarungan dimulai antara ${picksA.join(', ')} dan ${picksB.join(', ')}.`);

  let battleInterval;
  let isPaused = false;
  let battleSpeed = 2000; // ms per turn

  function runBattle() {
    if (isPaused || battleEngine.isFinished()) {
      if (battleEngine.isFinished()) {
        clearInterval(battleInterval);
        const winner = battleEngine.getWinner();
        log(`🏆 PERTARUNGAN SELESAI! Pemenang: ${winner}`);
        statusLogElement.textContent = `Pertandingan Selesai. Pemenang: ${winner}`;
        // setState('result', { roomId, winner }); // Akan diimplementasikan nanti
      }
      return;
    }

    battleEngine.nextTurn();
    battleEngine.battleLog.forEach(log);
    battleEngine.battleLog = []; // Kosongkan log engine setelah ditampilkan
  }

  battleInterval = setInterval(runBattle, battleSpeed);

  document.getElementById('pauseResumeButton').addEventListener('click', () => {
    isPaused = !isPaused;
    document.getElementById('pauseResumeButton').textContent = isPaused ? 'Resume' : 'Pause';
  });

  document.getElementById('speedUpButton').addEventListener('click', () => {
    if (battleSpeed > 200) {
      battleSpeed /= 2;
      clearInterval(battleInterval);
      battleInterval = setInterval(runBattle, battleSpeed);
    }
  });

  console.log("⚔️ Battle UI created and engine started.");
  return { log, battleInterval };
}

// --- Fungsi lainnya akan ditambahkan sesuai kebutuhan ---
// export function createDraftUI() { ... }
// export function createFormationUI() { ... }
// export function createRankingsUI() { ... }