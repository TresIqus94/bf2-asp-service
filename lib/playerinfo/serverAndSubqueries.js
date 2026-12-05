import { buildAspOutput } from './helpers';

const SERVER_REQUIRED_TOKENS = Array.of(
  'rank', 'ktm-', 'dfcp', 'rpar', 'vtm-', 'bksk', 'scor', 'wdsk', 'wkl-',
  'heal', 'dsab', 'cdsc', 'tsql', 'tsqm', 'wins', 'vkl-', 'twsc', 'time',
  'kill', 'rsup', 'tcdr', 'vac-'
);

const SERVER_MTM_IDS = Array.of(
  0, 1, 2, 3, 4, 5, 6, 100, 101, 102, 103, 104, 105,
  601, 300, 301, 302, 303, 304, 305, 306, 307, 10, 11, 110, 200, 201, 202
);

const MAP_QUERY_IDS = Array.of(
  0, 1, 2, 3, 4, 5, 6, 100, 101, 102, 103, 104, 105,
  601, 602, 300, 301, 302, 303, 304, 305, 306, 307, 10, 11, 110, 120, 200, 201, 202, 12
);

export function isGameServerRequest(info) {
  return SERVER_REQUIRED_TOKENS.every((tok) => info.includes(tok));
}

export async function handleRankOnly(conn, pid, transpose) {
  const now = Math.floor(Date.now() / 1000);
  const [rows] = await conn.query(
    'SELECT `id`, `name`, `rank`, `chng`, `decr` FROM `player` WHERE `id` = ? LIMIT 1',
    Array.of(pid)
  );
  const row = rows.at(0);
  if (!row) return 'Player not found!';

  await conn.query('UPDATE `player` SET `chng` = 0, `decr` = 0 WHERE `id` = ?', Array.of(pid));
  const head = `O\nH\tasof\nD\t${now}\nH\tpid\tnick\trank\tchng\tdecr\n`;
  const out = `D\t${row.id}\t${row.name}\t${row.rank || 0}\t${row.chng || 0}\t${row.decr || 0}\n`;
  return buildAspOutput(head, out, transpose);
}

export async function handleGameServerStats(conn, pid, info, transpose) {
  const now = Math.floor(Date.now() / 1000);
  const [pRows] = await conn.query('SELECT * FROM `player` WHERE `id` = ? LIMIT 1', Array.of(pid));
  const row = pRows.at(0);
  if (!row) return null;

  const [[roww = {}], [rowk = {}], [rowv = {}], [rowa = {}]] = await Promise.all(
    Array.of(
      conn.query('SELECT * FROM `weapons` WHERE `id` = ? LIMIT 1', Array.of(pid)).then(([r]) => r),
      conn.query('SELECT * FROM `kits` WHERE `id` = ? LIMIT 1', Array.of(pid)).then(([r]) => r),
      conn.query('SELECT * FROM `vehicles` WHERE `id` = ? LIMIT 1', Array.of(pid)).then(([r]) => r),
      conn.query('SELECT * FROM `army` WHERE `id` = ? LIMIT 1', Array.of(pid)).then(([r]) => r)
    )
  );

  const cols = Array.of('pid', 'nick', 'rank');
  for (let i = 0; i <= 6; i++) cols.push(`ktm-${i}`);
  cols.push('dfcp');
  for (let i = 0; i <= 11; i++) cols.push(`atm-${i}`);
  cols.push('rpar');
  for (let i = 0; i <= 6; i++) cols.push(`vtm-${i}`);
  cols.push('scor', 'wdsk');
  for (let i = 0; i <= 13; i++) cols.push(`wkl-${i}`);
  cols.push('heal');
  for (let i = 0; i <= 11; i++) cols.push(`abr-${i}`);
  cols.push('dsab', 'cdsc', 'tsql', 'tsqm', 'loss');
  for (let i = 0; i <= 11; i++) cols.push(`awn-${i}`);
  cols.push('wins');
  for (let i = 0; i <= 6; i++) cols.push(`vkl-${i}`);
  cols.push('twsc', 'bksk', 'time', 'kill', 'rsup', 'tcdr');

  if (info.includes('de-')) cols.push('de-6', 'de-7', 'de-8');
  if (info.includes('mtm-')) {
    for (const m of SERVER_MTM_IDS) cols.push(`mtm-${m}`);
  }
  for (let i = 0; i <= 6; i++) cols.push(`vac-${i}`);

  const vals = Array.of(row.id, row.name, row.rank || 0);
  for (let i = 0; i <= 6; i++) vals.push(rowk[`time${i}`] || 0);
  vals.push(row.defends || 0);
  for (let i = 0; i <= 11; i++) vals.push(rowa[`time${i}`] || 0);
  vals.push(row.repairs || 0);
  for (let i = 0; i <= 6; i++) vals.push(rowv[`time${i}`] || 0);
  vals.push(row.score || 0, row.deathstreak || 0);

  for (let i = 0; i <= 8; i++) vals.push(roww[`kills${i}`] || 0);
  const expKills = Number(roww.c4kills || 0) + Number(roww.claymorekills || 0) + Number(roww.atminekills || 0);
  vals.push(roww.knifekills || 0, roww.shockpadkills || 0, expKills, roww.handgrenadekills || 0, 0);

  vals.push(row.heals || 0);
  for (let i = 0; i <= 11; i++) vals.push(rowa[`best${i}`] || 0);
  vals.push(row.driverspecials || 0, row.cmdscore || 0, row.sqltime || 0, row.sqmtime || 0, row.losses || 0);
  for (let i = 0; i <= 11; i++) vals.push(rowa[`win${i}`] || 0);
  vals.push(row.wins || 0);
  for (let i = 0; i <= 6; i++) vals.push(rowv[`kills${i}`] || 0);
  vals.push(row.teamscore || 0, row.killstreak || 0, row.time || 0, row.kills || 0, row.ammos || 0, row.cmdtime || 0);

  if (info.includes('de-')) {
    vals.push(roww.tacticaldeployed || 0, roww.grapplinghookdeployed || 0, roww.ziplinedeployed || 0);
  }

  if (info.includes('mtm-')) {
    const [mRows] = await conn.query('SELECT `mapid`, `time` FROM `maps` WHERE `id` = ?', Array.of(pid));
    const mapTime = new Map(mRows.map((m) => Array.of(Number(m.mapid), Number(m.time || 0))));
    const outMtmIds = Array.of(
      0, 1, 2, 3, 4, 5, 6, 100, 101, 102, 103, 104, 105,
      601, 602, 300, 301, 302, 303, 304, 305, 306, 307, 10, 11, 110, 120, 200, 201, 202
    );
    for (const mid of outMtmIds) vals.push(mapTime.get(mid) || 0);
  }

  for (let i = 0; i <= 6; i++) vals.push(0);

  const head = `O\nH\tasof\nD\t${now}\nH\t${cols.join('\t')}\n`;
  return buildAspOutput(head, `D\t${vals.join('\t')}\n`, transpose);
}
export async function handleTimeSubquery(conn, pid, searchParams, transpose) {
  const now = Math.floor(Date.now() / 1000);
  const kit = Math.min(Math.max(parseInt(searchParams.get('kit') || '0', 10), 0), 6);
  const vehicle = Math.min(Math.max(parseInt(searchParams.get('vehicle') || '0', 10), 0), 6);
  const weapon = parseInt(searchParams.get('weapon') || '0', 10);
  const map = parseInt(searchParams.get('map') || '0', 10);

  const [pRows] = await conn.query('SELECT `name` FROM `player` WHERE `id` = ? LIMIT 1', Array.of(pid));
  const name = pRows.at(0)?.name;
  if (!name) return null;

  const [[kRow = {}], [vRow = {}], [wRow = {}], [mRow = {}]] = await Promise.all(
    Array.of(
      conn.query(`SELECT \`time${kit}\` AS t FROM \`kits\` WHERE \`id\` = ?`, Array.of(pid)).then(([r]) => r),
      conn.query(`SELECT \`time${vehicle}\` AS t FROM \`vehicles\` WHERE \`id\` = ?`, Array.of(pid)).then(([r]) => r),
      conn.query(
        'SELECT GREATEST(`time0`,`time1`,`time2`,`time3`,`time4`,`time5`,`time6`,`time7`,`time8`,`knifetime`,`shockpadtime`,(`c4time`+`claymoretime`+`atminetime`),`handgrenadetime`) AS t FROM `weapons` WHERE `id` = ?',
        Array.of(pid)
      ).then(([r]) => r),
      conn.query('SELECT `time` AS t FROM `maps` WHERE `id` = ? AND `mapid` = ?', Array.of(pid, map)).then(([r]) => r)
    )
  );

  const head = `O\nH\tasof\nD\t${now}\nH\tpid\tnick\tktm-${kit}\tvtm-${vehicle}\twtm-${weapon}\tmtm-${map}\n`;
  const out = `D\t${pid}\t${name}\t${kRow.t || 0}\t${vRow.t || 0}\t${wRow.t || 0}\t${mRow.t || 0}\n`;
  return buildAspOutput(head, out, transpose);
}

