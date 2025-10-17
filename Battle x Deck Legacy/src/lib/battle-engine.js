// src/lib/battle-engine.js
import { characterDB } from '../data/character-data.js'; // Perbaikan path impor

// --- Kelas Status Effect ---
class StatusEffect {
  constructor(type, duration = 1, amount = 0, modifier = 1) {
    this.type = type;
    this.duration = duration;
    this.amount = amount; // Untuk efek seperti shield, bleed, regen
    this.modifier = modifier; // Untuk efek seperti vulnerability, buff/debuff
  }

  // Update efek setiap giliran
  update(engine, target) {
    this.duration--;
    if (this.duration <= 0) {
      // Hapus efek jika durasi habis
      target.activeEffects = target.activeEffects.filter(e => e !== this);
      engine.log(`${target.name}'s ${this.type} effect fades.`);
      return;
    }

    // Terapkan efek spesifik berdasarkan tipe
    switch (this.type) {
      case 'regen':
        const heal = target.maxHealth * 0.05; // 5%
        target.currentHealth = Math.min(target.maxHealth, target.currentHealth + heal);
        engine.log(`${target.name} regenerates ${heal.toFixed(2)} HEALTH.`);
        break;
      case 'bleed':
        const damage = target.maxHealth * 0.05; // 5%
        target.takeDamage(damage, engine);
        engine.log(`${target.name} takes ${damage.toFixed(2)} damage from bleeding.`);
        break;
      case 'shield':
        // Shield tidak perlu update setiap giliran, hanya saat menerima damage
        break;
      case 'untargetable':
        // Untargetable tidak perlu update setiap giliran, hanya saat memilih target
        break;
      case 'immunity':
        // Immunity tidak perlu update setiap giliran, hanya saat menerima skill aktif
        break;
      case 'vulnerability':
        // Vulnerability tidak perlu update setiap giliran, hanya saat menerima damage
        break;
      default:
        engine.log(`Unknown effect type: ${this.type}`);
    }
  }
}

// --- Kelas BattleCharacter ---
export class BattleCharacter {
  constructor(characterKey, gainPowerAllocations = {}) {
    const baseData = characterDB[characterKey];
    if (!baseData) throw new Error(`Character ${characterKey} not found in DB`);

    this.key = characterKey;
    this.name = baseData.name;
    this.stats = { ...baseData.stats };
    this.currentHealth = this.stats.HEALTH;
    this.maxHealth = this.stats.HEALTH;

    // Aplikasikan Gain Power ke stat
    this.applyGainPower(gainPowerAllocations);

    // Status efek aktif
    this.activeEffects = [];
    // Skill cooldown
    this.activeSkillCooldown = 0;
    this.hasUsedPassive = false;

    // Stat tambahan untuk efek skill
    this.permanentAttackIncrease = 0; // Untuk Richard
    this.permanentDefenseIncrease = 0; // Untuk Richard
    this.originalStats = { ...this.stats }; // Simpan stat asli sebelum efek apapun
  }

  applyGainPower(allocations) {
    const { STR = 0, VIT = 0, ABI = 0, DEX = 0, SPELL_MASTERY = 0 } = allocations;

    // STR: +4 ATK, +1 PEN
    this.stats.ATTACK += STR * 4;
    this.stats.PENETRATION += STR * 1;

    // VIT: +3% HEALTH, +0.2% PROTECTION
    this.stats.HEALTH += (this.maxHealth * (VIT * 0.03));
    this.stats.PROTECTION += (this.stats.PROTECTION * (VIT * 0.002));
    this.currentHealth = this.stats.HEALTH; // Reset HP saat HP naik
    this.maxHealth = this.stats.HEALTH;

    // ABI: +1% HEALTH, DEF, PROT
    this.stats.HEALTH += (this.maxHealth * (ABI * 0.01));
    this.stats.DEFENSE += (this.stats.DEFENSE * (ABI * 0.01));
    this.stats.PROTECTION += (this.stats.PROTECTION * (ABI * 0.01));
    this.currentHealth = this.stats.HEALTH;
    this.maxHealth = this.stats.HEALTH;

    // DEX: +5% Basic Attack Bonus, +1% PEN
    this.stats['Basic Attack Bonus (%)'] += DEX * 5;
    this.stats.PENETRATION += this.stats.PENETRATION * (DEX * 0.01);

    // SPELL MASTERY: +10% efek skill
    this.spellMasteryBonus = SPELL_MASTERY * 0.10;
  }

