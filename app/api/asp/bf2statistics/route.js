import db from '@/lib/db';
import { getClientIp, isIpWhitelisted } from '@/lib/ipWhitelist';
import { formatAspResponse, formatAspError } from '@/lib/aspFormatter';
import { CONFIG, intVal, parseRawSnapshot, resolveMapId } from '@/lib/snapshot/parser';
import { upsertPlayerCore } from '@/lib/snapshot/playerCore';
import { updatePlayerSubTables } from '@/lib/snapshot/playerEquipment';
import { processPlayerAwards, processRoundMetaAndRanks } from '@/lib/snapshot/awardsAndRound';

export async function POST(request) {
  const clientIp = getClientIp(request) || '127.0.0.1';

  if (!isIpWhitelisted(clientIp)) {
    console.warn(`Blocked unauthorized snapshot submission from IP: ${clientIp}`);
    return formatAspError(403, 'Unauthorised Gameserver');
  }

  let rawBody = '';
  try {
    rawBody = await request.text();
  } catch {
    return formatAspError(200, 'SNAPSHOT Data NOT found!');
  }

  if (!rawBody) return formatAspError(200, 'SNAPSHOT Data NOT found!');

  const { gooddata, prefix, servername, data } = parseRawSnapshot(rawBody);
  if (String(data.EOF) !== '1') return formatAspError(200, 'SNAPSHOT Data NOT complete!');

  const mapname = (data.mapname || 'unknown').toLowerCase();
  const mapstart = intVal(data, 'mapstart', Math.floor(Date.now() / 1000));
  const mapend = intVal(data, 'mapend', mapstart);
  const roundtime = Math.max(mapend - mapstart, 0);
  const pc = intVal(data, 'pc', 0);

  if (pc < CONFIG.playersMin || roundtime < CONFIG.minGameTime) {
    return formatAspResponse(Array.of({ headers: Array.of('response'), rows: Array.of(Array.of('OK')) }));
  }

  const gm = intVal(data, 'gm', 99);
  const modes = { mode0: gm === 0 ? 1 : 0, mode1: gm === 1 ? 1 : 0, mode2: gm === 2 ? 1 : 0 };
  const centralupdate = intVal(data, 'cdb_update', 0);
  const winTeam = intVal(data, 'win', 0);
  const ra1 = intVal(data, 'ra1', 0);
  const ra2 = intVal(data, 'ra2', 1);
  const now = Math.floor(Date.now() / 1000);

  let mapscore = 0, mapkills = 0, mapdeaths = 0;
  let team1Pids = 0, team2Pids = 0, team1PidsEnd = 0, team2PidsEnd = 0;

  const conn = await db.getConnection();
  try {
    const { mapid, custommap } = await resolveMapId(conn, intVal(data, 'mapid', 0), mapname);
    await conn.beginTransaction();

    let totalplayers = pc;
    for (let x = 0; x < totalplayers; x++) {
      if (data[`pID_${x}`] === undefined) {
        if (totalplayers < CONFIG.playersMax) { totalplayers++; continue; }
        break;
      }

      const pid = intVal(data, `pID_${x}`, 0);
      const isAi = intVal(data, `ai_${x}`, 0);
      const ctime = intVal(data, `ctime_${x}`, 0);
      if (!pid || (isAi === 1 && CONFIG.ignoreAi) || ctime < CONFIG.minPlayerGameTime) continue;

      mapscore += intVal(data, `rs_${x}`, 0);
      mapkills += intVal(data, `kills_${x}`, 0);
      mapdeaths += intVal(data, `deaths_${x}`, 0);

      const playerTeam = intVal(data, `t_${x}`, 0);
      const wins = playerTeam && winTeam === playerTeam ? 1 : 0;
      const losses = playerTeam && winTeam !== playerTeam ? 1 : 0;
      const complete = intVal(data, `c_${x}`, 0) ? 1 : 0;
      const army = intVal(data, `a_${x}`, 0);

      if (army === ra1) { team1Pids++; if (complete) team1PidsEnd++; }
      if (army === ra2) { team2Pids++; if (complete) team2PidsEnd++; }

      const ctx = { data, gooddata, x, pid, isAi, army, ctime, complete, wins, losses, modes, centralupdate, mapid, now };
      await upsertPlayerCore(conn, ctx);
      await updatePlayerSubTables(conn, ctx);
      await processPlayerAwards(conn, ctx);
    }

    await conn.commit();

    await processRoundMetaAndRanks(conn, {
      clientIp, servername, prefix, data, mapid, mapname, mapstart,
      roundtime, mapscore, mapkills, mapdeaths, custommap,
      team1Pids, team1PidsEnd, team2Pids, team2PidsEnd, now,
    });

    console.log(`Snapshot processed: ${mapname} (ID ${mapid}) | Players: ${pc} | RoundTime: ${roundtime}s`);
    return formatAspResponse(Array.of({ headers: Array.of('response'), rows: Array.of(Array.of('OK')) }));
  } catch (err) {
    await conn.rollback();
    console.error('ASP 2.9.4 snapshot error:', err);
    return formatAspError(500, 'Snapshot Processing Failed');
  } finally {
    conn.release();
  }
}
