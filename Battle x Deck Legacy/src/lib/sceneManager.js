// src/lib/sceneManager.js
// Impor fungsi UI dan modul lain
import { createLoginUI, createLobbyUI, createRoomUI, createBattleUI } from './ui.js'; // Perbaikan path impor
// --- Impor Fungsi untuk Setiap Fase Pra-Pertarungan ---
import { startDraft } from './draft.js'; // Perbaikan path impor
import { startFormation } from './formation.js'; // Perbaikan path impor
import { startFortune } from './fortune.js'; // Perbaikan path impor
import { startGainPower } from './gain-power.js'; // Perbaikan path impor
import { getStoredAuthData } from './auth.js'; // Perlu untuk mendapatkan role pemain

let currentState = 'login';
let currentParams = {}; // Untuk menyimpan parameter seperti roomId, picks, dll.
let stateHandlers = {};

export function setState(newState, params = {}) {
  console.log(`🎮 Meminta perubahan scene ke: ${newState}`, params);
  
  // Simpan parameter untuk state baru
  currentParams = params;

  if (stateHandlers[newState]) {
    const root = document.getElementById('ui-root'); // Perbaikan: panggil getElementById dengan ID
    if (root) {
        // Bersihkan UI root sebelum memuat scene baru
        root.innerHTML = '';
    } else {
        console.error("❌ Elemen dengan ID 'ui-root' tidak ditemukan di DOM.");
        // Pertimbangkan untuk menampilkan pesan error di UI atau menghentikan eksekusi
        return;
    }

    try {
        // Panggil handler untuk state baru, kirimkan parameter jika diperlukan
        switch (newState) {
            case 'draft':
                if (params.roomId) {
                    stateHandlers[newState](params.roomId);
                } else {
                    console.error("❌ Parameter 'roomId' diperlukan untuk state 'draft'.");
                }
                break;
            case 'formation':
                // Asumsikan params berisi: { roomId, playerRole, picksTeamLocal }
                if (params.roomId && params.playerRole && params.picksTeamLocal) {
                    stateHandlers[newState](params.roomId, params.playerRole, params.picksTeamLocal);
                } else {
                    console.error("❌ Parameter yang diperlukan untuk state 'formation' tidak lengkap:", params);
                }
                break;
            case 'fortune': // ✅ Tambahkan case untuk 'fortune'
                // Asumsikan params berisi: { roomId, playerRole, picksTeamLocal, finalFormationLocal }
                if (params.roomId && params.playerRole && params.picksTeamLocal) { // finalFormationLocal mungkin tidak diperlukan di sini
                    stateHandlers[newState](params.roomId, params.playerRole, params.picksTeamLocal, params.fortuneEffects); // Kirim juga fortuneEffects jika diperlukan, atau null jika belum ada
                } else {
                    console.error("❌ Parameter yang diperlukan untuk state 'fortune' tidak lengkap:", params);
                }
                break;
            case 'gainPower': // ✅ Tambahkan case untuk 'gainPower'
                // Asumsikan params berisi: { roomId, playerRole, picksTeamLocal, fortuneEffects }
                if (params.roomId && params.playerRole && params.picksTeamLocal && params.fortuneEffects) {
                    stateHandlers[newState](params.roomId, params.playerRole, params.picksTeamLocal, params.fortuneEffects);
                } else {
                    console.error("❌ Parameter yang diperlukan untuk state 'gainPower' tidak lengkap:", params);
                }
                break;
            case 'battle':
                // Asumsi battle menerima banyak parameter
                // Anda mungkin perlu menyesuaikan ini berdasarkan signature createBattleUI Anda
                // Di sini kita asumsikan createBattleUI menerima picksA, picksB, gainPowerAllocations, fortuneEffects
                stateHandlers[newState](
                    params.roomId,
                    params.picksTeamA, // Ganti nama parameter agar konsisten
                    params.picksTeamB, // Ganti nama parameter agar konsisten
                    params.gainPowerAllocations,
                    params.fortuneEffects
                );
                break;
            case 'room': // Jika Anda memiliki UI Room terpisah
                if (params.roomId) {
                    stateHandlers[newState](params.roomId);
                } else {
                    stateHandlers[newState](); // Panggil tanpa params jika tidak diperlukan
                }
                break;
            default:
                // Untuk state lain seperti 'login', 'lobby', panggil tanpa params
                stateHandlers[newState]();
        }
        
        currentState = newState;
        console.log(`✅ Scene berhasil diubah ke: ${newState}`);
    } catch (error) {
        console.error(`❌ Gagal mengubah scene ke '${newState}':`, error);
        // Opsional: Tampilkan pesan error di UI
        // root.innerHTML = `<div class="error">Gagal memuat scene: ${newState}. Silakan coba lagi.</div>`;
    }
  } else {
    console.warn(`⚠️ State handler untuk '${newState}' belum didefinisikan.`);
  }
}

