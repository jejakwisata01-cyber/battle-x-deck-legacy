// src/lib/bot-logic.js
// Impor database karakter untuk mengakses statistik dan skill
import { characterDB } from './data/character-data.js'; // Perbaikan path impor

// --- Fungsi Draft dan Ban ---
/**
 * Memilih karakter untuk BOT selama fase draft (pemilihan).
 * @param {Array<string>} available - Array key karakter yang tersedia.
 * @param {Array<string>} picks - Array key karakter yang sudah dipilih oleh BOT.
 * @param {number} picksCount - Jumlah karakter yang perlu dipilih.
 * @returns {Array<string>} Array key karakter yang dipilih oleh BOT.
 */
export function botPickCharacter(available, picks, picksCount) {
  // Filter karakter yang belum dipilih
  const availableFiltered = available.filter(k => !picks.includes(k));

  // Jika tidak cukup karakter, ambil semua yang tersisa
  if (availableFiltered.length <= picksCount) {
    return availableFiltered;
  }

  // Strategi dasar: Pilih karakter secara acak dari yang tersisa
  // Untuk strategi yang lebih canggih, bisa dihitung nilai "kekuatan" karakter
  // berdasarkan stats atau skill dan memilih yang tertinggi/tertinggi sesuai kebutuhan tim.
  const shuffled = [...availableFiltered];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, picksCount);
}

/**
 * Memilih karakter untuk dibanned oleh BOT selama fase draft (pembuangan).
 * @param {Array<string>} available - Array key karakter yang tersedia untuk dibanned.
 * @returns {string} Key karakter yang akan dibanned oleh BOT.
 */
export function botBanCharacter(available) {
  // Strategi dasar: Pilih karakter acak untuk dibanned
  // Strategi canggih: Bisa mengevaluasi karakter dengan skill atau stats yang dianggap berbahaya
  // dan memilihnya untuk dibanned.
  if (available.length === 0) return null; // Tidak ada karakter untuk dibanned
  const shuffled = [...available];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled[0];
}

// --- Fungsi Formasi ---
/**
 * Mengatur formasi karakter untuk BOT.
 * @param {Array<string>} picks - Array key karakter yang dipilih oleh BOT.
 * @returns {Array<string>} Array key karakter dalam urutan formasi 3x2 [Baris1-Kiri, Tengah, Kanan, Baris2-Kiri, Tengah, Kanan].
 */
