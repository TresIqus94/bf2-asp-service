export const CONFIG = {
  playersMin: parseInt(process.env.STATS_PLAYERS_MIN || '1', 10),
  playersMax: parseInt(process.env.STATS_PLAYERS_MAX || '64', 10),
  minGameTime: parseInt(process.env.STATS_MIN_GAME_TIME || '0', 10),
  minPlayerGameTime: parseInt(process.env.STATS_MIN_PLAYER_GAME_TIME || '0', 10),
  ignoreAi: (process.env.STATS_IGNORE_AI || '1') === '1',
  awdsReqComplete: (process.env.STATS_AWDS_COMPLETE || '1') === '1',
  rankCheck: (process.env.STATS_RANK_CHECK || '1') === '1',
  processSmoc: (process.env.STATS_PROCESS_SMOC || '1') === '1',
  processGen: (process.env.STATS_PROCESS_GEN || '1') === '1',
  rankTenureDays: parseInt(process.env.STATS_RANK_TENURE || '7', 10),
  customMapId: parseInt(process.env.GAME_CUSTOM_MAPID || '700', 10),
};

const RANK_THRESHOLDS = Array.of(
  { rank: 0, minScore: 0 },
  { rank: 1, minScore: 150 },
  { rank: 2, minScore: 500 },
  { rank: 3, minScore: 800 },
  { rank: 4, minScore: 2500 },
  { rank: 5, minScore: 5000 },
  { rank: 6, minScore: 8000 },
  { rank: 7, minScore: 20000 },
  { rank: 8, minScore: 50000 },
  { rank: 9, minScore: 60000 },
  { rank: 10, minScore: 75000 },
  { rank: 12, minScore: 90000 },
  { rank: 13, minScore: 115000 },
  { rank: 14, minScore: 125000 },
  { rank: 15, minScore: 150000 },
  { rank: 16, minScore: 180000 },
  { rank: 17, minScore: 180000 },
  { rank: 18, minScore: 200000 },
  { rank: 19, minScore: 200000 },
  { rank: 20, minScore: 200000 }
);

export function intVal(data, key, fallback = 0) {
  const parsed = parseInt(data[key], 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

export function validateRank(currentRank, totalScore) {
  if (currentRank === 11 || currentRank === 21) return currentRank;
  let validRank = 0;
  for (const tier of RANK_THRESHOLDS) {
    if (totalScore >= tier.minScore) {
      validRank = tier.rank;
    }
  }
  return Math.max(currentRank, validRank);
}

export function parseRawSnapshot(rawBody) {
  const gooddata = rawBody.trim().split('\\');
  const prefix = gooddata.at(0) || '';
  const servername = gooddata.at(1) || 'BF2 Server';
  const data = {};

  for (let x = 2; x < gooddata.length - 1; x += 2) {
    const key = gooddata.at(x);
    const val = gooddata.at(x + 1);
    if (key) data[key] = val;
  }

  return { gooddata, prefix, servername, data };
}

export async function resolveMapId(conn, rawMapId, mapname) {
  if (rawMapId === 99) {
    const [mapRows] = await conn.query(
      'SELECT `id` FROM `mapinfo` WHERE `name` = ? LIMIT 1',
      Array.of(mapname)
    );
    if (mapRows.length > 0) {
      return { mapid: Number(mapRows.at(0).id), custommap: 1 };
    }
    const [maxRows] = await conn.query(
      'SELECT MAX(`id`) AS maxId FROM `mapinfo` WHERE `id` >= ?',
      Array.of(CONFIG.customMapId)
    );
    const maxId = Number(maxRows.at(0)?.maxId || 0);
    return {
      mapid: maxId < CONFIG.customMapId ? CONFIG.customMapId : maxId + 1,
      custommap: 1,
    };
  }
  return {
    mapid: rawMapId,
    custommap: rawMapId >= CONFIG.customMapId ? 1 : 0,
  };
}