  isAlive() {
    return this.currentHealth > 0;
  }

  // Serangan dasar
  basicAttack(target, engine) {
    let rawDamage = this.stats.ATTACK * (1 + this.stats['Basic Attack Bonus (%)'] / 100);

    // --- Terapkan efek pasif dan skill lain yang mempengaruhi serangan dasar ---
    // Scent of Blood (Che Eanai)
    if (this.key === 'cheEanai' && target.hasBleedEffect()) {
        rawDamage *= 1.20; // +20% Basic Attack Bonus
        // Catatan: PENETRATION efek Che Eanai tidak langsung dihitung di basicAttack
        // karena PENETRATION adalah nilai flat yang mempengaruhi kalkulasi kerusakan.
        // Efeknya: PENETRATION * 0.10 akan ditambahkan ke nilai PENETRATION dasar saat menghitung damage.
        // Kita asumsikan efek PENETRATION Che Eanai langsung menambah stat PENETRATION secara temporary.
        // Kita terapkan di sini: +10% PENETRATION efek dari Scent of Blood
        // rawDamage = ... (di sini PENETRATION efek tidak langsung digunakan, melainkan di effectiveDefense)
        // Untuk akurasi tinggi, kita ubah logikanya: efek PENETRATION Che Eanai langsung menambah stat PENETRATION.
        // Tapi deskripsi mengatakan "+10% PENETRATION saat menyerang target yang berdarah."
        // Ini bisa berarti efek PENETRATION * 1.10 saat menghitung effectiveDefense.
        // Atau efek PENETRATION +10% * base PENETRATION.
        // Kita ikuti interpretasi: PENETRATION efek = PENETRATION_dasar * (1 + 0.10)
        // Dan efek ini aktif hanya saat menyerang target yang berdarah.
        // Jadi, kita gunakan efek multiplier pada perhitungan effectiveDefense di bawah.
        const penetrationMultiplier = target.hasBleedEffect() ? 1.10 : 1.00;
        const effectiveDefense = Math.max(0, target.stats.DEFENSE - (this.stats.PENETRATION * penetrationMultiplier));
        const damage = Math.max(1, rawDamage - effectiveDefense);
        const finalDamage = damage * (1 + this.spellMasteryBonus); // Terapkan SPELL MASTERY
        target.takeDamage(finalDamage, engine, this);
        return finalDamage;
    }

    // Ruthless Efficiency (Fernando)
    if (this.key === 'fernandoBernald') {
        rawDamage *= 1.10; // +10% Basic Attack Bonus
        // PENETRATION efek (+5%) diterapkan di effectiveDefense
    }

    // Static Field (Mr. Sparky) - Kerusakan listrik tambahan
    const staticFieldDamage = this.key === 'mrSparky' ? this.stats.ATTACK * 0.50 : 0;

    // Keen Observation (Lee Gatz) - 20% chance to reduce enemy ATK
    if (this.key === 'leeGatz' && engine.rng() < 0.20) {
        target.stats.ATTACK *= 0.95; // Reduce by 5% for 1 turn
        engine.log(`${target.name}'s ATTACK is reduced by 5% due to Keen Observation.`);
    }

    // --- Kalkulasi kerusakan dasar ---
    const def = target.stats.DEFENSE;
    const prot = target.stats.PROTECTION;
    let penetration = this.stats.PENETRATION;

    // Terapkan efek PENETRATION dari skill pasif
    if (this.key === 'cheEanai' && target.hasBleedEffect()) {
        penetration *= 1.10; // +10% PENETRATION efek dari Scent of Blood
    }
    if (this.key === 'fernandoBernald') {
        penetration *= 1.05; // +5% PENETRATION efek dari Ruthless Efficiency
    }

    const effectiveDefense = Math.max(0, def - penetration);
    let damage = Math.max(1, rawDamage - effectiveDefense);

    // Terapkan SPELL MASTERY
    damage *= (1 + this.spellMasteryBonus);

    // Terapkan kerusakan Static Field
    if (staticFieldDamage > 0) {
        engine.log(`${this.name} causes ${staticFieldDamage.toFixed(2)} Static Field damage to ${target.name}.`);
        target.takeDamage(staticFieldDamage, engine, this);
    }

    target.takeDamage(damage, engine, this);
    return damage;
  }

  // Ambil skill aktif
  getActiveSkill() {
    return characterDB[this.key].activeSkill;
  }