export function registerState(name, handler) {
  stateHandlers[name] = handler;
}

// Inisialisasi state awal
export function initSceneManager() {
  console.log("🎛️ Menginisialisasi Scene Manager...");

  // --- Daftarkan State-State UI Dasar ---
  registerState('login', createLoginUI);
  registerState('lobby', createLobbyUI);
  // --- PERUBAHAN UTAMA: Daftarkan state 'room' ---
  registerState('room', createRoomUI); 
  // --- AKHIR PERUBAHAN UTAMA ---
  
  // --- Daftarkan State untuk Fase-Fase Pra-Pertarungan ---
  
  /**
   * State 'draft'
   * Handler ini memulai draft dan menunggu hasilnya.
   * Setelah selesai, ia beralih ke state 'formation'.
   */
  registerState('draft', (roomId) => {
      console.log(`🎯 Memulai fase Draft untuk room: ${roomId}`);
      
      // Dapatkan DID pemain lokal dari state auth
      const authData = getStoredAuthData();
      if (!authData) {
          console.error("❌ Tidak ada data otentikasi. Tidak bisa memulai draft.");
          setState('error', { message: "Anda harus login terlebih dahulu." });
          return;
      }
      const playerDid = authData.did;

      // ***PENTING***: Tentukan role pemain lokal (A atau B) berdasarkan urutan join room di Firebase
      // Untuk sementara, kita asumsikan role 'A' untuk pemain pertama dan 'B' untuk kedua.
      // Harus diimplementasikan dengan membaca data room.
      // Di sini, kita hanya bisa menentukan role setelah menerima data room di startDraft
      // Maka, kita buat placeholder dan biarkan startDraft menentukan role dan memanggil setState.
      // startDraft sekarang akan menerima playerDid dan menentukan role berdasarkan data room.
      // Callback dari startDraft akan menerima picks dan role.
      // Kita buat handler untuk callback ini di sini.
      const onDraftComplete = (picksTeamA, picksTeamB) => {
          console.log("🏁 Fase Draft selesai.", { picksTeamA, picksTeamB });
          
          // Di sini, kita harus tahu role pemain lokal untuk menentukan picks timnya
          // Asumsikan startDraft mengembalikan role juga, atau kita tahu role dari context sebelumnya
          // Kita asumsikan role 'A' untuk contoh ini
          const localPlayerRole = 'A'; // HARUS DITENTUKAN SECARA DINAMIS
          let picksTeamLocal;
          if (localPlayerRole === 'A') {
              picksTeamLocal = picksTeamA;
          } else { // localPlayerRole === 'B'
              picksTeamLocal = picksTeamB;
          }

          // Pindah ke state 'formation'
          setState('formation', {
              roomId: roomId,
              playerRole: localPlayerRole, // Kirim role pemain lokal
              picksTeamLocal: picksTeamLocal // Kirim picks tim lokal
          });
      };

      startDraft(
        roomId,
        playerDid, // Kirim playerDid
        onDraftComplete
      );
  });

  /**
   * State 'formation'
   * Handler ini memulai formasi dan menunggu hasilnya.
   * Setelah selesai, ia beralih ke state 'fortune'.
   */
  registerState('formation', (roomId, playerRole, picksTeamLocal) => {
      console.log(`🎯 Memulai fase Formasi untuk Tim ${playerRole} di room: ${roomId}`);
      
      const onFormationComplete = (finalFormationLocal) => {
          console.log("🏁 Fase Formasi selesai.", finalFormationLocal);
          
          // --- Integrasi ke Fortune Wheels & Card ---
          // Pindah ke state 'fortune' dengan data yang diperlukan
          setState('fortune', {
              roomId: roomId,
              playerRole: playerRole, // Kirim role pemain lokal
              picksTeamLocal: picksTeamLocal, // Kirim picks tim lokal
              // finalFormationLocal mungkin tidak perlu dikirim ke Fortune,
              // Fortune biasanya hanya bergantung pada picks dan random.
              // Kita kirimkan Fortune Effects yang akan dihasilkan nanti
          });
      };

      startFormation(
        roomId,
        playerRole,
        picksTeamLocal,
        onFormationComplete
      );
  });

  /**
   * State 'fortune'
   * Handler ini memulai Fortune Wheels & Card dan menunggu hasilnya.
   * Setelah selesai, ia beralih ke state 'gainPower'.
   */
  registerState('fortune', (roomId, playerRole, picksTeamLocal) => {
      console.log(`🎯 Memulai fase Fortune Wheels & Card untuk Tim ${playerRole} di room: ${roomId}`);
      
      // Di sini, kita juga perlu mengirim picks lawan (picksTeamOpponent) jika diperlukan
      // untuk logika Fortune (misalnya kartu yang mempengaruhi lawan).
      // Kita asumsikan startFortune hanya perlu picks tim lokal dan role.
      const onFortuneComplete = (fortuneEffects) => {
          console.log("🏁 Fase Fortune Wheels & Card selesai.", fortuneEffects);
          
          // --- Integrasi ke Gain Power ---
          // Pindah ke state 'gainPower' dengan data yang diperlukan
          setState('gainPower', {
              roomId: roomId,
              playerRole: playerRole, // Kirim role pemain lokal
              picksTeamLocal: picksTeamLocal, // Kirim picks tim lokal
              fortuneEffects: fortuneEffects // Kirim efek fortune
          });
      };

      startFortune(
        roomId,
        playerRole,
        picksTeamLocal, // Hanya kirim picks tim lokal ke Fortune
        {}, // Kirim fortuneEffects dummy dulu, akan diisi oleh startFortune
        onFortuneComplete
      );
  });

  /**
   * State 'gainPower'
   * Handler ini memulai alokasi Gain Power dan menunggu hasilnya.
   * Setelah selesai, ia beralih ke state 'battle'.
   */
  registerState('gainPower', (roomId, playerRole, picksTeamLocal, fortuneEffects) => {
      console.log(`🎯 Memulai fase Gain Power untuk Tim ${playerRole} di room: ${roomId}`);
      
      const onAllocationComplete = (gainPowerAllocations) => {
          console.log("🏁 Fase Gain Power selesai.", gainPowerAllocations);
          
          // --- Integrasi ke Battle ---
          // Kita perlu mendapatkan picks tim lawan dan alokasi GP lawan dari Firebase
          // atau dari state sebelumnya jika sudah disinkronkan.
          // Untuk sekarang, kita asumsikan kita mendapatkannya dari callback ini
          // atau dari pembacaan state Firebase secara langsung di dalam startBattle.
          // setState('battle', ...) akan memanggil createBattleUI
          setState('battle', {
              roomId: roomId,
              picksTeamA: playerRole === 'A' ? picksTeamLocal : [], // Placeholder - Ambil dari Firebase
              picksTeamB: playerRole === 'B' ? picksTeamLocal : [], // Placeholder - Ambil dari Firebase
              gainPowerAllocations: gainPowerAllocations, // Data sebenarnya dari Gain Power
              fortuneEffects: fortuneEffects // Data sebenarnya dari Fortune
              // picksTeamOpponentGP: ... // Ambil dari Firebase
              // picksTeamOpponentFortune: ... // Ambil dari Firebase
          });
      };

      startGainPower(
        roomId,
        playerRole,
        picksTeamLocal,
        fortuneEffects,
        onAllocationComplete
      );
  });

  // Daftarkan state battle
  registerState('battle', createBattleUI);

  // Daftarkan state error placeholder (opsional tapi berguna)
  registerState('error', (params = {}) => {
      const root = document.getElementById('ui-root');
      if (root) {
          root.innerHTML = `
            <div class="ui-panel error">
              <h1>❌ Terjadi Kesalahan</h1>
              <p>${params.message || 'Terjadi kesalahan yang tidak terduga.'}</p>
              <button onclick="location.reload()">Muat Ulang Halaman</button>
            </div>
          `;
      }
  });
  

  // --- Set State Awal ---
  console.log("🏁 Scene Manager diinisialisasi. Memulai scene 'login'.");
  setState('login');
}

// Fungsi untuk mendapatkan state saat ini
export function getCurrentState() {
  return currentState;
}

// Fungsi untuk mendapatkan parameter state saat ini
export function getCurrentParams() {
  return currentParams;
}