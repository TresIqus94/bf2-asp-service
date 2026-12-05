import db from '@/lib/db';
import { formatAspResponse, formatAspError } from '@/lib/aspFormatter';

const TIER1_IDS = Array.of(11, 22, 33, 44, 55, 66, 77);
const ALL_IDS = Array.of(11, 22, 33, 44, 55, 66, 77, 88, 99, 111, 222, 333, 444, 555);
const TIER2_PREREQS = Array.of(
  Array.of(88, 22),
  Array.of(99, 33),
  Array.of(111, 44),
  Array.of(222, 55),
  Array.of(333, 66),
  Array.of(444, 11),
  Array.of(555, 77)
);
const KIT_BADGES = Array.of(1031119, 1031120, 1031109, 1031115, 1031121, 1031105, 1031113);

function getRankUnlocks(rank) {
  if (rank >= 9) return 7;
  if (rank >= 7) return 6;
  if (rank >= 6) return 5;
  if (rank >= 5) return 4;
  if (rank >= 4) return 3;
  if (rank >= 3) return 2;
  if (rank >= 2) return 1;
  return 0;
}

export async function GET(request) {
  console.log('ASP getunlocksinfo hit:', request.url);

  const { searchParams } = new URL(request.url);
  const pid = parseInt(searchParams.get('pid'), 10);

  if (!pid || isNaN(pid)) {
    return formatAspError(107, 'Invalid Syntax!');
  }

  const gameUnlocks = parseInt(process.env.GAME_UNLOCKS ?? '1', 10);
  const bonusLevel = parseInt(process.env.GAME_UNLOCKS_BONUS ?? '0', 10);
  const bonusMinRank = parseInt(process.env.GAME_UNLOCKS_BONUS_MIN ?? '2', 10);
  const now = Math.floor(Date.now() / 1000);

  // Case 1: All Unlocks
  if (gameUnlocks === 1) {
    return formatAspResponse(
      Array.of(
        {
          headers: Array.of('pid', 'nick', 'asof'),
          rows: Array.of(Array.of(pid, 'All_Unlocks', now)),
        },
        {
          headers: Array.of('enlisted', 'officer'),
          rows: Array.of(Array.of(0, 0)),
        },
        {
          headers: Array.of('id', 'state'),
          rows: ALL_IDS.map((id) => Array.of(id, 's')),
        }
      )
    );
  }

  // Case 0: Earned Unlocks
  if (gameUnlocks === 0) {
    try {
      const [playerRows] = await db.query(
        'SELECT `name`, `rank` FROM `player` WHERE `id` = ? LIMIT 1',
        Array.of(pid)
      );
      const player = playerRows.at(0);

      if (!player) {
        return formatAspResponse(
          Array.of(
            {
              headers: Array.of('pid', 'nick', 'asof'),
              rows: Array.of(Array.of(pid, 'No_Player', now)),
            },
            {
              headers: Array.of('enlisted', 'officer'),
              rows: Array.of(Array.of(0, 0)),
            },
            {
              headers: Array.of('id', 'state'),
              rows: ALL_IDS.map((id) => Array.of(id, 'n')),
            }
          )
        );
      }

      const rank = Number(player.rank || 0);
      const rankUnlocks = getRankUnlocks(rank);

      let bonusUnlocks = 0;
      if (bonusLevel > 0 && rank >= bonusMinRank) {
        const [badgeRows] = await db.query(
          'SELECT COUNT(`id`) AS cnt FROM `awards` WHERE `id` = ? AND `awd` IN (1031119, 1031120, 1031109, 1031115, 1031121, 1031105, 1031113) AND `level` = ?',
          Array.of(pid, bonusLevel)
        );
        bonusUnlocks = Number(badgeRows.at(0)?.cnt || 0);
      }

      const [unlockRows] = await db.query(
        'SELECT `kit`, `state` FROM `unlocks` WHERE `id` = ?',
        Array.of(pid)
      );
      const stateMap = new Map(unlockRows.map((u) => Array.of(Number(u.kit), u.state)));

      let usedUnlocks = 0;
      for (const state of stateMap.values()) {
        if (state === 's') usedUnlocks++;
      }

      const availUnlocks = Math.max(rankUnlocks + bonusUnlocks - usedUnlocks, 0);
      await db.query(
        'UPDATE `player` SET `availunlocks` = ?, `usedunlocks` = ? WHERE `id` = ?',
        Array.of(availUnlocks, usedUnlocks, pid)
      );

      const rows = TIER1_IDS.map((kit) => Array.of(kit, stateMap.get(kit) || 'n'));

      for (const pair of TIER2_PREREQS) {
        const want = pair.at(0);
        const need = pair.at(1);
        if (stateMap.get(need) === 's') {
          rows.push(Array.of(want, stateMap.get(want) || 'n'));
        }
      }

      return formatAspResponse(
        Array.of(
          {
            headers: Array.of('pid', 'nick', 'asof'),
            rows: Array.of(Array.of(pid, player.name, now)),
          },
          {
            headers: Array.of('enlisted', 'officer'),
            rows: Array.of(Array.of(availUnlocks, 0)),
          },
          {
            headers: Array.of('id', 'state'),
            rows,
          }
        )
      );
    } catch (err) {
      console.error('ASP getunlocksinfo error:', err);
      return formatAspError(999, 'Database Connect Error');
    }
  }

  // Default: No Unlocks
  return formatAspResponse(
    Array.of(
      {
        headers: Array.of('pid', 'nick', 'asof'),
        rows: Array.of(Array.of(pid, 'No_Unlocks', now)),
      },
      {
        headers: Array.of('enlisted', 'officer'),
        rows: Array.of(Array.of(0, 0)),
      },
      {
        headers: Array.of('id', 'state'),
        rows: ALL_IDS.map((id) => Array.of(id, 'n')),
      }
    )
  );
}
