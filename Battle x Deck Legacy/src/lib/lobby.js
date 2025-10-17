// src/lib/lobby.js
import { setState } from './sceneManager.js';
import { createSeededRandom } from './utils.js';
import { startDraft } from './draft.js'; // Asumsi kamu punya file draft.js

// Fungsi untuk membuat UI Lobby
export function createLobbyUI() {
  const root = document.getElementById('ui-root');
  root.innerHTML = `
    <div class="ui-panel">
      <h1>Lobby</h1>
      <button id="matchmakingButton">Matchmaking PvP</button>
      <button id="soloButton">Mode Solo vs BOT</button>
      <button id="rankButton">Lihat Rank</button>
      <div id="statusLog">Pilih mode permainan.</div>
    </div>
  `;

  const log = (msg) => {
    document.getElementById('statusLog').textContent = msg;
  };

  document.getElementById('matchmakingButton').addEventListener('click', () => {
    log('🕹️ Mencari lawan...');
    // Panggil fungsi matchmaking
    startMatchmaking(log);
  });

  document.getElementById('soloButton').addEventListener('click', () => {
    log('🤖 Melawan BOT...');
    // Panggil fungsi vs BOT
    startSoloGame(log);
  });

  document.getElementById('rankButton').addEventListener('click', () => {
    log('🏆 Menampilkan rank...');
    // Panggil fungsi tampil rank
    showRankings(log);
  });

  console.log("🧩 Lobby UI created.");
  return { log };
}

// Fungsi untuk memulai matchmaking PvP
function startMatchmaking(log) {
  // Simulasi pencarian lawan (diganti dengan logika Firebase sebenarnya nanti)
  log('🔍 Mencari pemain lain...');
  setTimeout(() => {
    log('✅ Lawan ditemukan! Memasuki Draft...');
    // Di sini nanti panggil sceneManager untuk pindah ke draft
    // setState('draft');
    // startDraft('room_id_dummy', (picksA, picksB) => {
    //   setState('formation');
    //   startFormation('room_id_dummy', picksA, (formationA) => {
    //     startFormation('room_id_dummy', picksB, (formationB) => {
    //       setState('battle');
    //       startBattle(formationA, formationB);
    //     });
    //   });
    // });
  }, 3000);
}

// Fungsi untuk memulai mode solo vs BOT
function startSoloGame(log) {
  log('🤖 Menghadapi BOT...');
  // Panggil fungsi untuk mulai game solo (vs BOT)
  // Di sini kamu bisa panggil fungsi untuk membuat game vs BOT
  // dan langsung masuk ke draft (tanpa ban untuk BOT)
  // setState('draft');
  // startDraftVsBot(log);
}

// Fungsi untuk menampilkan ranking
function showRankings(log) {
  log('🏆 Mengambil data ranking...');
  // Panggil fungsi untuk menampilkan ranking
  // setState('rankings');
  // showRankingsUI();
}