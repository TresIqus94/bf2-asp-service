import { intVal } from './parser';

export async function updatePlayerSubTables(conn, ctx) {
  const { data, gooddata, x, pid, army, ctime, wins, losses, mapid } = ctx;
  const rs = intVal(data, `rs_${x}`, 0);

  // 1. Army (0..13)
  const [armyRows] = await conn.query('SELECT * FROM `army` WHERE `id` = ? LIMIT 1', Array.of(pid));
  if (armyRows.length === 0) {
    const cols = Array.of('`id`');
    const vals = Array.of(pid);
    for (let a = 0; a < 14; a++) {
      cols.push(`\`time${a}\``);
      vals.push(intVal(data, `ta${a}_${x}`, 0));
    }
    if (army < 14) {
      cols.push(`\`win${army}\``, `\`loss${army}\``, `\`score${army}\``, `\`best${army}\``, `\`worst${army}\``);
      vals.push(wins, losses, rs, rs, rs);
    }
    await conn.query(`INSERT INTO \`army\` (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, vals);
  } else {
    const aRow = armyRows.at(0);
    const sets = Array.of();
    const vals = Array.of();
    for (let a = 0; a < 14; a++) {
      sets.push(`\`time${a}\` = \`time${a}\` + ?`);
      vals.push(intVal(data, `ta${a}_${x}`, 0));
    }
    if (army < 14) {
      sets.push(
        `\`win${army}\` = \`win${army}\` + ?`,
        `\`loss${army}\` = \`loss${army}\` + ?`,
        `\`score${army}\` = \`score${army}\` + ?`,
        `\`best${army}\` = ?`,
        `\`worst${army}\` = ?`
      );
      vals.push(wins, losses, rs, Math.max(Number(aRow[`best${army}`] || 0), rs), Math.min(Number(aRow[`worst${army}`] || 0), rs));
    }
    vals.push(pid);
    await conn.query(`UPDATE \`army\` SET ${sets.join(', ')} WHERE \`id\` = ?`, vals);
  }

  // 2. Kills (Nemesis / Victim)
  for (let t = 0; t < gooddata.length - 3; t++) {
    if (gooddata.at(t) === `mvns_${x}`) {
      const victimPid = parseInt(gooddata.at(t + 1), 10);
      const vCount = parseInt(gooddata.at(t + 3), 10);
      if (victimPid > 0 && vCount > 0) {
        const [kRows] = await conn.query(
          'SELECT `count` FROM `kills` WHERE `attacker` = ? AND `victim` = ? LIMIT 1',
          Array.of(pid, victimPid)
        );
        if (kRows.length === 0) {
          await conn.query('INSERT INTO `kills` VALUES (?, ?, ?)', Array.of(pid, victimPid, vCount));
        } else {
          const newCount = Math.max(Number(kRows.at(0).count || 0), vCount);
          await conn.query('UPDATE `kills` SET `count` = ? WHERE `attacker` = ? AND `victim` = ?', Array.of(newCount, pid, victimPid));
        }
      }
    }
  }

  // 3. Vehicles (0..6 + timepara)
  const [vehExists] = await conn.query('SELECT COUNT(`id`) AS cnt FROM `vehicles` WHERE `id` = ?', Array.of(pid));
  const vCols = Array.of();
  const vVals = Array.of();
  for (let v = 0; v < 7; v++) {
    vCols.push(`time${v}`, `kills${v}`, `deaths${v}`, `rk${v}`);
    vVals.push(intVal(data, `tv${v}_${x}`), intVal(data, `kv${v}_${x}`), intVal(data, `bv${v}_${x}`), intVal(data, `kvr${v}_${x}`));
  }
  vCols.push('timepara');
  vVals.push(intVal(data, `tvp_${x}`));

  if (Number(vehExists.at(0).cnt) === 0) {
    await conn.query(
      `INSERT INTO \`vehicles\` (\`id\`, ${vCols.map((c) => `\`${c}\``).join(', ')}) VALUES (?, ${vCols.map(() => '?').join(', ')})`,
      Array.of(pid, ...vVals)
    );
  } else {
    await conn.query(
      `UPDATE \`vehicles\` SET ${vCols.map((c) => `\`${c}\` = \`${c}\` + ?`).join(', ')} WHERE \`id\` = ?`,
      Array.of(...vVals, pid)
    );
  }

  // 4. Kits (0..6)
  const [kitExists] = await conn.query('SELECT COUNT(`id`) AS cnt FROM `kits` WHERE `id` = ?', Array.of(pid));
  const kCols = Array.of();
  const kVals = Array.of();
  for (let k = 0; k < 7; k++) {
    kCols.push(`time${k}`, `kills${k}`, `deaths${k}`);
    kVals.push(intVal(data, `tk${k}_${x}`), intVal(data, `kk${k}_${x}`), intVal(data, `dk${k}_${x}`));
  }

  if (Number(kitExists.at(0).cnt) === 0) {
    await conn.query(
      `INSERT INTO \`kits\` (\`id\`, ${kCols.map((c) => `\`${c}\``).join(', ')}) VALUES (?, ${kCols.map(() => '?').join(', ')})`,
      Array.of(pid, ...kVals)
    );
  } else {
    await conn.query(
      `UPDATE \`kits\` SET ${kCols.map((c) => `\`${c}\` = \`${c}\` + ?`).join(', ')} WHERE \`id\` = ?`,
      Array.of(...kVals, pid)
    );
  }

  // 5. Weapons
  const isXpack = data.v === 'xpack';
  const wPairs = Array.of(
    Array.of('time0', intVal(data, `tw0_${x}`)), Array.of('time1', intVal(data, `tw1_${x}`)), Array.of('time2', intVal(data, `tw2_${x}`)),
    Array.of('time3', intVal(data, `tw3_${x}`)), Array.of('time4', intVal(data, `tw4_${x}`)), Array.of('time5', intVal(data, `tw5_${x}`)),
    Array.of('time6', intVal(data, `tw6_${x}`)), Array.of('time7', intVal(data, `tw7_${x}`)), Array.of('time8', intVal(data, `tw8_${x}`)),
    Array.of('knifetime', intVal(data, `te0_${x}`)), Array.of('c4time', intVal(data, `te1_${x}`)),
    Array.of('handgrenadetime', intVal(data, `te3_${x}`)), Array.of('claymoretime', intVal(data, `te2_${x}`)),
    Array.of('shockpadtime', intVal(data, `te4_${x}`)), Array.of('atminetime', intVal(data, `te5_${x}`)),
    Array.of('tacticaltime', isXpack ? intVal(data, `te6_${x}`) : 0),
    Array.of('grapplinghooktime', isXpack ? intVal(data, `te7_${x}`) : 0),
    Array.of('ziplinetime', isXpack ? intVal(data, `te8_${x}`) : 0),
    Array.of('kills0', intVal(data, `kw0_${x}`)), Array.of('kills1', intVal(data, `kw1_${x}`)), Array.of('kills2', intVal(data, `kw2_${x}`)),
    Array.of('kills3', intVal(data, `kw3_${x}`)), Array.of('kills4', intVal(data, `kw4_${x}`)), Array.of('kills5', intVal(data, `kw5_${x}`)),
    Array.of('kills6', intVal(data, `kw6_${x}`)), Array.of('kills7', intVal(data, `kw7_${x}`)), Array.of('kills8', intVal(data, `kw8_${x}`)),
    Array.of('knifekills', intVal(data, `ke0_${x}`)), Array.of('c4kills', intVal(data, `ke1_${x}`)),
    Array.of('handgrenadekills', intVal(data, `ke3_${x}`)), Array.of('claymorekills', intVal(data, `ke2_${x}`)),
    Array.of('shockpadkills', intVal(data, `ke4_${x}`)), Array.of('atminekills', intVal(data, `ke5_${x}`)),
    Array.of('deaths0', intVal(data, `bw0_${x}`)), Array.of('deaths1', intVal(data, `bw1_${x}`)), Array.of('deaths2', intVal(data, `bw2_${x}`)),
    Array.of('deaths3', intVal(data, `bw3_${x}`)), Array.of('deaths4', intVal(data, `bw4_${x}`)), Array.of('deaths5', intVal(data, `bw5_${x}`)),
    Array.of('deaths6', intVal(data, `bw6_${x}`)), Array.of('deaths7', intVal(data, `bw7_${x}`)), Array.of('deaths8', intVal(data, `bw8_${x}`)),
    Array.of('knifedeaths', intVal(data, `be0_${x}`)), Array.of('c4deaths', intVal(data, `be1_${x}`)),
    Array.of('handgrenadedeaths', intVal(data, `be3_${x}`)), Array.of('claymoredeaths', intVal(data, `be2_${x}`)),
    Array.of('shockpaddeaths', intVal(data, `be4_${x}`)), Array.of('atminedeaths', intVal(data, `be5_${x}`)),
    Array.of('ziplinedeaths', isXpack ? intVal(data, `be8_${x}`) : 0),
    Array.of('grapplinghookdeaths', isXpack ? intVal(data, `be9_${x}`) : 0),
    Array.of('tacticaldeployed', isXpack ? intVal(data, `de6_${x}`) : 0),
    Array.of('grapplinghookdeployed', isXpack ? intVal(data, `de7_${x}`) : 0),
    Array.of('ziplinedeployed', isXpack ? intVal(data, `de8_${x}`) : 0),
    Array.of('fired0', intVal(data, `sw0_${x}`)), Array.of('fired1', intVal(data, `sw1_${x}`)), Array.of('fired2', intVal(data, `sw2_${x}`)),
    Array.of('fired3', intVal(data, `sw3_${x}`)), Array.of('fired4', intVal(data, `sw4_${x}`)), Array.of('fired5', intVal(data, `sw5_${x}`)),
    Array.of('fired6', intVal(data, `sw6_${x}`)), Array.of('fired7', intVal(data, `sw7_${x}`)), Array.of('fired8', intVal(data, `sw8_${x}`)),
    Array.of('knifefired', intVal(data, `se0_${x}`)), Array.of('c4fired', intVal(data, `se1_${x}`)),
    Array.of('claymorefired', intVal(data, `se2_${x}`)), Array.of('handgrenadefired', intVal(data, `se3_${x}`)),
    Array.of('shockpadfired', intVal(data, `se4_${x}`)), Array.of('atminefired', intVal(data, `se5_${x}`)),
    Array.of('hit0', intVal(data, `hw0_${x}`)), Array.of('hit1', intVal(data, `hw1_${x}`)), Array.of('hit2', intVal(data, `hw2_${x}`)),
    Array.of('hit3', intVal(data, `hw3_${x}`)), Array.of('hit4', intVal(data, `hw4_${x}`)), Array.of('hit5', intVal(data, `hw5_${x}`)),
    Array.of('hit6', intVal(data, `hw6_${x}`)), Array.of('hit7', intVal(data, `hw7_${x}`)), Array.of('hit8', intVal(data, `hw8_${x}`)),
    Array.of('knifehit', intVal(data, `he0_${x}`)), Array.of('c4hit', intVal(data, `he1_${x}`)),
    Array.of('claymorehit', intVal(data, `he2_${x}`)), Array.of('handgrenadehit', intVal(data, `he3_${x}`)),
    Array.of('shockpadhit', intVal(data, `he4_${x}`)), Array.of('atminehit', intVal(data, `he5_${x}`))
  );

  const [weaExists] = await conn.query('SELECT COUNT(`id`) AS cnt FROM `weapons` WHERE `id` = ?', Array.of(pid));
  if (Number(weaExists.at(0).cnt) === 0) {
    await conn.query(
      `INSERT INTO \`weapons\` (\`id\`, ${wPairs.map((p) => `\`${p.at(0)}\``).join(', ')}) VALUES (?, ${wPairs.map(() => '?').join(', ')})`,
      Array.of(pid, ...wPairs.map((p) => p.at(1)))
    );
  } else {
    await conn.query(
      `UPDATE \`weapons\` SET ${wPairs.map((p) => `\`${p.at(0)}\` = \`${p.at(0)}\` + ?`).join(', ')} WHERE \`id\` = ?`,
      Array.of(...wPairs.map((p) => p.at(1)), pid)
    );
  }

  // 6. Maps
  const [mapRows] = await conn.query('SELECT `best`, `worst` FROM `maps` WHERE `id` = ? AND `mapid` = ? LIMIT 1', Array.of(pid, mapid));
  if (mapRows.length === 0) {
    await conn.query(
      'INSERT INTO `maps` (`id`, `mapid`, `time`, `win`, `loss`, `best`, `worst`) VALUES (?, ?, ?, ?, ?, ?, ?)',
      Array.of(pid, mapid, ctime, wins, losses, rs, rs)
    );
  } else {
    const mRow = mapRows.at(0);
    await conn.query(
      'UPDATE `maps` SET `time` = `time` + ?, `win` = `win` + ?, `loss` = `loss` + ?, `best` = ?, `worst` = ? WHERE `id` = ? AND `mapid` = ?',
      Array.of(ctime, wins, losses, Math.max(Number(mRow.best || 0), rs), Math.min(Number(mRow.worst || 0), rs), pid, mapid)
    );
  }
}
