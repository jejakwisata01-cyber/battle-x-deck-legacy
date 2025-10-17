# BATTLE X DECK : LEGACY

Game strategi turn-based PvP berbasis web dengan sistem identitas terdesentralisasi (did:key) dan pertarungan deterministik.

## Fitur

- Sistem login tanpa server (did:key + PBKDF2 + AES-GCM)
- Mode PvP real-time
- Sistem draft & formasi
- Gain Power & Fortune Wheels/Card
- Sistem peringkat (Rank F ke A+)
- Tanpa level, tanpa item, tanpa pembelian dalam aplikasi

## Teknologi

- Vercel (Hosting & Functions)
- Firebase Realtime Database
- Kontra.js (Mesin 2D)
- Web Crypto API

## Deploy ke Vercel

1. Fork repositori ini.
2. Hubungkan ke Vercel.
3. Tambahkan secret `VERCEL_API_ROUTE_URL` untuk keep-alive.