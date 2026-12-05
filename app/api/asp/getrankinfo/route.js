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

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const rawPid = searchParams.get('pid');
  const pid = rawPid ? parseInt(rawPid, 10) : NaN;

  if (!rawPid || isNaN(pid) || pid <= 0) {
    return aspSyntaxError('Invalid Syntax!');
  }

  try {
    const [rows] = await db.query(
      'SELECT `rank`, `chng`, `decr` FROM `player` WHERE `id` = ? LIMIT 1',
      Array.of(pid)
    );

    const player = rows.at(0);
    if (!player) {
      return aspSyntaxError('Player not found!');
    }

    const rank = Number(player.rank || 0);
    const chng = Number(player.chng || 0);
    const decr = Number(player.decr || 0);

    await db.query(
      'UPDATE `player` SET `chng` = 0, `decr` = 0 WHERE `id` = ?',
      Array.of(pid)
    );

    return formatAspResponse(
      Array.of({
        headers: Array.of('rank', 'chng', 'decr'),
        rows: Array.of(Array.of(rank, chng, decr)),
      })
    );
  } catch (err) {
    console.error('ASP getrankinfo error:', err);
    return aspSyntaxError('Database Connect Error');
  }
}
