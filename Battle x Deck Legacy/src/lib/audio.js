// src/lib/audio.js

// Manajer audio sederhana
class AudioManager {
  constructor() {
    this.sounds = {}; // Penyimpanan buffer suara: { key: AudioBuffer }
    this.music = null; // Penyimpanan buffer musik: { key: string, buffer: AudioBuffer }
    this.currentMusicSource = null; // Referensi ke source node musik yang sedang diputar
    this.masterVolume = 1.0;
    this.isMuted = false;
    this.audioContext = null;
    this.initAudioContext();
  }

  // Inisialisasi Web Audio API
  initAudioContext() {
    try {
      // Coba inisialisasi AudioContext
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      console.log('🔊 Audio context initialized.');
    } catch (e) {
      // Jika tidak didukung, fitur audio akan dinonaktifkan
      console.warn('⚠️ Web Audio API not supported in this browser.');
      this.audioContext = null; // Pastikan audioContext tetap null
    }
  }

  // Load suara dari URL (akan disimpan sebagai buffer)
  async loadSound(key, url) {
    // Pastikan AudioContext tersedia
    if (!this.audioContext) {
        console.warn(`⚠️ Cannot load sound '${key}': AudioContext not available.`);
        return;
    }

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
      this.sounds[key] = audioBuffer;
      console.log(`🎵 Sound '${key}' loaded.`);
    } catch (e) {
      console.error(`❌ Failed to load sound '${key}' from ${url}:`, e);
    }
  }

  // Load musik dari URL (akan disimpan sebagai buffer)
  async loadMusic(key, url) {
    // Pastikan AudioContext tersedia
    if (!this.audioContext) {
        console.warn(`⚠️ Cannot load music '${key}': AudioContext not available.`);
        return;
    }

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
      this.music = { key, buffer: audioBuffer };
      console.log(`🎶 Music '${key}' loaded.`);
    } catch (e) {
      console.error(`❌ Failed to load music '${key}' from ${url}:`, e);
    }
  }

  // Putar suara efek
  playSound(key) {
    // Cek kondisi: muted, audio context, atau suara tidak ditemukan
    if (this.isMuted || !this.audioContext || !this.sounds[key]) {
        // console.log(`🔇 Sound '${key}' skipped (muted, no context, or not loaded).`); // Opsional: log jika ingin tahu
        return;
    }

    try {
      const source = this.audioContext.createBufferSource();
      source.buffer = this.sounds[key];
      // Koneksikan ke destination (speaker)
      source.connect(this.audioContext.destination);
      source.start();
      // Source otomatis dibuang setelah selesai diputar
    } catch (e) {
        console.error(`❌ Error playing sound '${key}':`, e);
    }
  }

  // Putar musik (loop)
  playMusic(key, loop = true) {
    // Cek kondisi: muted, audio context, atau musik tidak ditemukan
    if (this.isMuted || !this.audioContext || !this.music || this.music.key !== key) {
        // console.log(`🔇 Music '${key}' skipped (muted, no context, or not loaded/selected).`); // Opsional: log
        return;
    }

    // Hentikan musik sebelumnya jika ada dan sedang diputar
    if (this.currentMusicSource) {
      this.currentMusicSource.stop(); // Stop segera
      this.currentMusicSource = null; // Hapus referensi
    }

    try {
      const source = this.audioContext.createBufferSource();
      source.buffer = this.music.buffer;
      source.loop = loop;
      // Koneksikan ke destination (speaker)
      source.connect(this.audioContext.destination);
      source.start();
      // Simpan referensi agar bisa dihentikan nanti
      this.currentMusicSource = source;
      console.log(`▶️ Playing music: ${key}`);
    } catch (e) {
        console.error(`❌ Error playing music '${key}':`, e);
    }
  }

  // Hentikan musik
  stopMusic() {
    if (this.currentMusicSource) {
      this.currentMusicSource.stop(); // Stop segera
      this.currentMusicSource = null; // Hapus referensi
      console.log('⏹️ Music stopped.');
    }
  }

  // Set volume master (akan mempengaruhi semua output)
  // Catatan: Untuk kontrol volume lebih lanjut, bisa ditambahkan GainNode
  setVolume(volume) {
    // Batasi volume antara 0.0 dan 1.0
    this.masterVolume = Math.max(0, Math.min(1, volume));
    console.log(`🔊 Master volume set to: ${this.masterVolume}`);
    // Jika GainNode digunakan, atur gain di sana
  }

  // Toggle mute
  toggleMute() {
    this.isMuted = !this.isMuted;
    console.log(this.isMuted ? '🔇 Muted' : '🔊 Unmuted');
  }
}

// Inisialisasi global AudioManager
export const audioManager = new AudioManager();

// Fungsi helper untuk memutar suara berdasarkan event
// Kamu bisa memperluas mapping ini sesuai kebutuhan game
export function playSFX(event) {
  // Contoh event: 'attack', 'skill', 'pick', 'win', 'lose'
  const sfxMap = {
    attack: 'sfx_attack',      // Ganti dengan key yang sesuai saat memuat suara
    skill: 'sfx_skill',        // Ganti dengan key yang sesuai saat memuat suara
    pick: 'sfx_pick',          // Ganti dengan key yang sesuai saat memuat suara
    win: 'sfx_win',            // Ganti dengan key yang sesuai saat memuat suara
    lose: 'sfx_lose',          // Ganti dengan key yang sesuai saat memuat suara
    // Tambahkan event lain sesuai kebutuhan
  };
  const key = sfxMap[event];
  if (key) {
    audioManager.playSound(key);
  } else {
    console.warn(`⚠️ No SFX mapping found for event: ${event}`);
  }
}

// Fungsi helper untuk memutar musik
export function playMusic(track, loop = true) {
  audioManager.playMusic(track, loop);
}

// Fungsi helper untuk menghentikan musik
export function stopMusic() {
  audioManager.stopMusic();
}

// Fungsi helper untuk mengatur volume
export function setVolume(volume) {
  audioManager.setVolume(volume);
}

// Fungsi helper untuk toggle mute
export function toggleMute() {
  audioManager.toggleMute();
}