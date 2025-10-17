// src/lib/utils.js

// 1. RNG Deterministik (dari battle-engine)
export function createSeededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 2. Fungsi Hash Sederhana (untuk ID unik)
export function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Konversi ke 32-bit integer
  }
  return hash >>> 0; // Konversi ke unsigned 32-bit
}

// 3. Format Waktu (untuk log)
export function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// 4. Format Angka Besar (untuk UI)
export function formatNumber(num) {
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M';
  if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K';
  return num.toString();
}

// 5. Validasi Input (Kode Akun, PIN)
export function validateAccountCode(code) {
  // Contoh: Kode harus 8 karakter, huruf besar/kecil, angka, simbol
  const regex = /^[A-Za-z0-9!@#$%^&*(),.?":{}|<>~`[\]\\;'_+=/-]{8,}$/;
  return regex.test(code);
}

export function validatePin(pin) {
  // PIN harus 6 digit
  const regex = /^\d{6}$/;
  return regex.test(pin);
}

// 6. Konversi Poin ke Rank (dari rank-system)
export function getRankFromPoints(points) {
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

// 7. Fungsi untuk mengacak array (untuk draft acak, dll)
export function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 8. Fungsi untuk membuat ID unik sederhana
export function generateId(prefix = '') {
  return prefix + Math.random().toString(36).substring(2, 10);
}

// 9. Fungsi untuk mengecek apakah string adalah UUID (untuk roomId)
export function isUUID(str) {
  const regex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return regex.test(str);
}

// 10. Fungsi untuk menghitung durasi dalam milidetik
export function measureTime(fn) {
  const start = performance.now();
  fn();
  const end = performance.now();
  return end - start;
}