export function botSetFormation(picks) {
  // Strategi dasar: Acak formasi
  // Strategi canggih: Bisa menempatkan karakter dengan DEFENSE/HEALTH tinggi di barisan depan
  // dan karakter dengan ATTACK tinggi di barisan belakang.
  const shuffled = [...picks];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// --- Fungsi Alokasi Gain Power ---
/**
 * Mengalokasikan poin Gain Power untuk karakter BOT.
 * @param {string} characterKey - Key karakter yang akan dialokasikan poinnya.
 * @param {number} pointsToAllocate - Jumlah poin Gain Power yang tersedia untuk dialokasikan.
 * @returns {Object} Objek berisi alokasi { STR: num, VIT: num, ABI: num, DEX: num, SPELL_MASTERY: num }.
 */
export function botAllocateGainPower(characterKey, pointsToAllocate = 6) { // Gunakan DEFAULT_GAIN_POWER_POINTS dari gain-power.js jika tersedia
  const base = characterDB[characterKey];
  if (!base) {
    console.error(`❌ Karakter ${characterKey} tidak ditemukan di characterDB.`);
    return { STR: 0, VIT: 0, ABI: 0, DEX: 0, SPELL_MASTERY: 0 };
  }

  const stats = base.stats;
  let points = pointsToAllocate;
  const allocation = { STR: 0, VIT: 0, ABI: 0, DEX: 0, SPELL_MASTERY: 0 };

  // Strategi alokasi berdasarkan statistik dasar karakter
  // Tujuan: Meningkatkan kekuatan inti karakter
  while (points > 0) {
    // Tentukan stat mana yang paling "rendah" relatif terhadap stat lainnya
    // atau paling penting untuk tipe karakter (ini adalah strategi sederhana)
    // Misalnya, karakter dengan ATTACK tinggi mungkin fokus ke STR/DEX
    // karakter dengan HEALTH/DEFENSE tinggi mungkin fokus ke VIT/ABI
    // Kita bisa menggunakan rasio atau perbandingan langsung.

    // Contoh strategi sederhana: Fokus ke stat dengan nilai dasar tertinggi
    // Tapi kita hindari alokasi yang terlalu timpang, jadi kita coba seimbangkan sedikit.
    const currentRatios = {
      STR: (stats.ATTACK + allocation.STR * 4) / (stats.HEALTH + allocation.VIT * 0.03 * stats.HEALTH), // Hubungan ATK ke HEALTH
      VIT: (stats.HEALTH + allocation.VIT * 0.03 * stats.HEALTH) / (stats.DEFENSE + allocation.ABI * 0.01 * stats.DEFENSE), // Hubungan HEALTH ke DEFENSE
      ABI: (stats.DEFENSE + allocation.ABI * 0.01 * stats.DEFENSE) / (stats.HEALTH + allocation.VIT * 0.03 * stats.HEALTH), // Hubungan DEFENSE ke HEALTH
      DEX: (stats['Basic Attack Bonus (%)'] + allocation.DEX * 5) / (stats.PENETRATION + allocation.STR * 1), // Hubungan Bonus ke PEN
      SPELL_MASTERY: stats['SKILL BONUS (%)'] || 0 // Gunakan stat bonus skill jika ada
    };

    // Temukan stat dengan rasio terendah (kebutuhan terbesar untuk diseimbangkan) atau nilai tertinggi (penguatan kekuatan utama)
    // Kita bisa memilih untuk fokus ke kekuatan atau keseimbangan.
    // Contoh: Pilih stat dengan nilai tertinggi *dikalikan* dengan bobot untuk fokus, atau terendah untuk keseimbangan.
    // Untuk sekarang, fokus ke stat dengan nilai dasar tertinggi (serangan atau pertahanan).
    let bestStat = 'STR'; // Default
    let bestValue = (stats.ATTACK + allocation.STR * 4);
    if ((stats.HEALTH + allocation.VIT * 0.03 * stats.HEALTH) > bestValue) { bestStat = 'VIT'; bestValue = (stats.HEALTH + allocation.VIT * 0.03 * stats.HEALTH); }
    if ((stats.DEFENSE + allocation.ABI * 0.01 * stats.DEFENSE) > bestValue) { bestStat = 'ABI'; bestValue = (stats.DEFENSE + allocation.ABI * 0.01 * stats.DEFENSE); }
    if ((stats['Basic Attack Bonus (%)'] + allocation.DEX * 5) > bestValue) { bestStat = 'DEX'; bestValue = (stats['Basic Attack Bonus (%)'] + allocation.DEX * 5); }
    if (stats['SKILL BONUS (%)'] && (stats['SKILL BONUS (%)'] * 10) > bestValue) { bestStat = 'SPELL_MASTERY'; bestValue = (stats['SKILL BONUS (%)'] * 10); } // Asumsikan SPELL_MASTERY penting jika ada skill

    // Tambahkan poin ke stat terbaik
    allocation[bestStat]++;
    points--;
  }

  console.log(`🤖 BOT mengalokasikan Gain Power untuk ${base.name}:`, allocation);
  return allocation;
}

// --- Fungsi Tambahan (Opsional) ---
// Fungsi untuk menentukan target serangan BOT selama pertempuran
// export function botChooseAttackTarget(attacker, enemyTeam) { ... }
// Fungsi untuk menentukan skill aktif yang digunakan BOT
// export function botChooseActiveSkill(character, target) { ... }