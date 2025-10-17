// src/lib/auth.js
// NOTE: Client-side account management using deterministic PBKDF2 and AES-GCM encryption.
// This version simulates a unique identifier (did) using a hash of the derived seed.
// For production, replace with a proper did:key library generating real Ed25519 keys from the seed.
// This module implements the Zero-Knowledge architecture (Blueprint 2.2): all data encryption/decryption happens client-side.
// NOTE: Integrasi dengan UI login dari src/ui.js

const encoder = new TextEncoder();
const decoder = new TextDecoder();

// ✅ PBKDF2 for key derivation (Blueprint 2.1: Kode Akun ID sebagai salt, PIN sebagai password)
async function pbkdf2(password, salt, iterations = 200000, len = 32) {
  const pwKey = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits', 'deriveKey']);
  const keyMaterial = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations, hash: 'SHA-256' }, pwKey, len * 8);
  return new Uint8Array(keyMaterial);
}

// ✅ Simulate a unique identifier (did) by hashing the derived seed (Blueprint 2.1.A: ID Publik diturunkan dari kunci)
async function simulateDidKey(seed) {
  // Hash the raw seed bytes to create a deterministic identifier
  // Using SHA-256 to ensure consistent and secure hashing of the byte array
  const hashBuffer = await crypto.subtle.digest('SHA-256', seed);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  // Return a did:local identifier based on the hash (simulating did:key format)
  return `did:local:${hashHex}`;
}

// ✅ Derive keys from account code and PIN (Blueprint 2.1: Derivasi Kunci)
export async function deriveKeys(accountCode, pin) {
  const salt = `BXDLEGACY:${accountCode}`; // accountCode used as salt (Blueprint 2.1: Kode Akun ID sebagai salt)
  // Derive a master seed deterministically
  const seed = await pbkdf2(pin, salt, 200000, 32);

  // Simulate a unique identifier (did) by hashing the seed
  const did = await simulateDidKey(seed);

  // The derived seed is the master key for client-side encryption/decryption (Blueprint 2.2: AES-GCM)
  return { did, seed };
}

// ✅ Encrypt data using the derived seed key (Blueprint 2.2: Enkripsi Sisi Klien)
export async function encryptData(seed, plaintext) {
  const key = await crypto.subtle.importKey('raw', seed, 'AES-GCM', false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12)); // Generate a random IV for each encryption
  const ctBuffer = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(plaintext)));
  const ctArray = new Uint8Array(ctBuffer);
  // Combine IV and ciphertext for storage/transmission
  const combined = new Uint8Array(iv.length + ctArray.length);
  combined.set(iv, 0);
  combined.set(ctArray, iv.length);
  return btoa(String.fromCharCode(...combined)); // Encode as base64 string
}

// ✅ Decrypt data using the derived seed key (Blueprint 2.2: Enkripsi Sisi Klien)
export async function decryptData(seed, ciphertextB64) {
  const rawCombined = atob(ciphertextB64); // Decode from base64 string
  const rawArray = new Uint8Array(rawCombined.length);
  for (let i = 0; i < rawCombined.length; i++) {
    rawArray[i] = rawCombined.charCodeAt(i);
  }

  const iv = rawArray.slice(0, 12); // Extract the IV
  const ct = rawArray.slice(12);    // Extract the ciphertext

  const key = await crypto.subtle.importKey('raw', seed, 'AES-GCM', false, ['decrypt']);
  const ptBuffer = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return JSON.parse(decoder.decode(ptBuffer)); // Parse the decrypted JSON string
}

// --- Fungsi untuk UI Login dan State Management ---

// Fungsi untuk menginisialisasi otentikasi (menampilkan UI login)
export async function initAuth() {
  // Asumsikan UI login dibuat di sini atau di fungsi terpisah yang dipanggil
  // Karena UI login sudah ada di src/ui.js, kita bisa memanggil fungsi dari sana
  // atau membuat fungsi di sini untuk menampilkannya.
  // Untuk saat ini, kita hanya menyiapkan state global dan mengembalikan fungsi untuk UI.
  // Asumsikan playerDid dan seed akan disimpan di state global setelah login sukses.
  window._GAME_STATE = window._GAME_STATE || {};
  window._GAME_STATE.playerDid = null;
  window._GAME_STATE.playerSeed = null;
  window._GAME_STATE.isLoggedIn = false;

  // Fungsi ini akan dipanggil oleh UI Login (dari sceneManager.js misalnya)
  // untuk memproses login.
  window._GAME_STATE.processLogin = async (accountCode, pin) => {
    if (!accountCode || !pin) {
      throw new Error("Kode Akun dan PIN harus diisi.");
    }

    try {
      const { did, seed } = await deriveKeys(accountCode, pin);
      // Simpan did dan seed ke state global
      window._GAME_STATE.playerDid = did;
      window._GAME_STATE.playerSeed = seed;
      window._GAME_STATE.isLoggedIn = true;
      console.log("✅ Login berhasil. DID:", did);
      return { did, seed }; // Kembalikan untuk konfirmasi UI jika perlu
    } catch (err) {
      console.error("❌ Gagal login:", err);
      throw err; // Lempar kembali error agar UI bisa menangani
    }
  };

  // Fungsi ini bisa digunakan untuk cek status login
  window._GAME_STATE.checkLoginStatus = () => {
    return window._GAME_STATE.isLoggedIn && window._GAME_STATE.playerDid;
  };

  // Fungsi ini bisa digunakan untuk logout
  window._GAME_STATE.logout = () => {
    window._GAME_STATE.playerDid = null;
    window._GAME_STATE.playerSeed = null;
    window._GAME_STATE.isLoggedIn = false;
    console.log("🔒 Logout berhasil.");
  };

  console.log("🔐 Modul otentikasi siap.");
  // Tidak perlu menampilkan UI login di sini, biarkan sceneManager.js yang memanggil UI
  // return createLoginUI; // Jika ingin mengembalikan fungsi UI
}

// Fungsi untuk mendapatkan DID dan Seed yang sudah login (jika ada)
export function getStoredAuthData() {
  if (window._GAME_STATE && window._GAME_STATE.isLoggedIn) {
    return {
      did: window._GAME_STATE.playerDid,
      seed: window._GAME_STATE.playerSeed
    };
  }
  return null;
}