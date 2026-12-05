export function denominator(x, y) {
  let a = Math.abs(Number(x || 0));
  let b = Math.abs(Number(y || 0));
  while (b !== 0) {
    const rem = a % b;
    a = b;
    b = rem;
  }
  return a || 1;
}

export function calcRatio(timeVal, killsVal, deathsVal) {
  const t = Number(timeVal || 0);
  const k = Number(killsVal || 0);
  const d = Number(deathsVal || 0);
  if (!t) return '0';
  if (d !== 0) {
    const den = denominator(k, d);
    return `${k / den}:${d / den}`;
  }
  return `${k}:0`;
}

export function aspError(message) {
  const now = Math.floor(Date.now() / 1000);
  const body = `E\nH\tasof\terr\nD\t${now}\t${message}\n`;
  const num = body.replace(/[\t\n]/g, '').length;
  return new Response(`${body}$\t${num}\t$`, {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export function buildAspOutput(head, out, transpose = 0) {
  const now = Math.floor(Date.now() / 1000);
  if (Number(transpose)) {
    const lines = `${head.trimEnd()}\n${out.trimEnd()}`.split('\n');
    const keys = (lines.at(3) || '').split('\t');
    const vals = (lines.at(4) || '').split('\t');
    let trans = `O\nH\tD\nasof\t${now}\n`;
    for (let i = 0; i < keys.length; i++) {
      trans += `${keys.at(i)}\t${vals.at(i) ?? ''}\n`;
    }
    const cleanTrans = trans.trimEnd();
    const num = cleanTrans.replace(/[\t\n]/g, '').length;
    return `${cleanTrans}\n$\t${num}\t$`;
  }

  const cleanHead = head.trimEnd();
  const cleanOut = out.trimEnd();
  const combined = cleanOut ? `${cleanHead}\n${cleanOut}` : cleanHead;
  const num = combined.replace(/[\t\n]/g, '').length;
  return `${combined}\n$\t${num}\t$`;
}

export async function getFavoritesAndCombat(conn, pid, roww, rowv, whereFilter) {
  const pidsAsNames = (process.env.BFHQ_PIDS_AS_NAMES || '0') === '1';

  // Overall accuracy
  let accSum = 0;
  let accCount = 0;
  for (let i = 0; i <= 8; i++) {
    const f = Number(roww[`fired${i}`] || 0);
    if (f !== 0) {
      accSum += (Number(roww[`hit${i}`] || 0) / f) * 100;
      accCount++;
    }
  }
  const specAcc = Array.of(
    Array.of('knifehit', 'knifefired'),
    Array.of('shockpadhit', 'shockpadfired'),
    Array.of('c4hit', 'c4fired'),
    Array.of('claymorehit', 'claymorefired'),
    Array.of('atminehit', 'atminefired'),
    Array.of('handgrenadehit', 'handgrenadefired')
  );
  for (const pair of specAcc) {
    const f = Number(roww[pair.at(1)] || 0);
    if (f !== 0) {
      accSum += (Number(roww[pair.at(0)] || 0) / f) * 100;
      accCount++;
    }
  }
  const acc = accCount > 0 ? (accSum / accCount).toFixed(2) : '0.00';

  // Favorite opponent (nemesis)
  let favoi = ' ', favon = ' ', favor = ' ', favok = '0';
  const [oppRows] = await conn.query(
    'SELECT `attacker`, `count` FROM `kills` WHERE `victim` = ? ORDER BY `count` DESC LIMIT 1',
    Array.of(pid)
  );
  if (oppRows.length > 0) {
    const attId = Number(oppRows.at(0).attacker);
    const [pOpp] = await conn.query(
      `SELECT \`id\`, \`name\`, \`rank\` FROM \`player\` WHERE \`id\` = ? ${whereFilter}`,
      Array.of(attId)
    );
    if (pOpp.length > 0) {
      favoi = attId;
      favok = Number(oppRows.at(0).count || 0);
      favon = pidsAsNames ? String(pOpp.at(0).id) : String(pOpp.at(0).name || '').trim();
      favor = Number(pOpp.at(0).rank || 0);
    }
  }

  // Favorite victim
  let favvi = ' ', favvn = ' ', favvr = ' ', favvk = '0';
  const [vicRows] = await conn.query(
    'SELECT `victim`, `count` FROM `kills` WHERE `attacker` = ? ORDER BY `count` DESC LIMIT 1',
    Array.of(pid)
  );
  if (vicRows.length > 0) {
    const vicId = Number(vicRows.at(0).victim);
    const [pVic] = await conn.query(
      `SELECT \`id\`, \`name\`, \`rank\` FROM \`player\` WHERE \`id\` = ? ${whereFilter}`,
      Array.of(vicId)
    );
    if (pVic.length > 0) {
      favvi = vicId;
      favvk = Number(vicRows.at(0).count || 0);
      favvn = pidsAsNames ? String(pVic.at(0).id) : String(pVic.at(0).name || '').trim();
      favvr = Number(pVic.at(0).rank || 0);
    }
  }

  // Favorite kit
  const [kitTimeRows] = await conn.query(
    'SELECT `time0`, `time1`, `time2`, `time3`, `time4`, `time5`, `time6` FROM `kits` WHERE `id` = ?',
    Array.of(pid)
  );
  let favk = 0;
  if (kitTimeRows.length > 0) {
    let bestT = -1;
    for (let i = 0; i <= 6; i++) {
      const t = Number(kitTimeRows.at(0)[`time${i}`] || 0);
      if (t > bestT) { bestT = t; favk = i; }
    }
  }

  // Favorite map
  const [favMapRows] = await conn.query(
    'SELECT `mapid` FROM `maps` WHERE `id` = ? ORDER BY `time` DESC LIMIT 1',
    Array.of(pid)
  );
  const favm = favMapRows.length > 0 ? Number(favMapRows.at(0).mapid) : 0;

  // Favorite vehicle
  let favv = '-1';
  let bestVehT = 0;
  for (let i = 0; i <= 6; i++) {
    const t = Number(rowv[`time${i}`] || 0);
    if (t > bestVehT) { bestVehT = t; favv = String(i); }
  }

  // Road kills
  let vrk = 0;
  for (let i = 0; i <= 6; i++) vrk += Number(rowv[`rk${i}`] || 0);

  // Favorite weapon
  const weaTimes = Array.of(
    Array.of(0, Number(roww.time0 || 0)), Array.of(1, Number(roww.time1 || 0)),
    Array.of(2, Number(roww.time2 || 0)), Array.of(3, Number(roww.time3 || 0)),
    Array.of(4, Number(roww.time4 || 0)), Array.of(5, Number(roww.time5 || 0)),
    Array.of(6, Number(roww.time6 || 0)), Array.of(7, Number(roww.time7 || 0)),
    Array.of(8, Number(roww.time8 || 0)), Array.of(9, Number(roww.knifetime || 0)),
    Array.of(10, Number(roww.shockpadtime || 0)),
    Array.of(11, Number(roww.c4time || 0) + Number(roww.claymoretime || 0) + Number(roww.atminetime || 0)),
    Array.of(12, Number(roww.handgrenadetime || 0))
  );
  let favw = 0;
  let bestWeaT = -1;
  for (const pair of weaTimes) {
    if (pair.at(1) > bestWeaT) { bestWeaT = pair.at(1); favw = pair.at(0); }
  }

  return { acc, favoi, favon, favor, favok, favvi, favvn, favvr, favvk, favk, favm, favv, vrk, favw };
}