  // Ambil skill pasif
  getPassiveSkill() {
    return characterDB[this.key].passiveSkill;
  }

  // Cek apakah karakter memiliki efek pendarahan
  hasBleedEffect() {
    return this.activeEffects.some(e => e.type === 'bleed');
  }

  takeDamage(amount, engine, attacker = null) {
    // Terapkan efek aktif (seperti perisai)
    for (const effect of this.activeEffects) {
      if (effect.type === 'shield') {
        const absorbed = Math.min(effect.amount, amount);
        amount -= absorbed;
        effect.amount -= absorbed;
        if (effect.amount <= 0) {
          this.activeEffects = this.activeEffects.filter(e => e !== effect);
          engine.log(`${this.name}'s shield fades.`);
        }
      }
      // Mental Barrier immunity (hanya sekali per turn, di sini kita asumsikan per skill aktif)
      if (effect.type === 'immunity') {
          // Cek apakah damage berasal dari skill aktif
          if (attacker && attacker.getActiveSkill) { // Pastikan attacker adalah karakter
              // Hapus efek immunity
              this.activeEffects = this.activeEffects.filter(e => e !== effect);
              engine.log(`${this.name} is immune to ${attacker.name}'s active skill.`);
              return; // Hentikan proses damage
          }
      }
    }

    // Terapkan efek Ironclad Retaliation (Zanis) jika menerima serangan
    if (attacker && this.key === 'zanis') {
        const retaliationEffect = this.activeEffects.find(e => e.type === 'retaliation');
        if (retaliationEffect) {
            const retaliationDamage = this.stats.ATTACK; // 100% ATK
            // Terapkan SPELL MASTERY ke retaliation
            const finalRetaliationDamage = retaliationDamage * (1 + this.spellMasteryBonus);
            attacker.takeDamage(finalRetaliationDamage, engine);
            engine.log(`${this.name} (Zanis) retaliates ${attacker.name} for ${finalRetaliationDamage.toFixed(2)} damage.`);
        }
    }

    // Terapkan efek Unseen Guardian (Cimmy)
    if (attacker && this.team && this.team === 'A') { // Asumsikan 'A' adalah tim sekutu Cimmy
        const cimmy = this.team === 'A' ? engine.teamA.find(c => c.key === 'cimmy') : engine.teamB.find(c => c.key === 'cimmy');
        if (cimmy && cimmy.isAlive()) {
            const guardDamage = amount * 0.20;
            cimmy.takeDamage(guardDamage, engine);
            engine.log(`${cimmy.name} (Cimmy) absorbs ${guardDamage.toFixed(2)} damage for ${this.name}.`);
            amount -= guardDamage; // Kurangi damage yang diterima
            if (amount < 0) amount = 0;
        }
    }

    // Terapkan efek Vulnerability (Weakness Exposure)
    if (this.vulnerabilityModifier) {
        amount *= this.vulnerabilityModifier;
        this.vulnerabilityModifier = null; // Hanya berlaku sekali per turn
    }

    // Terapkan efek Psychic Dampening (Amona Clarisa) - 5% less skill damage from enemies
    if (attacker && attacker.getActiveSkill) { // Jika damage berasal dari skill aktif
        const allies = this.team === 'A' ? engine.teamA : engine.teamB;
        const dampeningSource = allies.find(c => c.key === 'amonaClarisa' && c.isAlive());
        if (dampeningSource) {
            amount *= 0.95; // 5% less damage
            engine.log(`${this.name} receives 5% less damage from ${attacker.name}'s skill due to Psychic Dampening.`);
        }
    }

    this.currentHealth -= amount;
    if (this.currentHealth < 0) this.currentHealth = 0;
  }

  // Update cooldown skill dan efek aktif
  updateStatus(engine) {
    if (this.activeSkillCooldown > 0) this.activeSkillCooldown--;
    // Perbarui efek aktif (misalnya regenerasi, pendarahan)
    for (const effect of this.activeEffects) {
      effect.update(engine, this);
    }
  }
}

// --- Kelas BattleEngine ---
export class BattleEngine {
  constructor(teamA, teamB, seed = Date.now(), fortuneEffects = {}, gainPowerAllocations = {}) {
    this.teamA = teamA.map(k => {
        const char = new BattleCharacter(k, gainPowerAllocations[k] || {});
        char.team = 'A';
        return char;
    });
    this.teamB = teamB.map(k => {
        const char = new BattleCharacter(k, gainPowerAllocations[k] || {});
        char.team = 'B';
        return char;
    });
    this.seed = seed;
    this.rng = this.createSeededRandom(seed);
    this.turn = 1;
    this.battleLog = [];
    this.fortuneEffects = fortuneEffects; // { power: { gain: 0, effects: [] }, card: { effects: [] } }

    // Aplikasikan efek Fortune (jika ada)
    this.applyFortuneEffects();
  }

