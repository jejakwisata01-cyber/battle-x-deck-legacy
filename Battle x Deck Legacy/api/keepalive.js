// api/keepalive.js
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Tambahkan delay kecil (opsional, untuk simulasi aktivitas)
  await new Promise(resolve => setTimeout(resolve, 10));

  res.status(200).json({ status: 'alive', timestamp: new Date().toISOString() });
}