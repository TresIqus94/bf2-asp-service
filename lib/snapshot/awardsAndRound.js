import {
  BF2_AWARD_MAP,
  BF2_XPACK_AWARD_MAP,
  BACKEND_AWARDS,
  BACKEND_XPACK_AWARDS,
} from '@/lib/bf2Awards';
import { CONFIG, intVal } from './parser';

export async function processPlayerAwards(conn, ctx) {
  const { data, x, pid, army, wins, complete, centralupdate, now } = ctx;
  const effComplete = centralupdate === 2 ? 0 : complete;
  const reqComplete = centralupdate === 2 ? true : CONFIG.awdsReqComplete;

  if (!effComplete && reqComplete) return;

  const isXpack = data.v === 'xpack';
  const backendList = isXpack
    ? BACKEND_AWARDS.concat(BACKEND_XPACK_AWARDS)
    : BACKEND_AWARDS;

  // 1. Evaluate Backend Awards (Service Ribbons & Medals)
  for (const bAwd of backendList) {
    const [existingRows] = await conn.query(
      'SELECT `level` FROM `awards` WHERE `id` = ? AND `awd` = ? LIMIT 1',
      Array.of(pid, bAwd.awdId)
    );
    const existing = existingRows.at(0);
    if (bAwd.type === 1 && existing) continue;

    const nextLevel = existing ? Number(existing.level || 1) + 1 : 1;
    let passed = false;

    for (const crit of bAwd.criteria) {
      const whereSql =
        bAwd.type === 2 ? crit.where.replace(/###/g, String(nextLevel)) : crit.where;
      const [resRows] = await conn.query(
        `SELECT ${crit.field} AS checkval FROM \`${crit.table}\` WHERE \`id\` = ? AND ${whereSql}`,
        Array.of(pid)
      );
      const val = Number(resRows.at(0)?.checkval || 0);
      if (val >= crit.expected) {
        passed = true;
      } else {
        passed = false;
        break;
      }
    }

    if (passed) {
      data[`${bAwd.code}_${x}`] = 1;
    }
  }

  // 2. Process Snapshot & Backend Awards
  const combinedMap = isXpack
    ? Object.assign({}, BF2_AWARD_MAP, BF2_XPACK_AWARD_MAP)
    : BF2_AWARD_MAP;

  for (const [code, meta] of Object.entries(combinedMap)) {
    const snapKey = `${code}_${x}`;
    if (data[snapKey] === undefined) continue;

    const awdId = meta.at(0);
    const level = meta.at(1) === 0 ? intVal(data, snapKey, 1) : 1;
    const isMedal = awdId > 2000000 && awdId < 3000000;

    const [awdRows] = isMedal
      ? await conn.query(
          'SELECT `level` FROM `awards` WHERE `id` = ? AND `awd` = ? LIMIT 1',
          Array.of(pid, awdId)
        )
      : await conn.query(
          'SELECT `level` FROM `awards` WHERE `id` = ? AND `awd` = ? AND `level` = ? LIMIT 1',
          Array.of(pid, awdId, level)
        );

    if (awdRows.length === 0) {
      if (awdId < 2000000 && level > 1) {
        for (let j = 1; j < level; j++) {
          const [pre] = await conn.query(
            'SELECT `level` FROM `awards` WHERE `id` = ? AND `awd` = ? AND `level` = ? LIMIT 1',
            Array.of(pid, awdId, j)
          );
          if (pre.length === 0) {
            await conn.query(
              'INSERT INTO `awards` (`id`, `awd`, `level`, `earned`, `first`) VALUES (?, ?, ?, ?, 0)',
              Array.of(pid, awdId, j, now - 5 + j)
            );
          }
        }
      }
      await conn.query(
        'INSERT INTO `awards` (`id`, `awd`, `level`, `earned`, `first`) VALUES (?, ?, ?, ?, ?)',
        Array.of(pid, awdId, level, now, isMedal ? now : 0)
      );
    } else if (isMedal) {
      await conn.query(
        'UPDATE `awards` SET `level` = `level` + 1, `earned` = ? WHERE `id` = ? AND `awd` = ?',
        Array.of(now, pid, awdId)
      );
    }

    if (awdId === 2051907 && wins && army < 14) {
      await conn.query(
        `UPDATE \`army\` SET \`brnd${army}\` = \`brnd${army}\` + 1 WHERE \`id\` = ?`,
        Array.of(pid)
      );
    }
  }
}

export async function processRoundMetaAndRanks(conn, meta) {
  const {
    clientIp,
    servername,
    prefix,
    data,
    mapid,
    mapname,
    mapstart,
    roundtime,
    mapscore,
    mapkills,
    mapdeaths,
    custommap,
    team1Pids,
    team1PidsEnd,
    team2Pids,
    team2PidsEnd,
    now,
  } = meta;

  const gameport = intVal(data, 'gameport', 16567);
  const queryport = intVal(data, 'queryport', 29900);
  const [srvRows] = await conn.query(
    'SELECT `id` FROM `servers` WHERE `ip` = ? AND `prefix` = ? LIMIT 1',
    Array.of(clientIp, prefix)
  );
  if (srvRows.length === 0) {
    await conn.query(
      'INSERT INTO `servers` (`ip`, `name`, `prefix`, `port`, `queryport`, `lastupdate`) VALUES (?, ?, ?, ?, ?, NOW())',
      Array.of(clientIp, servername, prefix, gameport, queryport)
    );
  } else {
    await conn.query(
      'UPDATE `servers` SET `name` = ?, `port` = ?, `queryport` = ?, `lastupdate` = NOW() WHERE `ip` = ? AND `prefix` = ?',
      Array.of(servername, gameport, queryport, clientIp, prefix)
    );
  }

  const [miRows] = await conn.query(
    'SELECT COUNT(`id`) AS cnt FROM `mapinfo` WHERE `id` = ?',
    Array.of(mapid)
  );
  if (Number(miRows.at(0).cnt) === 0) {
    await conn.query(
      'INSERT INTO `mapinfo` VALUES (?, ?, ?, ?, 1, ?, ?, ?)',
      Array.of(mapid, mapname, mapscore, roundtime, mapkills, mapdeaths, custommap)
    );
  } else {
    await conn.query(
      'UPDATE `mapinfo` SET `score` = `score` + ?, `time` = `time` + ?, `times` = `times` + 1, `kills` = `kills` + ?, `deaths` = `deaths` + ?, `custom` = ? WHERE `id` = ?',
      Array.of(mapscore, roundtime, mapkills, mapdeaths, custommap, mapid)
    );
  }

  await conn.query(
    `INSERT INTO round_history SET
      \`timestamp\` = ?, \`mapid\` = ?, \`time\` = ?, \`team1\` = ?, \`team2\` = ?,
      \`tickets1\` = ?, \`tickets2\` = ?, \`pids1\` = ?, \`pids1_end\` = ?,
      \`pids2\` = ?, \`pids2_end\` = ?`,
    Array.of(
      mapstart,
      mapid,
      roundtime,
      intVal(data, 'ra1', 0),
      intVal(data, 'ra2', 1),
      intVal(data, 'rs1', 0),
      intVal(data, 'rs2', 0),
      team1Pids,
      team1PidsEnd,
      team2Pids,
      team2PidsEnd
    )
  );

  // SMoC & General Tenure Checks
  const tenureCutoff = now - CONFIG.rankTenureDays * 86400;
  const specialRanks = Array.of(
    {
      enabled: CONFIG.processSmoc,
      query: 'SELECT `id` FROM `player` WHERE `rank` = 10 ORDER BY `score` DESC LIMIT 1',
      awd: 6666666,
      high: 11,
      low: 10,
    },
    {
      enabled: CONFIG.processGen,
      query: 'SELECT `id` FROM `player` WHERE `rank` >= 20 ORDER BY `score` DESC LIMIT 1',
      awd: 6666667,
      high: 21,
      low: 20,
    }
  );

  for (const sr of specialRanks) {
    if (!sr.enabled) continue;
    const [topRows] = await conn.query(sr.query);
    if (topRows.length === 0) continue;

    const topId = Number(topRows.at(0).id);
    const [curRows] = await conn.query(
      'SELECT `id`, `earned` FROM `awards` WHERE `awd` = ? LIMIT 1',
      Array.of(sr.awd)
    );

    if (curRows.length === 0) {
      await conn.query(
        'INSERT INTO `awards` SET `id` = ?, `awd` = ?, `earned` = ?',
        Array.of(topId, sr.awd, now)
      );
      await conn.query(
        'UPDATE `player` SET `rank` = ?, `chng` = 1, `decr` = 0 WHERE `id` = ?',
        Array.of(sr.high, topId)
      );
    } else if (
      Number(curRows.at(0).id) !== topId &&
      Number(curRows.at(0).earned) <= tenureCutoff
    ) {
      const oldId = Number(curRows.at(0).id);
      await conn.query(
        'DELETE FROM `awards` WHERE `id` = ? AND `awd` = ?',
        Array.of(oldId, sr.awd)
      );
      await conn.query(
        'UPDATE `player` SET `rank` = ?, `chng` = 0, `decr` = 1 WHERE `id` = ?',
        Array.of(sr.low, oldId)
      );
      await conn.query(
        'INSERT INTO `awards` SET `id` = ?, `awd` = ?, `earned` = ?',
        Array.of(topId, sr.awd, now)
      );
      await conn.query(
        'UPDATE `player` SET `rank` = ?, `chng` = 1, `decr` = 0 WHERE `id` = ?',
        Array.of(sr.high, topId)
      );
    }
  }
}
