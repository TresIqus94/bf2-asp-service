import { buildAspOutput, calcRatio, getFavoritesAndCombat } from './helpers';

export const REQUIRED_BFHQ_KEYS =
  'per*,cmb*,twsc,cpcp,cacp,dfcp,kila,heal,rviv,rsup,rpar,' +
  'tgte,dkas,dsab,cdsc,rank,cmsc,kick,kill,deth,suic,ospm,' +
  'klpm,klpr,dtpr,bksk,wdsk,bbrs,tcdr,ban,dtpm,lbtl,osaa,' +
  'vrk,tsql,tsqm,tlwf,mvks,vmks,mvn*,vmr*,fkit,fmap,fveh,fwea,' +
  'wtm-,wkl-,wdt-,wac-,wkd-,vtm-,vkl-,vdt-,vkd-,vkr-,' +
  'atm-,awn-,alo-,abr-,ktm-,kkl-,kdt-,kkd-';

const MNG_MAP_IDS = Array.of(
  0, 1, 2, 3, 4, 5, 6, 100, 101, 102, 103, 104, 105,
  601, 602, 300, 301, 302, 303, 304, 305, 306, 307, 10, 11, 110, 120, 200, 201, 202, 12
);

export async function handleFullBfhqProfile(conn, pid, info, transpose, whereFilter) {
  const now = Math.floor(Date.now() / 1000);
  const customMapStart = parseInt(process.env.GAME_CUSTOM_MAPID || '700', 10);
  const hideCountry = (process.env.BFHQ_HIDE_COUNTRY || '0') === '1';

  const baseCols = Array.of(
    'pid', 'nick', 'scor', 'jond', 'wins', 'loss', 'mode0', 'mode1', 'mode2',
    'time', 'smoc', 'cmsc', 'osaa', 'kill', 'kila', 'deth', 'suic', 'bksk', 'wdsk', 'tvcr', 'topr', 'klpm',
    'dtpm', 'ospm', 'klpr', 'dtpr', 'twsc', 'cpcp', 'cacp', 'dfcp', 'heal', 'rviv', 'rsup', 'rpar', 'tgte',
    'dkas', 'dsab', 'cdsc', 'rank', 'kick', 'bbrs', 'tcdr', 'ban', 'lbtl', 'vrk', 'tsql', 'tsqm', 'tlwf',
    'mvks', 'vmks', 'mvns', 'mvrs', 'tvmns', 'tvmrs', 'fkit', 'fmap', 'fveh', 'fwea', 'tnv', 'tgm'
  );
  for (let i = 0; i <= 13; i++) baseCols.push(`wtm-${i}`);
  for (let i = 0; i <= 13; i++) baseCols.push(`wkl-${i}`);
  for (let i = 0; i <= 13; i++) baseCols.push(`wdt-${i}`);
  for (let i = 0; i <= 13; i++) baseCols.push(`wac-${i}`);
  for (let i = 0; i <= 13; i++) baseCols.push(`wkd-${i}`);
  for (let i = 0; i <= 6; i++) baseCols.push(`vtm-${i}`);
  for (let i = 0; i <= 6; i++) baseCols.push(`vkl-${i}`);
  for (let i = 0; i <= 6; i++) baseCols.push(`vdt-${i}`);
  for (let i = 0; i <= 6; i++) baseCols.push(`vkd-${i}`);
  for (let i = 0; i <= 6; i++) baseCols.push(`vkr-${i}`);
  for (let i = 0; i <= 9; i++) baseCols.push(`atm-${i}`);
  for (let i = 0; i <= 9; i++) baseCols.push(`awn-${i}`);
  for (let i = 0; i <= 9; i++) baseCols.push(`alo-${i}`);
  for (let i = 0; i <= 9; i++) baseCols.push(`abr-${i}`);
  for (let i = 0; i <= 6; i++) baseCols.push(`ktm-${i}`);
  for (let i = 0; i <= 6; i++) baseCols.push(`kkl-${i}`);
  for (let i = 0; i <= 6; i++) baseCols.push(`kdt-${i}`);
  for (let i = 0; i <= 6; i++) baseCols.push(`kkd-${i}`);

  let headerLine = `H\t${baseCols.join('\t')}`;
  let usermaps = Array.of();

  if (info.includes('mods-')) {
    headerLine += '\tatm-10\tatm-11\tawn-10\tawn-11\talo-10\talo-11\tabrnd-10\tabrnd-11\tabs-10\tabs-11\taws-10\taws-11';
  }
  if (info.includes('mng-')) {
    const mngCols = Array.of();
    for (const pfx of Array.of('mtm', 'mwn', 'mls', 'mbs', 'mws')) {
      for (const m of MNG_MAP_IDS) mngCols.push(`${pfx}-${m}`);
    }
    for (const pfx of Array.of('abrnd', 'abs', 'aws')) {
      for (let i = 0; i <= 9; i++) mngCols.push(`${pfx}-${i}`);
    }
    for (let i = 1; i <= 24; i++) mngCols.push(`mng-${i}`);
    mngCols.push('tkil', 'tdmg', 'tvdm');
    headerLine += `\t${mngCols.join('\t')}`;

    if (info.includes('cmap-')) {
      const [umRows] = await conn.query('SELECT `id` FROM `mapinfo` WHERE `id` >= ? ORDER BY `id`', Array.of(customMapStart));
      usermaps = umRows.map((r) => Number(r.id));
      for (const pfx of Array.of('mtm', 'mwn', 'mls', 'mbs', 'mws')) {
        for (const uid of usermaps) headerLine += `\t${pfx}-${uid}`;
      }
    }
  }

  const head = `O\nH\tasof\nD\t${now}\n${headerLine}\n`;
  const [pRows] = await conn.query('SELECT * FROM `player` WHERE `id` = ? LIMIT 1', Array.of(pid));
  const row = pRows.at(0);

  if (!row) {
    const dummyCols = Array.of(...baseCols, 'de-6', 'de-7', 'de-8');
    const dummyVals = Array.of(
      0, ' ', 0, now, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ' ', ' ',
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, now,
      0, 0, 0, 0, 0, 0, ' ', ' ', ' ', ' ', -1, -1, -1, -1
    );
    while (dummyVals.length < dummyCols.length) dummyVals.push(0);
    return `O\tH\tasof\tD\t${now}\tH\t${dummyCols.join('\t')}\tD\t${dummyVals.join('\t')}\n`;
  }

  if (Number(row.score || 0) === 0) {
    const totalFields = headerLine.split('\t').length - 1;
    const zeroVals = Array.of(row.id, row.name);
    while (zeroVals.length < totalFields) zeroVals.push(0);
    return buildAspOutput(head, `D\t${zeroVals.join('\t')}\n`, transpose);
  }
  const [[roww = {}], [rowv = {}], [rowa = {}], [rowk = {}]] = await Promise.all(
    Array.of(
      conn.query('SELECT * FROM `weapons` WHERE `id` = ? LIMIT 1', Array.of(pid)).then(([r]) => r),
      conn.query('SELECT * FROM `vehicles` WHERE `id` = ? LIMIT 1', Array.of(pid)).then(([r]) => r),
      conn.query('SELECT * FROM `army` WHERE `id` = ? LIMIT 1', Array.of(pid)).then(([r]) => r),
      conn.query('SELECT * FROM `kits` WHERE `id` = ? LIMIT 1', Array.of(pid)).then(([r]) => r)
    )
  );

  const fav = await getFavoritesAndCombat(conn, pid, roww, rowv, whereFilter);
  const time = Number(row.time || 0);
  const rounds = Number(row.rounds || 0);
  const kills = Number(row.kills || 0);
  const deaths = Number(row.deaths || 0);
  const score = Number(row.score || 0);
  const smoc = Number(row.rank) === 11 ? 1 : 0;

  const wAcc = Array.of();
  for (let i = 0; i <= 8; i++) {
    const f = Number(roww[`fired${i}`] || 0);
    wAcc.push(f !== 0 ? Math.trunc((Number(roww[`hit${i}`] || 0) / f) * 100) : 0);
  }
  const f9 = Number(roww.knifefired || 0);
  wAcc.push(f9 !== 0 ? Math.trunc((Number(roww.knifehit || 0) / f9) * 100) : 0);
  const f10 = Number(roww.shockpadfired || 0);
  wAcc.push(f10 !== 0 ? Math.trunc((Number(roww.shockpadhit || 0) / f10) * 100) : 0);
  const expF = Number(roww.c4fired || 0) + Number(roww.claymorefired || 0) + Number(roww.atminefired || 0);
  const expH = Number(roww.c4hit || 0) + Number(roww.claymorehit || 0) + Number(roww.atminehit || 0);
  wAcc.push(expF !== 0 ? Math.trunc((expH / expF) * 100) : 0);
  const f12 = Number(roww.handgrenadefired || 0);
  wAcc.push(f12 !== 0 ? Math.trunc((Number(roww.handgrenadehit || 0) / f12) * 100) : 0);
  wAcc.push(0);

  const expTime = Number(roww.c4time || 0) + Number(roww.claymoretime || 0) + Number(roww.atminetime || 0);
  const expKills = Number(roww.c4kills || 0) + Number(roww.claymorekills || 0) + Number(roww.atminekills || 0);
  const expDeaths = Number(roww.c4deaths || 0) + Number(roww.claymoredeaths || 0) + Number(roww.atminedeaths || 0);

  const vals = Array.of(
    row.id, String(row.name || '').trim(), score, row.joined || 0, row.wins || 0, row.losses || 0,
    row.mode0 || 0, row.mode1 || 0, row.mode2 || 0, time, smoc, row.skillscore || 0, fav.acc,
    kills, row.damageassists || 0, deaths, row.suicides || 0, row.killstreak || 0, row.deathstreak || 0,
    fav.favvi, fav.favoi,
    time > 0 ? ((60 * kills) / time).toFixed(2) : '0.00',
    time > 0 ? ((60 * deaths) / time).toFixed(2) : '0.00',
    time > 0 ? ((60 * score) / time).toFixed(2) : '0.00',
    rounds > 0 ? (kills / rounds).toFixed(2) : '0.00',
    rounds > 0 ? (deaths / rounds).toFixed(2) : '0.00',
    row.teamscore || 0, row.captures || 0, row.captureassists || 0, row.defends || 0,
    row.heals || 0, row.revives || 0, row.ammos || 0, row.repairs || 0, row.targetassists || 0,
    row.driverassists || 0, row.driverspecials || 0, row.cmdscore || 0, row.rank || 0,
    row.kicked || 0, row.rndscore || 0, row.cmdtime || 0, row.banned || 0, row.lastonline || 0,
    fav.vrk, row.sqltime || 0, row.sqmtime || 0, row.lwtime || 0,
    fav.favvk, fav.favok, fav.favvn, fav.favvr, fav.favon, fav.favor,
    fav.favk, fav.favm, fav.favv, fav.favw, 0, 0
  );

  for (let i = 0; i <= 8; i++) vals.push(roww[`time${i}`] || 0);
  vals.push(roww.knifetime || 0, roww.shockpadtime || 0, expTime, roww.handgrenadetime || 0, 0);

  for (let i = 0; i <= 8; i++) vals.push(roww[`kills${i}`] || 0);
  vals.push(roww.knifekills || 0, roww.shockpadkills || 0, expKills, roww.handgrenadekills || 0, 0);

  for (let i = 0; i <= 8; i++) vals.push(roww[`deaths${i}`] || 0);
  vals.push(roww.knifedeaths || 0, roww.shockpaddeaths || 0, expDeaths, roww.handgrenadedeaths || 0, roww.ziplinedeaths || 0);

  vals.push(...wAcc);

  for (let i = 0; i <= 8; i++) vals.push(calcRatio(roww[`time${i}`], roww[`kills${i}`], roww[`deaths${i}`]));
  vals.push(
    calcRatio(roww.knifetime, roww.knifekills, roww.knifedeaths),
    calcRatio(roww.shockpadtime, roww.shockpadkills, roww.shockpaddeaths),
    calcRatio(expTime, expKills, expDeaths),
    calcRatio(roww.handgrenadetime, roww.handgrenadekills, roww.handgrenadedeaths),
    '0:0'
  );

  for (let i = 0; i <= 6; i++) vals.push(rowv[`time${i}`] || 0);
  for (let i = 0; i <= 6; i++) vals.push(rowv[`kills${i}`] || 0);
  for (let i = 0; i <= 6; i++) vals.push(rowv[`deaths${i}`] || 0);
  for (let i = 0; i <= 6; i++) vals.push(calcRatio(rowv[`time${i}`], rowv[`kills${i}`], rowv[`deaths${i}`]));
  for (let i = 0; i <= 6; i++) vals.push(rowv[`rk${i}`] || 0);

  for (let i = 0; i <= 9; i++) vals.push(rowa[`time${i}`] || 0);
  for (let i = 0; i <= 9; i++) vals.push(rowa[`win${i}`] || 0);
  for (let i = 0; i <= 9; i++) vals.push(rowa[`loss${i}`] || 0);
  for (let i = 0; i <= 9; i++) vals.push(rowa[`best${i}`] || 0);

  for (let i = 0; i <= 6; i++) vals.push(rowk[`time${i}`] || 0);
  for (let i = 0; i <= 6; i++) vals.push(rowk[`kills${i}`] || 0);
  for (let i = 0; i <= 6; i++) vals.push(rowk[`deaths${i}`] || 0);
  for (let i = 0; i <= 6; i++) vals.push(calcRatio(rowk[`time${i}`], rowk[`kills${i}`], rowk[`deaths${i}`]));

  if (info.includes('mods-')) {
    vals.push(
      rowa.time10 || 0, rowa.time11 || 0, rowa.time12 || 0, rowa.time13 || 0,
      rowa.win10 || 0, rowa.win11 || 0, rowa.win12 || 0, rowa.win13 || 0,
      rowa.loss10 || 0, rowa.loss11 || 0, rowa.loss12 || 0, rowa.loss13 || 0,
      rowa.brnd10 || 0, rowa.brnd11 || 0, rowa.brnd12 || 0, rowa.brnd13 || 0,
      rowa.best10 || 0, rowa.best11 || 0, rowa.best12 || 0, rowa.best13 || 0,
      rowa.worst10 || 0, rowa.worst11 || 0, rowa.worst12 || 0, rowa.worst13 || 0
    );
  }

  if (info.includes('mng-')) {
    const [mRows] = await conn.query('SELECT * FROM `maps` WHERE `id` = ?', Array.of(pid));
    const mapById = new Map(mRows.map((m) => Array.of(Number(m.mapid), m)));
    for (const fld of Array.of('time', 'win', 'loss', 'best', 'worst')) {
      for (const mid of MNG_MAP_IDS) vals.push(mapById.get(mid)?.[fld] || 0);
    }
    for (let i = 0; i <= 9; i++) vals.push(rowa[`brnd${i}`] || 0);
    for (let i = 0; i <= 9; i++) vals.push(rowa[`best${i}`] || 0);
    for (let i = 0; i < 10; i++) vals.push('');
    vals.push(
      roww.c4time || 0, roww.claymoretime || 0, roww.atminetime || 0,
      roww.tacticaltime || 0, roww.grapplinghooktime || 0, roww.ziplinetime || 0,
      roww.c4kills || 0, roww.claymorekills || 0, roww.atminekills || 0,
      roww.c4deaths || 0, roww.claymoredeaths || 0, roww.atminedeaths || 0,
      roww.ziplinedeaths || 0, roww.grapplinghookdeaths || 0,
      roww.tacticaldeployed || 0, roww.grapplinghookdeployed || 0, roww.ziplinedeployed || 0,
      roww.c4fired || 0, roww.claymorefired || 0, roww.atminefired || 0,
      roww.c4hit || 0, roww.claymorehit || 0, roww.atminehit || 0,
      hideCountry ? 'xx' : (row.country || 'xx'),
      row.teamkills || 0, row.teamdamage || 0, row.teamvehicledamage || 0
    );
    if (info.includes('cmap-') && usermaps.length > 0) {
      for (const fld of Array.of('time', 'win', 'loss', 'best', 'worst')) {
        for (const uid of usermaps) vals.push(mapById.get(uid)?.[fld] || 0);
      }
    }
  }

  return buildAspOutput(head, `D\t${vals.join('\t')}\n`, transpose);
}
