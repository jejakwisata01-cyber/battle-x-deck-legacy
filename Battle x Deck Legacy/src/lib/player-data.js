// src/lib/player-data.js
import { getDatabase, ref, get, set, update } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";
import { encryptData, decryptData, getStoredAuthData } from './auth.js'; // Impor dari src/lib/
import { db } from './network.js'; // Impor instance db dari network.js (pastikan initFirebase dipanggil dulu)

// Struktur data default pemain
const defaultPlayerData = {
  rank: { points: 0, rank: 'F', lastUpdated: 0 },
  deck: [],
  lastLogin: 0,
  // Tambahkan data lain seperti riwayat pertandingan jika diperlukan
};

// Fungsi untuk menyimpan data pemain ke Firebase (terenkripsi)
export async function savePlayerData(did, seed, data) {
  if (!db) throw new Error("Firebase database instance not available. Did you call initFirebase?");
  if (!did || !seed) throw new Error("DID and seed are required for saving player data.");

  const playerRef = ref(db, `/players/${did}`);
  const encryptedData = await encryptData(seed, data);
  await set(playerRef, { encryptedData });
  console.log(`🔒 Data pemain ${did} disimpan.`);
}

// Fungsi untuk memuat data pemain dari Firebase (didekripsi)
export async function loadPlayerData(did = null, seed = null) {
  if (!db) throw new Error("Firebase database instance not available. Did you call initFirebase?");

  // Jika did dan seed tidak diberikan, coba ambil dari state auth
  if (!did || !seed) {
    const authData = getStoredAuthData();
    if (!authData) {
      throw new Error("No authenticated user found and no DID/seed provided to loadPlayerData.");
    }
    did = authData.did;
    seed = authData.seed;
  }

  const playerRef = ref(db, `/players/${did}`);
  const snapshot = await get(playerRef);
  if (snapshot.exists()) {
    const { encryptedData } = snapshot.val();
    const data = await decryptData(seed, encryptedData);
    console.log(`🔓 Data pemain ${did} dimuat.`);
    return data;
  } else {
    // Jika tidak ada data, kembalikan data default dan simpan
    console.log(`🆕 Data pemain ${did} tidak ditemukan. Buat baru.`);
    await savePlayerData(did, seed, defaultPlayerData);
    return defaultPlayerData;
  }
}

// Fungsi untuk memperbarui rank pemain (menggunakan DID/Seed dari state auth jika tidak diberikan)
export async function updatePlayerRank(result, did = null, seed = null) {
  if (!did || !seed) {
    const authData = getStoredAuthData();
    if (!authData) {
      throw new Error("No authenticated user found and no DID/seed provided to updatePlayerRank.");
    }
    did = authData.did;
    seed = authData.seed;
  }

  const currentData = await loadPlayerData(did, seed);
  let newPoints = currentData.rank.points;
  if (result === 'win') {
    newPoints += 1;
  } else if (result === 'loss') {
    newPoints = Math.max(0, newPoints - 1); // Tidak boleh minus
  }

  const newRank = getRankFromPoints(newPoints);

  currentData.rank = { points: newPoints, rank: newRank, lastUpdated: Date.now() };
  await savePlayerData(did, seed, currentData);
  console.log(`📊 Rank ${did} diperbarui: ${newRank} (${newPoints} poin)`);
  return { newPoints, newRank }; // Kembalikan nilai baru untuk UI
}

// Fungsi untuk mendapatkan rank dari poin
function getRankFromPoints(points) {
  const thresholds = [
    { rank: 'F', points: 6 },
    { rank: 'E', points: 9 },
    { rank: 'D', points: 15 },
    { rank: 'C', points: 24 },
    { rank: 'B', points: 39 },
    { rank: 'B+', points: 56 },
    { rank: 'A', points: 90 },
    { rank: 'A+', points: Infinity }
  ];
  for (const t of thresholds) {
    if (points < t.points) return t.rank;
  }
  return 'A+'; // Default
}

// Fungsi untuk memperbarui deck favorit pemain (contoh tambahan)
export async function updateFavoriteDeck(deck, did = null, seed = null) {
  if (!did || !seed) {
    const authData = getStoredAuthData();
    if (!authData) {
      throw new Error("No authenticated user found and no DID/seed provided to updateFavoriteDeck.");
    }
    did = authData.did;
    seed = authData.seed;
  }

  const currentData = await loadPlayerData(did, seed);
  currentData.deck = deck; // Gantilah dengan logika yang sesuai struktur deck Anda
  await savePlayerData(did, seed, currentData);
  console.log(`📋 Deck favorit ${did} diperbarui.`);
}