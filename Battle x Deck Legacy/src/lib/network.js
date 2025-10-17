// src/lib/network.js
// Firebase Modular SDK Integration (v9+)
// Perbaikan path impor untuk struktur src/lib/
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
// Perbaikan: Tambahkan 'get' dan 'update' ke impor
import { getDatabase, ref, push, set, onValue, off, remove, get, update } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";
// Perbaikan path impor untuk mengambil konfigurasi dari src/lib/
import { firebaseConfig } from './firebase-config.js';

let app;
let db;

export async function initFirebase(config = firebaseConfig) {
  if (!config) throw new Error("Firebase config required");

  if (!app) {
    app = initializeApp(config);
    db = getDatabase(app);
    console.log("✅ Firebase initialized successfully.");
  }

  return db;
}

// --- Bagian Baru: Sistem Room ---
export async function createPrivateRoom(playerDid) {
  if (!db) throw new Error("Firebase not initialized");

  const roomId = "room_" + Math.random().toString(36).substring(2, 10); // Lebih panjang untuk unik
  const roomRef = ref(db, `/gameRooms/${roomId}`);

  const initialRoomData = {
    players: { [playerDid]: { ready: false } }, // Pemain pembuat room
    state: "waiting_for_players", // Status room
    createdAt: Date.now(),
    maxPlayers: 2, // PvP
    // ... properti lain seperti draftState, battleState, dll. akan ditambahkan nanti
  };

  // Buat room di Firebase
  await set(roomRef, initialRoomData);

  // (Opsional) Simpan kode room ke indeks untuk pencarian cepat (jika diperlukan)
  // const roomCodeIndexRef = ref(db, `/roomCodes/${roomId}`);
  // await set(roomCodeIndexRef, true); // Atau data metadata ringan

  console.log(`🏠 Private room created: ${roomId} by ${playerDid}`);
  return roomId;
}

export async function joinRoom(roomId, playerDid) {
  if (!db) throw new Error("Firebase not initialized");

  const roomRef = ref(db, `/gameRooms/${roomId}`);
  const roomSnapshot = await get(roomRef);

  if (!roomSnapshot.exists()) {
    throw new Error("Room not found");
  }

  const roomData = roomSnapshot.val();

  if (Object.keys(roomData.players).length >= roomData.maxPlayers) {
    throw new Error("Room is full");
  }

  if (roomData.state !== "waiting_for_players") {
    throw new Error("Room is not accepting new players");
  }

  // Tambahkan pemain ke room
  const updatedPlayers = { ...roomData.players, [playerDid]: { ready: false } };
  await update(roomRef, { players: updatedPlayers });

  console.log(`👤 Player ${playerDid} joined room: ${roomId}`);
  return true;
}

export async function getRoomData(roomId) {
  if (!db) throw new Error("Firebase not initialized");

  const roomRef = ref(db, `/gameRooms/${roomId}`);
  const snapshot = await get(roomRef);
  return snapshot.val();
}

export async function updateRoomData(roomId, updates) {
  if (!db) throw new Error("Firebase not initialized");

  const roomRef = ref(db, `/gameRooms/${roomId}`);
  await update(roomRef, updates);
}
// --- Akhir Bagian Baru ---

export function listenRoom(roomId, cb) {
  if (!db) throw new Error("Firebase not initialized");

  const roomRef = ref(db, `/gameRooms/${roomId}`);
  const unsubscribe = onValue(roomRef, (snapshot) => {
    cb(snapshot.val());
  });

  console.log(`👂 Listening for updates in room: ${roomId}`);
  return () => off(roomRef, "value", unsubscribe);
}

export async function testConnection() {
  try {
    if (!db) await initFirebase();

    const testRef = ref(db, "test/connection");
    await set(testRef, {
      status: "connected",
      timestamp: Date.now(),
    });

    console.log("✅ Test data sent to Firebase!");
  } catch (err) {
    console.error("❌ Firebase test failed:", err);
  }
}

// --- Fungsi Tambahan (Opsional) ---

// Fungsi untuk mendapatkan daftar room aktif (jika diperlukan untuk lobby matchmaking)
export async function getActiveRooms() {
  if (!db) throw new Error("Firebase not initialized");

  const roomsRef = ref(db, '/gameRooms');
  const snapshot = await get(roomsRef);
  const rooms = snapshot.val() || {};

  // Filter room yang masih dalam state 'waiting_for_players' dan belum penuh
  const activeRooms = Object.keys(rooms).filter(roomId => {
    const room = rooms[roomId];
    return room.state === 'waiting_for_players' && Object.keys(room.players).length < room.maxPlayers;
  });

  return activeRooms;
}

// Fungsi untuk menandai room sebagai selesai (digunakan setelah battle)
export async function markRoomAsFinished(roomId) {
  if (!db) throw new Error("Firebase not initialized");

  const roomRef = ref(db, `/gameRooms/${roomId}`);
  await update(roomRef, { state: "finished", finishedAt: Date.now() });
  console.log(`🏁 Room ${roomId} marked as finished.`);
}