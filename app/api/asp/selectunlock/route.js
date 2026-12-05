import db from '@/lib/db';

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
  const rawId = searchParams.get('id');

  const pid = rawPid ? parseInt(rawPid, 10) : NaN;
  const id = rawId ? parseInt(rawId, 10) : NaN;

  if (!rawPid || isNaN(pid) || pid <= 0 || !rawId || isNaN(id) || id <= 0) {
    return aspSyntaxError('Invalid Syntax!');
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [playerRows] = await conn.query(
      'SELECT `availunlocks`, `usedunlocks` FROM `player` WHERE `id` = ? FOR UPDATE',
      Array.of(pid)
    );

    const player = playerRows.at(0);
    const availUnlocks = Number(player?.availunlocks || 0);

    if (!player || availUnlocks <= 0) {
      await conn.rollback();
      return aspSyntaxError('Player has no available unlocks');
    }

    await conn.query(
      "UPDATE `unlocks` SET `state` = 's' WHERE `id` = ? AND `kit` = ?",
      Array.of(pid, id)
    );

    const newAvail = availUnlocks - 1;
    const newUsed = Number(player.usedunlocks || 0) + 1;

    await conn.query(
      'UPDATE `player` SET `availunlocks` = ?, `usedunlocks` = ? WHERE `id` = ?',
      Array.of(newAvail, newUsed, pid)
    );

    await conn.commit();

    return new Response('O\nOK', {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    await conn.rollback();
    console.error('ASP selectunlock error:', err);
    return aspSyntaxError('Database Connect Error');
  } finally {
    conn.release();
  }
}
