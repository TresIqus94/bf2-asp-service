import { NextResponse } from 'next/server';

const MODE_LABELS = {
  0: { mode: 'earned', label: 'Earned' },
  1: { mode: 'all', label: 'All Unlocked' },
  2: { mode: 'none', label: 'No Unlocks' },
};

export async function GET() {
  const gameUnlocks = parseInt(process.env.GAME_UNLOCKS ?? '1', 10);
  const bonusLevel = parseInt(process.env.GAME_UNLOCKS_BONUS ?? '0', 10);
  const bonusMinRank = parseInt(process.env.GAME_UNLOCKS_BONUS_MIN ?? '2', 10);

  const info = MODE_LABELS[gameUnlocks] || MODE_LABELS[2];

  return NextResponse.json(
    {
      gameUnlocks,
      mode: info.mode,
      label: info.label,
      bonusBadgeLevel: bonusLevel,
      bonusMinRank,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      },
    }
  );
}
