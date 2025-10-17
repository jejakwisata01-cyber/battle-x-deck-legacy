// src/lib/asset-loader.js
// Manual Image Loader — kompatibel untuk Kontra.js modern

// Daftar semua path gambar karakter
// Catatan: Ekstensi file dan struktur folder bisa berubah, sesuaikan dengan kebutuhan.
// Misalnya, jika menggunakan webp: 'assets/images/amona_clarisa.webp'
// Atau jika karakter disimpan dalam subfolder: 'assets/images/characters/amona_clarisa.png'
const characterImagePaths = [
  'assets/images/amona_clarisa.png',
  'assets/images/aylena_holt.png',
  'assets/images/canaria.png',
  'assets/images/che_eanai.png',
  'assets/images/cimmy.png',
  'assets/images/edward_equillar.png',
  'assets/images/egga.png',
  'assets/images/fernando_bernald.png',
  'assets/images/hanna_kuroyami.png',
  'assets/images/lady_chyms.png',
  'assets/images/lee_gatz.png',
  'assets/images/mariadne_truden.png',
  'assets/images/miwanda_holt.png',
  'assets/images/mr_sparky.png',
  'assets/images/qufa.png',
  'assets/images/richard_washington.png',
  'assets/images/sae_bomi.png',
  'assets/images/zanis.png'
];

// Fungsi utama untuk memuat semua gambar karakter
// Kembalikan Promise yang resolve ke objek {imageName: ImageObject}
export async function loadCharacterAssets() {
  console.log('🧩 Memulai pemuatan aset gambar karakter...');

  // Gunakan Promise.all untuk memuat semua gambar secara paralel
  const imagePromises = characterImagePaths.map(path => loadImage(path));
  const loadedImageObjects = await Promise.all(imagePromises);

  // Buat objek untuk menyimpan gambar dengan key yang sesuai (nama file tanpa path/ekstensi)
  const loadedImages = {};
  loadedImageObjects.forEach((img, index) => {
    const path = characterImagePaths[index];
    // Ekstrak nama file dari path (misalnya 'assets/images/qufa.png' -> 'qufa')
    const imageName = path.split('/').pop().split('.')[0];
    loadedImages[imageName] = img;
  });

  console.log(`✅ ${Object.keys(loadedImages).length} gambar karakter berhasil dimuat.`);
  return loadedImages; // Kembalikan objek berisi semua gambar yang dimuat
}

// Fungsi pembantu: memuat satu gambar
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      console.log(`🖼️ ${src} berhasil dimuat.`);
      resolve(img); // Resolve dengan objek Image
    };
    img.onerror = () => reject(new Error(`❌ Gagal memuat gambar: ${src}`));
    img.src = src;
  });
}

// --- Fungsi tambahan opsional untuk aset lain ---
// Contoh: Memuat suara (akan membutuhkan audio manager)
// export async function loadSoundAssets() { ... }

// Contoh: Memuat font (biasanya dilakukan via CSS @font-face atau API lain)
// export async function loadFontAssets() { ... }