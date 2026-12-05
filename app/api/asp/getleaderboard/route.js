import db from '@/lib/db';
import { formatAspResponse } from '@/lib/aspFormatter';

function aspSyntaxError(message) {
  const now = Math.floor(Date.now() / 1000);
  const body = `E\nH\tasof\terr\nD\t${now}\t${message}\n`;
  const num = body.replace(/[\t\n]/g, '').length;
  return new Response(`${body}$\t${num}\t$`, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function buildWhereFilter() {
  const clauses = Array.of('1');
  if ((process.env.BFHQ_HIDE_BOTS || '1') === '1') {
    clauses.push('player.isbot = 0');
  }
  if ((process.env.BFHQ_HIDE_HIDDEN_PLAYERS || '1') === '1') {
    clauses.push('player.hidden = 0');
  }
  const pidStart = parseInt(process.env.BFHQ_HIDE_PIDS_START || '0', 10);
  if (pidStart > 0) {
    clauses.push(`player.id >= ${pidStart}`);
  }
  const pidEnd = parseInt(process.env.BFHQ_HIDE_PIDS_END || '0', 10);
  if (pidEnd > 0) {
    clauses.push(`player.id <= ${pidEnd}`);
  }
  return clauses.join(' AND ');
}

function formatName(row) {
  return (process.env.BFHQ_PIDS_AS_NAMES || '0') === '1'
    ? String(row.id)
    : String(row.name || '').trim();
}

function formatCountry(row) {
  return (process.env.BFHQ_HIDE_COUNTRY || '0') === '1'
    ? 'xx'
    : String(row.country || 'xx').toUpperCase();
}

function formatRisingStarDate(unixTs) {
  const d = new Date(Number(unixTs || 0) * 1000);
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const yy = String(d.getUTCFullYear()).slice(-2);
  let hours = d.getUTCHours();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const hh = String(hours).padStart(2, '0');
  const mins = String(d.getUTCMinutes()).padStart(2, '0');
  return `${mm}/${dd}/${yy} ${hh}:${mins}:00 ${ampm}`;
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const type = (searchParams.get('type') || '').trim();

  if (!type) {
    return aspSyntaxError('Invalid Syntax!');
  }

  const id = (searchParams.get('id') || '').trim();
  const pid = searchParams.get('pid') ? parseInt(searchParams.get('pid'), 10) : 0;
  const after = parseInt(searchParams.get('after') || '0', 10);
  const before = parseInt(searchParams.get('before') || '0', 10);
  let pos = Math.max(parseInt(searchParams.get('pos') || '1', 10), 1);
  const min = Math.max(pos - 1 - before, 0);
  const max = Math.max(after + 1, 1);

  const WHERE = buildWhereFilter();
  const now = Math.floor(Date.now() / 1000);

  try {
    if (type === 'score') {
      if (id === 'overall') {
        const [[cntRow]] = await db.query(
          `SELECT COUNT(\`id\`) AS cnt FROM \`player\` WHERE ${WHERE} AND \`score\` > 0`
        );
        const count = Number(cntRow?.cnt || 0);
        const headers = Array.of('n', 'pid', 'nick', 'score', 'totaltime', 'playerrank', 'countrycode');

        if (!pid) {
          const [rows] = await db.query(
            `SELECT \`id\`, \`name\`, \`rank\`, \`country\`, \`time\`, \`score\` FROM \`player\` WHERE ${WHERE} AND \`score\` > 0 ORDER BY \`score\` DESC, \`name\` DESC LIMIT ?, ?`,
            Array.of(min, max)
          );
          const outRows = rows.map((r) =>
            Array.of(pos++, Number(r.id), formatName(r), Number(r.score || 0), Number(r.time || 0), Number(r.rank || 0), formatCountry(r))
          );
          return formatAspResponse(
            Array.of(
              { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
              { headers, rows: outRows }
            )
          );
        }

        const [rows] = await db.query(
          `SELECT \`id\`, \`name\`, \`rank\`, \`country\`, \`time\`, \`score\` FROM \`player\` WHERE ${WHERE} AND \`score\` > 0 ORDER BY \`score\` DESC, \`name\` DESC`
        );
        const outRows = Array.of();
        for (const r of rows) {
          if (Number(r.id) === pid) {
            outRows.push(
              Array.of(pos++, Number(r.id), formatName(r), Number(r.score || 0), Number(r.time || 0), Number(r.rank || 0), formatCountry(r))
            );
            break;
          }
          pos++;
        }
        return formatAspResponse(
          Array.of(
            { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
            { headers, rows: outRows }
          )
        );
      }

      if (id === 'commander') {
        const [[cntRow]] = await db.query(
          `SELECT COUNT(\`id\`) AS cnt FROM \`player\` WHERE ${WHERE} AND \`cmdscore\` > 0`
        );
        const count = Number(cntRow?.cnt || 0);
        const headers = Array.of('n', 'pid', 'nick', 'coscore', 'cotime', 'playerrank', 'countrycode');

        if (!pid) {
          const [rows] = await db.query(
            `SELECT \`id\`, \`name\`, \`rank\`, \`country\`, \`cmdtime\`, \`cmdscore\` FROM \`player\` WHERE ${WHERE} AND \`cmdscore\` > 0 ORDER BY \`cmdscore\` DESC, \`name\` DESC LIMIT ?, ?`,
            Array.of(min, max)
          );
          const outRows = rows.map((r) =>
            Array.of(pos++, Number(r.id), formatName(r), Number(r.cmdscore || 0), Number(r.cmdtime || 0), Number(r.rank || 0), formatCountry(r))
          );
          return formatAspResponse(
            Array.of(
              { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
              { headers, rows: outRows }
            )
          );
        }

        const [rows] = await db.query(
          `SELECT \`id\`, \`name\`, \`rank\`, \`country\`, \`cmdtime\`, \`cmdscore\` FROM \`player\` WHERE ${WHERE} AND \`cmdscore\` > 0 ORDER BY \`cmdscore\` DESC, \`name\` DESC`
        );
        const outRows = Array.of();
        for (const r of rows) {
          if (Number(r.id) === pid) {
            outRows.push(
              Array.of(pos++, pid, formatName(r), Number(r.cmdscore || 0), Number(r.cmdtime || 0), Number(r.rank || 0), formatCountry(r))
            );
            break;
          }
          pos++;
        }
        return formatAspResponse(
          Array.of(
            { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
            { headers, rows: outRows }
          )
        );
      }
      if (id === 'team') {
        const [[cntRow]] = await db.query(
          `SELECT COUNT(\`id\`) AS cnt FROM \`player\` WHERE ${WHERE} AND \`teamscore\` > 0`
        );
        const count = Number(cntRow?.cnt || 0);
        const headers = Array.of('n', 'pid', 'nick', 'teamscore', 'totaltime', 'playerrank', 'countrycode');

        if (!pid) {
          const [rows] = await db.query(
            `SELECT \`id\`, \`name\`, \`rank\`, \`country\`, \`time\`, \`teamscore\` FROM \`player\` WHERE ${WHERE} AND \`teamscore\` > 0 ORDER BY \`teamscore\` DESC, \`name\` DESC LIMIT ?, ?`,
            Array.of(min, max)
          );
          const outRows = rows.map((r) =>
            Array.of(pos++, Number(r.id), formatName(r), Number(r.teamscore || 0), Number(r.time || 0), Number(r.rank || 0), formatCountry(r))
          );
          return formatAspResponse(
            Array.of(
              { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
              { headers, rows: outRows }
            )
          );
        }

        const [rows] = await db.query(
          `SELECT \`id\`, \`name\`, \`rank\`, \`country\`, \`time\`, \`teamscore\` FROM \`player\` WHERE ${WHERE} AND \`teamscore\` > 0 ORDER BY \`teamscore\` DESC, \`name\` DESC`
        );
        const outRows = Array.of();
        for (const r of rows) {
          if (Number(r.id) === pid) {
            outRows.push(
              Array.of(pos++, pid, formatName(r), Number(r.teamscore || 0), Number(r.time || 0), Number(r.rank || 0), formatCountry(r))
            );
            break;
          }
          pos++;
        }
        return formatAspResponse(
          Array.of(
            { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
            { headers, rows: outRows }
          )
        );
      }

      if (id === 'combat') {
        const [[cntRow]] = await db.query(
          `SELECT COUNT(\`id\`) AS cnt FROM \`player\` WHERE ${WHERE} AND \`skillscore\` > 0`
        );
        const count = Number(cntRow?.cnt || 0);
        const headers = Array.of('n', 'pid', 'nick', 'score', 'totalkills', 'totaltime', 'playerrank', 'countrycode');

        if (!pid) {
          const [rows] = await db.query(
            `SELECT \`id\`, \`name\`, \`rank\`, \`country\`, \`time\`, \`kills\`, \`skillscore\` FROM \`player\` WHERE ${WHERE} AND \`skillscore\` > 0 ORDER BY \`skillscore\` DESC, \`name\` DESC LIMIT ?, ?`,
            Array.of(min, max)
          );
          const outRows = rows.map((r) =>
            Array.of(pos++, Number(r.id), formatName(r), Number(r.skillscore || 0), Number(r.kills || 0), Number(r.time || 0), Number(r.rank || 0), formatCountry(r))
          );
          return formatAspResponse(
            Array.of(
              { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
              { headers, rows: outRows }
            )
          );
        }

        const [rows] = await db.query(
          `SELECT \`id\`, \`name\`, \`rank\`, \`country\`, \`time\`, \`kills\`, \`skillscore\` FROM \`player\` WHERE ${WHERE} AND \`skillscore\` > 0 ORDER BY \`skillscore\` DESC, \`name\` DESC`
        );
        const outRows = Array.of();
        for (const r of rows) {
          if (Number(r.id) === pid) {
            outRows.push(
              Array.of(pos++, pid, formatName(r), Number(r.skillscore || 0), Number(r.kills || 0), Number(r.time || 0), Number(r.rank || 0), formatCountry(r))
            );
            break;
          }
          pos++;
        }
        return formatAspResponse(
          Array.of(
            { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
            { headers, rows: outRows }
          )
        );
      }
    }

    if (type === 'risingstar') {
      const [[cntRow]] = await db.query(
        `SELECT COUNT(DISTINCT(h.\`id\`)) AS cnt FROM \`player_history\` h INNER JOIN player ON player.id = h.id WHERE ${WHERE} AND h.\`score\` > 0 AND h.\`timestamp\` >= (UNIX_TIMESTAMP() - (60*60*24*7))`
      );
      const count = Number(cntRow?.cnt || 0);
      const headers = Array.of('n', 'pid', 'nick', 'weeklyscore', 'totaltime', 'date', 'playerrank', 'countrycode');

      if (!pid) {
        const [rows] = await db.query(
          `SELECT player.id, player.name, player.rank, player.country, player.time, SUM(h.score) AS weeklyscore, player.joined
           FROM player JOIN player_history AS h ON player.id = h.id
           WHERE ${WHERE} AND h.score > 0 AND h.timestamp >= (UNIX_TIMESTAMP() - (60*60*24*7))
           GROUP BY player.id
           ORDER BY weeklyscore DESC, name DESC
           LIMIT ?, ?`,
          Array.of(min, max)
        );
        const outRows = rows.map((r) =>
          Array.of(pos++, Number(r.id), formatName(r), Number(r.weeklyscore || 0), Number(r.time || 0), formatRisingStarDate(r.joined), Number(r.rank || 0), formatCountry(r))
        );
        return formatAspResponse(
          Array.of(
            { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
            { headers, rows: outRows }
          )
        );
      }

      const [rows] = await db.query(
        `SELECT player.id, player.name, player.rank, player.country, player.time, SUM(h.score) AS weeklyscore, player.joined
         FROM player JOIN player_history AS h ON player.id = h.id
         WHERE ${WHERE} AND h.score > 0 AND h.timestamp >= (UNIX_TIMESTAMP() - (60*60*24*7))
         GROUP BY player.id
         ORDER BY weeklyscore DESC, name DESC`
      );
      const outRows = Array.of();
      for (const r of rows) {
        if (Number(r.id) === pid) {
          outRows.push(
            Array.of(pos++, pid, formatName(r), Number(r.weeklyscore || 0), Number(r.time || 0), formatRisingStarDate(r.joined), Number(r.rank || 0), formatCountry(r))
          );
          break;
        }
        pos++;
      }
      return formatAspResponse(
        Array.of(
          { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
          { headers, rows: outRows }
        )
      );
    }
    if (type === 'kit') {
      const kitId = Math.min(Math.max(parseInt(id, 10) || 0, 0), 6);
      const [[cntRow]] = await db.query(
        `SELECT COUNT(k.id) AS cnt FROM kits k INNER JOIN player ON player.id = k.id WHERE ${WHERE} AND \`kills${kitId}\` > 0`
      );
      const count = Number(cntRow?.cnt || 0);
      const headers = Array.of('n', 'pid', 'nick', 'killswith', 'deathsby', 'timeplayed', 'playerrank', 'countrycode');

      if (!pid) {
        const [rows] = await db.query(
          `SELECT player.id AS id, name, rank, country, kills${kitId} AS kills, deaths${kitId} AS deaths, time${kitId} AS time
           FROM player INNER JOIN kits ON player.id = kits.id
           WHERE ${WHERE} AND kills${kitId} > 0
           ORDER BY kills${kitId} DESC, name DESC
           LIMIT ?, ?`,
          Array.of(min, max)
        );
        const outRows = rows.map((r) =>
          Array.of(pos++, Number(r.id), formatName(r), Number(r.kills || 0), Number(r.deaths || 0), Number(r.time || 0), Number(r.rank || 0), formatCountry(r))
        );
        return formatAspResponse(
          Array.of(
            { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
            { headers, rows: outRows }
          )
        );
      }

      const [rows] = await db.query(
        `SELECT player.id AS id, name, rank, country, kills${kitId} AS kills, deaths${kitId} AS deaths, time${kitId} AS time
         FROM player INNER JOIN kits ON player.id = kits.id
         WHERE ${WHERE} AND kills${kitId} > 0
         ORDER BY kills${kitId} DESC, name DESC`
      );
      const outRows = Array.of();
      for (const r of rows) {
        if (Number(r.id) === pid) {
          outRows.push(
            Array.of(pos++, pid, formatName(r), Number(r.kills || 0), Number(r.deaths || 0), Number(r.time || 0), Number(r.rank || 0), formatCountry(r))
          );
          break;
        }
        pos++;
      }
      return formatAspResponse(
        Array.of(
          { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
          { headers, rows: outRows }
        )
      );
    }

    if (type === 'vehicle') {
      const vehId = Math.min(Math.max(parseInt(id, 10) || 0, 0), 6);
      const [[cntRow]] = await db.query(
        `SELECT COUNT(v.id) AS cnt FROM vehicles v INNER JOIN player ON player.id = v.id WHERE ${WHERE} AND \`kills${vehId}\` > 0`
      );
      const count = Number(cntRow?.cnt || 0);
      // EA intentional typo: detahsby
      const headers = Array.of('n', 'pid', 'nick', 'killswith', 'detahsby', 'timeused', 'playerrank', 'countrycode');

      if (!pid) {
        const [rows] = await db.query(
          `SELECT player.id AS id, name, rank, country, kills${vehId} AS kills, deaths${vehId} AS deaths, time${vehId} AS time
           FROM player INNER JOIN vehicles ON player.id = vehicles.id
           WHERE ${WHERE} AND kills${vehId} > 0
           ORDER BY kills${vehId} DESC, name DESC
           LIMIT ?, ?`,
          Array.of(min, max)
        );
        const outRows = rows.map((r) =>
          Array.of(pos++, Number(r.id), formatName(r), Number(r.kills || 0), Number(r.deaths || 0), Number(r.time || 0), Number(r.rank || 0), formatCountry(r))
        );
        return formatAspResponse(
          Array.of(
            { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
            { headers, rows: outRows }
          )
        );
      }

      const [rows] = await db.query(
        `SELECT player.id AS id, name, rank, country, kills${vehId} AS kills, deaths${vehId} AS deaths, time${vehId} AS time
         FROM player INNER JOIN vehicles ON player.id = vehicles.id
         WHERE ${WHERE} AND kills${vehId} > 0
         ORDER BY kills${vehId} DESC, name DESC`
      );
      const outRows = Array.of();
      for (const r of rows) {
        if (Number(r.id) === pid) {
          outRows.push(
            Array.of(pos++, pid, formatName(r), Number(r.kills || 0), Number(r.deaths || 0), Number(r.time || 0), Number(r.rank || 0), formatCountry(r))
          );
          break;
        }
        pos++;
      }
      return formatAspResponse(
        Array.of(
          { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
          { headers, rows: outRows }
        )
      );
    }

    if (type === 'weapon') {
      const weaId = Math.min(Math.max(parseInt(id, 10) || 0, 0), 8);
      const [[cntRow]] = await db.query(
        `SELECT COUNT(w.id) AS cnt FROM weapons w INNER JOIN player ON player.id = w.id WHERE ${WHERE} AND \`kills${weaId}\` > 0`
      );
      const count = Number(cntRow?.cnt || 0);
      // EA intentional typo: detahsby
      const headers = Array.of('n', 'pid', 'nick', 'killswith', 'detahsby', 'timeused', 'accuracy', 'playerrank', 'countrycode');

      if (!pid) {
        const [rows] = await db.query(
          `SELECT player.id AS id, name, rank, country, kills${weaId} AS kills, deaths${weaId} AS deaths, time${weaId} AS time, hit${weaId} AS hit, fired${weaId} AS fired
           FROM player INNER JOIN weapons ON player.id = weapons.id
           WHERE ${WHERE} AND kills${weaId} > 0
           ORDER BY kills${weaId} DESC, name DESC
           LIMIT ?, ?`,
          Array.of(min, max)
        );
        const outRows = rows.map((r) => {
          const hit = Number(r.hit || 0);
          const fired = Number(r.fired || 0);
          const acc = fired > 0 ? Math.round((hit / fired) * 100) : 0;
          return Array.of(pos++, Number(r.id), formatName(r), Number(r.kills || 0), Number(r.deaths || 0), Number(r.time || 0), acc, Number(r.rank || 0), formatCountry(r));
        });
        return formatAspResponse(
          Array.of(
            { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
            { headers, rows: outRows }
          )
        );
      }

      const [rows] = await db.query(
        `SELECT player.id AS id, name, rank, country, kills${weaId} AS kills, deaths${weaId} AS deaths, time${weaId} AS time, hit${weaId} AS hit, fired${weaId} AS fired
         FROM player INNER JOIN weapons ON player.id = weapons.id
         WHERE ${WHERE} AND kills${weaId} > 0
         ORDER BY kills${weaId} DESC, name DESC`
      );
      const outRows = Array.of();
      for (const r of rows) {
        if (Number(r.id) === pid) {
          const hit = Number(r.hit || 0);
          const fired = Number(r.fired || 0);
          const acc = fired > 0 ? Math.round((hit / fired) * 100) : 0;
          outRows.push(
            Array.of(pos++, pid, formatName(r), Number(r.kills || 0), Number(r.deaths || 0), Number(r.time || 0), acc, Number(r.rank || 0), formatCountry(r))
          );
          break;
        }
        pos++;
      }
      return formatAspResponse(
        Array.of(
          { headers: Array.of('size', 'asof'), rows: Array.of(Array.of(count, now)) },
          { headers, rows: outRows }
        )
      );
    }

    return new Response('Unknown type!', {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  } catch (err) {
    console.error('ASP getleaderboard error:', err);
    return aspSyntaxError('Database Connect Error');
  }
}