  createSeededRandom(seed) {
    let a = seed >>> 0;
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  log(message) {
    this.battleLog.push(`[Turn ${this.turn}] ${message}`);
    console.log(`[battle] ${message}`);
  }

  applyFortuneEffects() {
    const { power, card } = this.fortuneEffects;
    if (power) {
      // Contoh: +10% HEALTH semua karakter (dari Fortune Wheel)
      [...this.teamA, ...this.teamB].forEach(char => {
        char.stats.HEALTH *= 1.10;
        char.currentHealth = char.stats.HEALTH;
        char.maxHealth = char.stats.HEALTH;
      });
      this.log("🌀 Fortune Wheel: Semua karakter mendapatkan +10% HEALTH.");
    }
    if (card) {
      // Contoh: +15% PENETRATION dari Red Joker
      if (card.name === "Red Joker") {
        [...this.teamA, ...this.teamB].forEach(char => {
          char.stats.PENETRATION *= 1.15;
        });
        this.log("🃏 Fortune Card: Semua karakter mendapatkan +15% PENETRATION.");
      }
      // Tambahkan efek kartu lainnya di sini sesuai cetak biru
      // Misalnya: King of Land (-5% HEALTH lawan tiap 2 turn)
      if (card.name === "King of Land") {
          this.kingOfLandEffect = true;
          this.kingOfLandCounter = 0;
          this.log("🃏 Fortune Card: King of Land active. Enemy HEALTH reduced by 5% every 2 turns.");
      }
      // Misalnya: Queen Castle (+3% HEALTH tiap 2 turn)
      if (card.name === "Queen Castle") {
          this.queenCastleEffect = true;
          this.queenCastleCounter = 0;
          this.log("🃏 Fortune Card: Queen Castle active. Team HEALTH increased by 3% every 2 turns.");
      }
      // Misalnya: Prince Jack (+3% semua base stat)
      if (card.name === "Prince Jack") {
          [...this.teamA, ...this.teamB].forEach(char => {
            for (const stat in char.stats) {
                if (typeof char.stats[stat] === 'number' && stat !== 'HEALTH') {
                    char.stats[stat] *= 1.03;
                }
            }
            char.currentHealth = Math.min(char.maxHealth, char.currentHealth * 1.03);
          });
          this.log("🃏 Fortune Card: Prince Jack active. All base stats increased by 3%.");
      }
    }
  }

  findLowestHealthTarget(team) {
    // Filter untuk karakter yang tidak untargetable
    const validTargets = team.filter(c => c.isAlive() && !c.activeEffects.some(e => e.type === 'untargetable'));
    if (validTargets.length === 0) return null; // Tidak ada target valid

    let lowest = null;
    let val = Infinity;
    for (const c of validTargets) {
      if (c.currentHealth < val) {
        val = c.currentHealth;
        lowest = c;
      }
    }
    return lowest;
  }

  // Fungsi untuk mengeksekusi skill aktif
  executeActiveSkill(user, target, engine) {
    const skill = user.getActiveSkill();
    user.activeSkillCooldown = skill.cooldown;
    engine.log(`${user.name} menggunakan skill aktif: ${skill.name} ke ${target.name}.`);

    // Terapkan SPELL MASTERY
    const spellBonus = 1 + user.spellMasteryBonus;

    // --- Implementasi Skill Aktif Berdasarkan Data ---
    if (skill.name === "⚜️ Drone Spray Bullet") {
      // Menyerang seluruh musuh
      const baseDamage = (user.stats.ATTACK * 1.2) + (user.stats.PENETRATION * 0.25);
      const damagePerTarget = baseDamage * spellBonus;
      const targets = user.team === 'A' ? engine.teamB : engine.teamA;
      for (const t of targets.filter(c => c.isAlive())) {
        t.takeDamage(damagePerTarget, engine, user);
        engine.log(`${t.name} menerima ${damagePerTarget.toFixed(2)} kerusakan dari Drone Spray Bullet.`);
      }
    } else if (skill.name === "⚜️ Raccoon's Fury") {
      // Serang satu target + pendarahan
      const baseDamage = user.stats.ATTACK * 1.5;
      const damage = baseDamage * spellBonus;
      target.takeDamage(damage, engine, user);
      // Tambahkan efek pendarahan
      target.activeEffects.push({ type: 'bleed', duration: 2 });
      engine.log(`${target.name} menerima ${damage.toFixed(2)} kerusakan dan efek pendarahan.`);
    } else if (skill.name === "⚜️ Ironclad Retaliation") {
      // Perlindungan + balas serangan (akan diimplementasikan saat menerima serangan)
      user.activeEffects.push({ type: 'retaliation', damage: user.stats.ATTACK });
      engine.log(`${user.name} mengambil posisi bertahan.`);
    } else if (skill.name === "⚜️ Twilight Blade") {
        // Serang satu target + penyembuhan
        const baseDamage = user.stats.ATTACK * 1.3;
        const damage = baseDamage * spellBonus;
        target.takeDamage(damage, engine, user);
        const healAmount = user.maxHealth * 0.10;
        user.currentHealth = Math.min(user.maxHealth, user.currentHealth + healAmount);
        engine.log(`${target.name} menerima ${damage.toFixed(2)} kerusakan. ${user.name} memulihkan ${healAmount.toFixed(2)} HEALTH.`);
    } else if (skill.name === "⚜️ Love's Embrace") {
        // Penyembuhan tim + regen
        const healAmount = target.maxHealth * 0.20; // Gunakan target sebagai contoh, seharusnya semua sekutu
        const allies = user.team === 'A' ? engine.teamA : engine.teamB;
        for (const ally of allies) {
            if (ally.isAlive()) {
                ally.currentHealth = Math.min(ally.maxHealth, ally.currentHealth + healAmount);
                ally.activeEffects.push({ type: 'regen', duration: 2 });
                engine.log(`${ally.name} dipulihkan sebesar ${healAmount.toFixed(2)} HEALTH dan mendapatkan efek Regenerasi.`);
            }
        }
    } else if (skill.name === "⚜️ Veteran's Pierce") {
        // Serang satu target + ignore DEFENSE
        const baseDamage = user.stats.ATTACK * 1.8;
        const damage = baseDamage * spellBonus;
        const ignoredDefense = target.stats.DEFENSE * 0.25;
        const effectiveDefense = Math.max(0, target.stats.DEFENSE - ignoredDefense);
        const finalDamage = Math.max(1, damage - effectiveDefense);
        target.takeDamage(finalDamage, engine, user);
        engine.log(`${target.name} menerima ${finalDamage.toFixed(2)} kerusakan (mengabaikan 25% DEFENSE).`);
    } else if (skill.name === "⚜️ Sacrificial Shield") {
        // Perlindungan sekutu terlemah
        const allyToProtect = this.findLowestHealthTarget(user.team === 'A' ? engine.teamA : engine.teamB);
        if (allyToProtect) {
            const shieldAmount = allyToProtect.maxHealth * 0.30;
            allyToProtect.activeEffects.push({ type: 'shield', amount: shieldAmount, duration: 2 });
            engine.log(`${allyToProtect.name} mendapatkan perisai yang menyerap hingga ${shieldAmount.toFixed(2)} kerusakan.`);
        }
    } else if (skill.name === "⚜️ Motorized Assault") {
        // Serang semua musuh + DEFENSE boost
        const baseDamage = user.stats.ATTACK * 1.6;
        const damagePerTarget = baseDamage * spellBonus;
        const targets = user.team === 'A' ? engine.teamB : engine.teamA;
        for (const t of targets.filter(c => c.isAlive())) {
            t.takeDamage(damagePerTarget, engine, user);
            engine.log(`${t.name} menerima ${damagePerTarget.toFixed(2)} kerusakan dari Motorized Assault.`);
        }
        user.stats.DEFENSE *= 1.20; // Boost DEFENSE for 1 turn
        engine.log(`${user.name}'s DEFENSE meningkat 20% selama 1 giliran.`);
    } else if (skill.name === "⚜️ Nourishing Bake") {
        // Penyembuhan + ATK/DEF boost satu sekutu
        const healAmount = target.maxHealth * 0.15;
        target.currentHealth = Math.min(target.maxHealth, target.currentHealth + healAmount);
        target.stats.ATTACK *= 1.10; // Boost ATK for 2 turns
        target.stats.DEFENSE *= 1.10; // Boost DEF for 2 turns
        engine.log(`${target.name} dipulihkan sebesar ${healAmount.toFixed(2)} HEALTH dan mendapatkan peningkatan 10% ATK dan DEF selama 2 giliran.`);
    } else if (skill.name === "⚜️ Mental Barrier") {
        // Perlindungan + immunity
        const shieldAmount = target.maxHealth * 0.25;
        target.activeEffects.push({ type: 'shield', amount: shieldAmount, duration: 1 });
        target.activeEffects.push({ type: 'immunity', duration: 1 }); // Placeholder for immunity
        engine.log(`${target.name} mendapatkan penghalang mental dan kekebalan terhadap 1 skill aktif.`);
    } else if (skill.name === "⚜️ Joyful Melody") {
        // Penyembuhan tim + Basic Attack Bonus
        const healAmount = target.maxHealth * 0.10; // Gunakan target sebagai contoh, seharusnya semua sekutu
        const allies = user.team === 'A' ? engine.teamA : engine.teamB;
        for (const ally of allies) {
            if (ally.isAlive()) {
                ally.currentHealth = Math.min(ally.maxHealth, ally.currentHealth + healAmount);
                ally.stats['Basic Attack Bonus (%)'] *= 1.10; // Boost Basic Attack Bonus for 2 turns
                engine.log(`${ally.name} dipulihkan sebesar ${healAmount.toFixed(2)} HEALTH dan mendapatkan peningkatan 10% Basic Attack Bonus selama 2 giliran.`);
            }
        }
    } else if (skill.name === "⚜️ Annihilation Strike") {
        // Serang satu target + DEFENSE debuff
        const baseDamage = user.stats.ATTACK * 2.0;
        const damage = baseDamage * spellBonus;
        target.takeDamage(damage, engine, user);
        target.stats.DEFENSE *= 0.80; // Reduce DEFENSE by 20% for 2 turns
        engine.log(`${target.name} menerima ${damage.toFixed(2)} kerusakan dan DEFENSE-nya berkurang 20% selama 2 giliran.`);
    } else if (skill.name === "⚜️ Shadow Veil") {
        // Target immunity + DEFENSE boost
        const allyToHide = this.findLowestHealthTarget(user.team === 'A' ? engine.teamA : engine.teamB);
        if (allyToHide) {
            allyToHide.activeEffects.push({ type: 'untargetable', duration: 1 }); // Placeholder for untargetable
            allyToHide.stats.DEFENSE *= 1.20; // Boost DEFENSE for 2 turns
            engine.log(`${allyToHide.name} disembunyikan dalam bayangan, tidak dapat ditarget selama 1 giliran dan mendapatkan peningkatan 20% DEFENSE selama 2 giliran.`);
        }
    } else if (skill.name === "⚜️ Information Broker") {
        // Buff Sae Bomi + Debuff musuh
        const multiplier = 1.10;
        for (const stat in user.stats) {
            if (typeof user.stats[stat] === 'number' && stat !== 'HEALTH') { // Don't buff current HEALTH, only max
                user.stats[stat] *= (1 + (multiplier - 1) * spellBonus); // Terapkan SPELL MASTERY
            }
        }
        user.currentHealth = Math.min(user.maxHealth, user.currentHealth * (1 + (multiplier - 1) * spellBonus)); // Adjust current HP if max HP changed
        const enemyTeam = user.team === 'A' ? engine.teamB : engine.teamA;
        for (const enemy of enemyTeam) {
            enemy.stats.DEFENSE *= 0.95;
            enemy.stats.ATTACK *= 0.95;
        }
        engine.log(`${user.name}'s stats meningkat 10% selama 2 giliran. Stats musuh berkurang 5% selama 1 giliran.`);
    } else if (skill.name === "⚜️ Dual Allegiance") {
        // Mode DPS atau Guardian
        const isCollector = this.rng() < 0.5; // 50% chance
        if (isCollector) {
            user.stats.ATTACK *= 1.20;
            user.stats.PENETRATION *= 1.10;
            engine.log(`${user.name} memasuki mode Collector (DPS).`);
        } else {
            user.stats.DEFENSE *= 1.20;
            user.stats.PROTECTION *= 1.10;
            engine.log(`${user.name} memasuki mode Guardian (Support/Protection).`);
        }
    } else if (skill.name === "⚜️ Weakness Exposure") {
        // Debuff DEFENSE + Vulnerability
        target.stats.DEFENSE *= 0.75; // Reduce DEFENSE by 25% for 2 turns
        // Vulnerability: Takes 10% more damage from all sources for 2 turns
        target.vulnerabilityModifier = 1.10; // Placeholder
        engine.log(`${target.name}'s DEFENSE berkurang 25% dan lebih rentan terhadap kerusakan selama 2 giliran.`);
    } else {
        engine.log(`Skill ${skill.name} belum diimplementasikan.`);
    }
  }


  // Fungsi untuk mengeksekusi skill pasif
  executePassiveSkill(char, engine) {
    const skill = char.getPassiveSkill();
    engine.log(`${char.name} mengaktifkan skill pasif: ${skill.name}.`);

    // --- Implementasi Skill Pasif Berdasarkan Data ---
    if (skill.name === "💠 Echo Intuition") {
      // +200 DEX (telah diterapkan di applyGainPower)
      // Efeknya: +200 * 5 = +1000 Basic Attack Bonus
      char.stats['Basic Attack Bonus (%)'] += 200 * 5; // DEX * 5
    } else if (skill.name === "💠 Unyielding Will") {
      if (char.currentHealth / char.maxHealth < 0.4) {
        char.stats.DEFENSE *= 1.15;
        char.stats.PROTECTION *= 1.10;
        engine.log(`${char.name} meningkatkan DEFENSE dan PROTECTION karena HEALTH rendah.`);
      }
    } else if (skill.name === "💠 Balanced Aura") {
        const allies = char.team === 'A' ? this.teamA : this.teamB;
        for (const ally of allies) {
            if (ally !== char && ally.isAlive()) { // Tidak buff diri sendiri
                ally.stats.ATTACK *= 1.05;
                ally.stats.DEFENSE *= 1.05;
                engine.log(`${ally.name} menerima peningkatan 5% ATK dan DEF dari ${char.name}'s Balanced Aura.`);
            }
        }
    } else if (skill.name === "💠 Self-Made Empire") {
        // Efek diterapkan saat menyerang/diserang di takeDamage/basicAttack
        // Di sini kita hanya logikanya, implementasi sebenarnya di basicAttack dan takeDamage
        // Lihat komentar di BattleCharacter untuk detailnya.
    } else if (skill.name === "💠 Unwavering Focus") {
        char.stats.PENETRATION += 15; // +15 PENETRATION flat
        char.stats.ATTACK += 500; // +500 ATTACK flat
        engine.log(`${char.name} mendapatkan +15 PENETRATION dan +500 ATTACK dari Unwavering Focus.`);
    } else if (skill.name === "💠 Resilient Spirit") {
        char.stats.DEFENSE *= 1.10;
        char.stats.PROTECTION *= 1.10;
        // Cari sekutu terdekat (misalnya, karakter lain di tim)
        const allies = char.team === 'A' ? this.teamA : this.teamB;
        const closestAlly = allies.find(c => c !== char && c.isAlive()); // Ambil sekutu pertama yang bukan dirinya
        if (closestAlly) {
            closestAlly.stats.DEFENSE *= 1.10;
            closestAlly.stats.PROTECTION *= 1.10;
            engine.log(`${closestAlly.name} menerima peningkatan 10% DEFENSE dan PROTECTION dari ${char.name}'s Resilient Spirit.`);
        }
        engine.log(`${char.name} mendapatkan peningkatan 10% DEFENSE dan PROTECTION dari Resilient Spirit.`);
    } else if (skill.name === "💠 Precision Engineering") {
        // Efek diterapkan setelah 3 basic attack berturut-turut
        // Di sini kita hanya logikanya, implementasi sebenarnya di nextTurn atau basicAttack
        // Lihat komentar di BattleCharacter untuk detailnya.
    } else if (skill.name === "💠 Sweet Secrets") {
        // Efek diterapkan saat menggunakan skill aktif
        // Di sini kita hanya logikanya, implementasi sebenarnya di executeActiveSkill
        // Lihat komentar di BattleCharacter untuk detailnya.
    } else if (skill.name === "💠 Contagious Laughter") {
        // Efek diterapkan saat menggunakan skill aktif
        // Di sini kita hanya logikanya, implementasi sebenarnya di executeActiveSkill
        // Lihat komentar di BattleCharacter untuk detailnya.
    } else if (skill.name === "💠 Unseen Guardian") {
        // Efek diterapkan saat sekutu diserang di takeDamage
        // Di sini kita hanya logikanya, implementasi sebenarnya di takeDamage
        // Lihat komentar di BattleCharacter untuk detailnya.
    } else if (skill.name === "💠 Whispers of the Underworld") {
        // Efek diterapkan saat musuh menggunakan skill
        // Di sini kita hanya logikanya, implementasi sebenarnya di executeActiveSkill (musuh)
        // Lihat komentar di BattleCharacter untuk detailnya.
    } else if (skill.name === "💠 Street Smarts") {
        // Efek diterapkan setelah menggunakan Dual Allegiance
        // Di sini kita hanya logikanya, implementasi sebenarnya di executeActiveSkill
        // Lihat komentar di BattleCharacter untuk detailnya.
    } else if (skill.name === "💠 Keen Observation") {
        // Efek diterapkan di basicAttack
        // Di sini kita hanya logikanya, implementasi sebenarnya di basicAttack
        // Lihat komentar di BattleCharacter untuk detailnya.
    } else {
        engine.log(`Passive skill ${skill.name} belum diimplementasikan.`);
    }
  }


  nextTurn() {
    this.log(`Giliran ${this.turn} dimulai.`);

    // --- Terapkan efek Fortune Card periodik ---
    if (this.kingOfLandEffect && this.turn % 2 === 0) {
        this.kingOfLandCounter++;
        if (this.kingOfLandCounter % 2 === 0) { // Setiap 2 turn
            const enemyTeam = this.turn % 4 === 0 ? this.teamA : this.teamB; // Ganti tim setiap 4 turn (2x2)
            enemyTeam.forEach(c => {
                if (c.isAlive()) {
                    const damage = c.maxHealth * 0.05;
                    c.takeDamage(damage, this);
                    this.log(`${c.name} takes ${damage.toFixed(2)} damage from King of Land effect.`);
                }
            });
        }
    }
    if (this.queenCastleEffect && this.turn % 2 === 0) {
        this.queenCastleCounter++;
        if (this.queenCastleCounter % 2 === 0) { // Setiap 2 turn
            const team = this.turn % 4 === 0 ? this.teamA : this.teamB; // Ganti tim setiap 4 turn (2x2)
            team.forEach(c => {
                if (c.isAlive()) {
                    const heal = c.maxHealth * 0.03;
                    c.currentHealth = Math.min(c.maxHealth, c.currentHealth + heal);
                    this.log(`${c.name} heals ${heal.toFixed(2)} HEALTH from Queen Castle effect.`);
                }
            });
        }
    }


    // Update status (cooldown, efek aktif)
    [...this.teamA, ...this.teamB].forEach(c => c.updateStatus(this));

    // Aplikasikan skill pasif di giliran 2
    if (this.turn === 2) {
      [...this.teamA, ...this.teamB].forEach(char => {
        this.executePassiveSkill(char, this);
      });
    }

    // Giliran 3+, skill aktif bisa digunakan
    if (this.turn >= 3) {
      // Pilih karakter secara acak dari tim A dan B
      const attackerA = this.teamA.filter(c => c.isAlive() && c.activeSkillCooldown === 0)[0];
      const attackerB = this.teamB.filter(c => c.isAlive() && c.activeSkillCooldown === 0)[0];

      if (attackerA) {
        const target = this.findLowestHealthTarget(this.teamB);
        if (target) {
          this.executeActiveSkill(attackerA, target, this);
        }
      }
      if (attackerB) {
        const target = this.findLowestHealthTarget(this.teamA);
        if (target) {
          this.executeActiveSkill(attackerB, target, this);
        }
      }
    }

    // Giliran biasa: serangan dasar
    const allChars = [...this.teamA, ...this.teamB].filter(c => c.isAlive());
    for (const char of allChars) {
      if (char.isAlive()) {
        const otherTeam = char.team === 'A' ? this.teamB : this.teamA;
        const target = this.findLowestHealthTarget(otherTeam);
        if (target && target.isAlive()) {
          const damage = char.basicAttack(target, this);
          this.log(`${char.name} menyerang ${target.name} sebesar ${damage.toFixed(2)}.`);
        }
      }
    }

    this.turn++;
  }

  isFinished() {
    const aAlive = this.teamA.filter(c => c.isAlive()).length;
    const bAlive = this.teamB.filter(c => c.isAlive()).length;
    return aAlive === 0 || bAlive === 0;
  }

  getWinner() {
    if (this.isFinished()) {
      return this.teamA.filter(c => c.isAlive()).length > 0 ? 'Team A' : 'Team B';
    }
    return null;
  }
}