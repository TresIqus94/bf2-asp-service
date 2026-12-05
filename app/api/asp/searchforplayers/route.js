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
  const nick = (searchParams.get('nick') || '').trim();

  if (!nick) {
    return aspSyntaxError('Invalid Syntax!');
  }

  const pidsAsNames = (process.env.BFHQ_PIDS_AS_NAMES || '0') === '1';

  try {
    const [rows] = await db.query(
      'SELECT `id`, `name`, `score` FROM `player` WHERE `name` LIKE ? AND `hidden` = 0',
      Array.of(`%${nick}%`)
    );

    const formattedRows = rows.map((row, idx) =>
      Array.of(
        idx + 1,
        Number(row.id),
        pidsAsNames ? String(row.id) : row.name,
        Number(row.score || 0)
      )
    );

    return formatAspResponse(
      Array.of(
        {
          headers: Array.of('asof'),
          rows: Array.of(Array.of(Math.floor(Date.now() / 1000))),
        },
        {
          headers: Array.of('n', 'pid', 'nick', 'score'),
          rows: formattedRows,
        }
      )
    );
  } catch (err) {
    console.error('ASP searchforplayers error:', err);
    return aspSyntaxError('Database Connect Error');
  }
}
