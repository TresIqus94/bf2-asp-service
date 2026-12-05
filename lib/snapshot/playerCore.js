import { CONFIG, intVal, validateRank } from './parser';

export async function upsertPlayerCore(conn, ctx) {
  const { data, x, pid, isAi, ctime, complete, wins, losses, modes, centralupdate, now } = ctx;

  const rs = intVal(data, `rs_${x}`, 0);
  const cs = intVal(data, `cs_${x}`, 0);
  const ts = intVal(data, `ts_${x}`, 0);

  let kills = 0;
  let deaths = 0;
  for (let k = 0; k < 7; k++) {
    kills += intVal(data, `kk${k}_${x}`, 0);
    deaths += intVal(data, `dk${k}_${x}`, 0);
  }

  const skillscore = data[`ss_${x}`] !== undefined ? intVal(data, `ss_${x}`, 0) : kills * 2;
  const nick = (data[`name_${x}`] || `Player_${pid}`).slice(0, 32);
  let playerIp = data[`ip_${x}`] || '127.0.0.1';
  if (playerIp === 'N/A') playerIp = '127.0.0.1';

  const tlw = Math.max(intVal(data, `tlw_${x}`, 0), 0);
  const tsm = Math.max(intVal(data, `tsm_${x}`, 0), 0);
  const tsl = Math.max(intVal(data, `tsl_${x}`, 0), 0);
  const tco = Math.max(intVal(data, `tco_${x}`, 0), 0);
  const ks = intVal(data, `ks_${x}`, 0);
  const ds = intVal(data, `ds_${x}`, 0);
  let finalRank = intVal(data, `rank_${x}`, 0);

  const [existingRows] = await conn.query(
    'SELECT `country`, `score`, `rank`, `killstreak`, `deathstreak`, `rndscore` FROM `player` WHERE `id` = ? FOR UPDATE',
    Array.of(pid)
  );

  if (existingRows.length === 0) {
    if (CONFIG.rankCheck) finalRank = validateRank(finalRank, rs);

    await conn.query(
      `INSERT INTO player SET
        id = ?, name = ?, country = 'xx', time = ?, rounds = ?, ip = ?,
        score = ?, cmdscore = ?, skillscore = ?, teamscore = ?,
        kills = ?, deaths = ?, captures = ?, captureassists = ?, defends = ?,
        damageassists = ?, heals = ?, revives = ?, ammos = ?, repairs = ?,
        targetassists = ?, driverspecials = ?, teamkills = ?, teamdamage = ?,
        teamvehicledamage = ?, suicides = ?, killstreak = ?, deathstreak = ?,
        rank = ?, banned = ?, kicked = ?, cmdtime = ?, sqltime = ?,
        sqmtime = ?, lwtime = ?, wins = ?, losses = ?, availunlocks = 0,
        usedunlocks = 0, joined = ?, rndscore = ?, lastonline = ?,
        mode0 = ?, mode1 = ?, mode2 = ?, isbot = ?, hidden = 0`,
      Array.of(
        pid, nick, ctime, complete, playerIp, rs, cs, skillscore, ts,
        kills, deaths, intVal(data, `cpc_${x}`), intVal(data, `cpa_${x}`), intVal(data, `cpd_${x}`),
        intVal(data, `ka_${x}`), intVal(data, `he_${x}`), intVal(data, `rev_${x}`), intVal(data, `rsp_${x}`), intVal(data, `rep_${x}`),
        intVal(data, `tre_${x}`), intVal(data, `drs_${x}`), intVal(data, `tmkl_${x}`), intVal(data, `tmdg_${x}`),
        intVal(data, `tmvd_${x}`), intVal(data, `su_${x}`), ks, ds,
        finalRank, intVal(data, `ban_${x}`), intVal(data, `kck_${x}`), tco, tsl,
        tsm, tlw, wins, losses, now, rs, now,
        modes.mode0, modes.mode1, modes.mode2, isAi
      )
    );

    const unlockIds = Array.of(11, 22, 33, 44, 55, 66, 77, 88, 99, 111, 222, 333, 444, 555);
    for (const uid of unlockIds) {
      await conn.query("INSERT IGNORE INTO `unlocks` VALUES (?, ?, 'n')", Array.of(pid, uid));
    }
  } else {
    const row = existingRows.at(0);
    const dbRank = Number(row.rank || 0);
    const dbScore = Number(row.score || 0);

    if (!CONFIG.rankCheck && dbRank > finalRank) finalRank = dbRank;
    if (centralupdate === 2) finalRank = dbRank;
    if (CONFIG.rankCheck) finalRank = validateRank(Math.max(finalRank, dbRank), dbScore + rs);

    const killstreak = Math.max(Number(row.killstreak || 0), ks);
    const deathstreak = Math.max(Number(row.deathstreak || 0), ds);
    const rndscore = Math.max(Number(row.rndscore || 0), rs);
    const chng = finalRank > dbRank ? 1 : 0;
    const decr = finalRank < dbRank ? 1 : 0;

    await conn.query(
      `UPDATE player SET
        name = ?, country = ?, time = time + ?, rounds = rounds + ?, ip = ?,
        score = score + ?, cmdscore = cmdscore + ?, skillscore = skillscore + ?, teamscore = teamscore + ?,
        kills = kills + ?, deaths = deaths + ?, captures = captures + ?, captureassists = captureassists + ?,
        defends = defends + ?, damageassists = damageassists + ?, heals = heals + ?, revives = revives + ?,
        ammos = ammos + ?, repairs = repairs + ?, targetassists = targetassists + ?, driverspecials = driverspecials + ?,
        teamkills = teamkills + ?, teamdamage = teamdamage + ?, teamvehicledamage = teamvehicledamage + ?,
        suicides = suicides + ?, killstreak = ?, deathstreak = ?, rank = ?,
        banned = banned + ?, kicked = kicked + ?, cmdtime = cmdtime + ?,
        sqltime = sqltime + ?, sqmtime = sqmtime + ?, lwtime = lwtime + ?,
        wins = wins + ?, losses = losses + ?, rndscore = ?, lastonline = ?,
        mode0 = mode0 + ?, mode1 = mode1 + ?, mode2 = mode2 + ?,
        chng = ?, decr = ?, isbot = ?
      WHERE id = ?`,
      Array.of(
        nick, row.country || 'xx', ctime, complete, playerIp,
        rs, cs, skillscore, ts, kills, deaths,
        intVal(data, `cpc_${x}`), intVal(data, `cpa_${x}`), intVal(data, `cpd_${x}`),
        intVal(data, `ka_${x}`), intVal(data, `he_${x}`), intVal(data, `rev_${x}`),
        intVal(data, `rsp_${x}`), intVal(data, `rep_${x}`), intVal(data, `tre_${x}`),
        intVal(data, `drs_${x}`), intVal(data, `tmkl_${x}`), intVal(data, `tmdg_${x}`),
        intVal(data, `tmvd_${x}`), intVal(data, `su_${x}`),
        killstreak, deathstreak, finalRank,
        intVal(data, `ban_${x}`), intVal(data, `kck_${x}`), tco,
        tsl, tsm, tlw, wins, losses, rndscore, now,
        modes.mode0, modes.mode1, modes.mode2, chng, decr, isAi, pid
      )
    );
  }

  await conn.query(
    'INSERT INTO `player_history` VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    Array.of(pid, now, ctime, rs, cs, skillscore, ts, kills, deaths, finalRank)
  );
}
