// api/validate-battle.js
import { BattleEngine } from '../src/lib/battle-engine.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { roomId, gameSeed, reportedResult, playerDid } = req.body;

  // Di sini kamu bisa:
  // 1. Ambil state dari Firebase berdasarkan roomId
  // 2. Jalankan simulasi BattleEngine di server
  // 3. Bandingkan hasil simulasi dengan reportedResult
  // 4. Update Firebase jika valid

  // Contoh simulasi sederhana
  const teamA = ['qufa', 'cheEanai', 'zanis', 'mrSparky', 'edwardEquillar', 'richardWashington'];
  const teamB = ['ladyChyms', 'mariadneTruden', 'hannaKuroyami', 'canaria', 'miwandaHolt', 'amonaClarisa'];
  const engine = new BattleEngine(teamA, teamB, gameSeed, { power: { gain: 0 }, card: { effects: [] } });

  // Simulasikan hingga selesai
  while (!engine.isFinished()) {
    engine.nextTurn();
  }

  const simulatedResult = { winner: engine.getWinner() };

  if (JSON.stringify(simulatedResult) === JSON.stringify(reportedResult)) {
    res.status(200).json({ status: 'valid', message: 'Battle result accepted' });
  } else {
    res.status(400).json({ status: 'invalid', message: 'Battle result rejected' });
  }
}