export async function handleMapSubquery(conn, pid, info, transpose) {
  const now = Math.floor(Date.now() / 1000);
  const customMapStart = parseInt(process.env.GAME_CUSTOM_MAPID || '700', 10);
  const [pRows] = await conn.query('SELECT `name` FROM `player` WHERE `id` = ? LIMIT 1', Array.of(pid));
  const name = pRows.at(0)?.name;
  if (!name) return null;

  const hasScore = info.includes('mbs-,mws-');
  const cols = Array.of('pid', 'nick');
  const prefixes = hasScore ? Array.of('mtm', 'mwn', 'mls', 'mbs', 'mws') : Array.of('mtm', 'mwn', 'mls');
  for (const pfx of prefixes) {
    for (const mid of MAP_QUERY_IDS) cols.push(`${pfx}-${mid}`);
  }

  let usermaps = Array.of();
  if (info.includes('cmap-')) {
    const [umRows] = await conn.query('SELECT `id` FROM `mapinfo` WHERE `id` >= ? ORDER BY `id`', Array.of(customMapStart));
    usermaps = umRows.map((r) => Number(r.id));
    for (const pfx of prefixes) {
      for (const uid of usermaps) cols.push(`${pfx}-${uid}`);
    }
  }

  const [mRows] = await conn.query('SELECT * FROM `maps` WHERE `id` = ?', Array.of(pid));
  const mapById = new Map(mRows.map((m) => Array.of(Number(m.mapid), m)));
  const fieldMap = { mtm: 'time', mwn: 'win', mls: 'loss', mbs: 'best', mws: 'worst' };

  const vals = Array.of(pid, name);
  for (const pfx of prefixes) {
    const fld = fieldMap[pfx];
    for (const mid of MAP_QUERY_IDS) vals.push(mapById.get(mid)?.[fld] || 0);
  }
  if (usermaps.length > 0) {
    for (const pfx of prefixes) {
      const fld = fieldMap[pfx];
      for (const uid of usermaps) vals.push(mapById.get(uid)?.[fld] || 0);
    }
  }

  const head = `O\nH\tasof\nD\t${now}\nH\t${cols.join('\t')}\n`;
  return buildAspOutput(head, `D\t${vals.join('\t')}\n`, transpose);
}
