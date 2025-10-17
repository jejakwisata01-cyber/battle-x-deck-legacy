// src/lib/rank-system.js
import { db } from './network.js'; // Impor instance db dari network.js (pastikan initFirebase dipanggil dulu)
import { ref, get, set, update } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

// Struktur Rank (dari Blueprint 5.1)
const rankThresholds = [
  { rank: 'F', points: 6 },
  { rank: 'E', points: 9 },
  { rank: 'D', points: 15 },
  { rank: 'C', points: 24 },
  { rank: 'B', points: 39 },
  { rank: 'B+', points: 56 },
  { rank: 'A', points: 90 },
  { rank: 'A+', points: Infinity } // Tidak ada batas poin untuk A+
];

// Fungsi untuk mendapatkan rank berdasarkan poin
export function getRankFromPoints(points) {
  for (const t of rankThresholds) {
    if (points < t.points) return t.rank;
  }
  return 'A+'; // Default untuk A+
}

// Fungsi untuk membaca poin dan rank pemain dari Firebase
export async function getPlayerRankData(did) {
  if (!db) throw new Error("Firebase database instance not available. Did you call initFirebase?");
  if (!did) throw new Error("DID is required for getPlayerRankData.");

  const playerRef = ref(db, `/players/${did}/rank`);
  const snapshot = await get(playerRef);
  if (snapshot.exists()) {
    const data = snapshot.val();
    return {
      points: data.points || 0,
      rank: data.rank || 'F',
      lastUpdated: data.lastUpdated || 0
    };
  } else {
    // Jika tidak ada data, kembalikan default (ini bisa disimpan oleh player-data.js saat pertama kali login)
    const initialData = { points: 0, rank: 'F', lastUpdated: Date.now() };
    return initialData;
  }
}

// Fungsi untuk memperbarui poin dan rank pemain setelah pertandingan PvP
// Fungsi ini bisa digunakan oleh player-data.js atau langsung oleh logika akhir pertandingan
export async function updatePlayerRank(did, result) {
  if (!db) throw new Error("Firebase database instance not available. Did you call initFirebase?");
  if (!did) throw new Error("DID is required for updatePlayerRank.");

  const playerRef = ref(db, `/players/${did}/rank`);
  const playerData = await getPlayerRankData(did);

  let newPoints = playerData.points;
  if (result === 'win') {
    newPoints += 1;
  } else if (result === 'loss') {
    newPoints = Math.max(0, newPoints - 1); // Tidak boleh minus
  }

  const newRank = getRankFromPoints(newPoints);

  // Update data rank di Firebase
  await update(playerRef, {
    points: newPoints,
    rank: newRank,
    lastUpdated: Date.now()
  });

  console.log(`📊 Rank ${did} diperbarui: ${playerData.rank}(${playerData.points}) -> ${newRank}(${newPoints})`);
  return { newPoints, newRank }; // Kembalikan nilai baru untuk UI
}

// Fungsi untuk memperbarui Hall of Fame PvP (dijalankan oleh server secara berkala atau dipicu setelah battle)
// Fungsi ini mengambil semua data pemain, mengurutkan berdasarkan poin, dan menyimpan top 100
export async function updateHallOfFame() {
  if (!db) throw new Error("Firebase database instance not available. Did you call initFirebase?");

  console.log("🔄 Memulai pembaruan Hall of Fame...");
  const playersRef = ref(db, '/players');
  const snapshot = await get(playersRef);

  if (!snapshot.exists()) {
    console.log("⚠️ Tidak ada data pemain untuk Hall of Fame.");
    return;
  }

  const allPlayers = snapshot.val();
  // Filter pemain yang memiliki data rank
  const pvpPlayers = Object.entries(allPlayers).filter(([_, data]) => data.rank && typeof data.rank.points === 'number');

  // Urutkan berdasarkan poin (tertinggi dulu), lalu ambil 100 teratas
  const top100 = pvpPlayers
    .sort((a, b) => b[1].rank.points - a[1].rank.points) // Urutkan descending
    .slice(0, 100)
    .map(([did, data]) => ({
      did,
      points: data.rank.points,
      rank: data.rank.rank
    }));

  // Simpan ke Hall of Fame di Firebase
  const hallRef = ref(db, '/hallOfFame/pvp');
  await set(hallRef, top100);

  console.log(`🏆 Hall of Fame PvP diperbarui. Top 100 disimpan.`, top100.slice(0, 5)); // Log 5 teratas sebagai contoh
}

// Fungsi opsional: Mendapatkan data Hall of Fame saat ini
export async function getHallOfFame() {
  if (!db) throw new Error("Firebase database instance not available. Did you call initFirebase?");

  const hallRef = ref(db, '/hallOfFame/pvp');
  const snapshot = await get(hallRef);
  return snapshot.val() || [];
}