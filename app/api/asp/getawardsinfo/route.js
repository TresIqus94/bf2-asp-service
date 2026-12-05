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
    const [awards] = await db.query(
      'SELECT `awd`, `level`, `earned`, `first` FROM `awards` WHERE `id` = ? ORDER BY `id`',
      Array.of(pid)
    );

    const rows = awards.map((a) => {
      const awd = Number(a.awd);
      const first = awd > 2000000 && awd < 3000000 ? Number(a.first || 0) : 0;
      return Array.of(awd, Number(a.level || 1), Number(a.earned || 0), first);
    });

    return formatAspResponse(
      Array.of(
        {
          headers: Array.of('pid', 'asof'),
          rows: Array.of(Array.of(pid, Math.floor(Date.now() / 1000))),
        },
        {
          headers: Array.of('award', 'level', 'when', 'first'),
          rows,
        }
      )
    );
  } catch (err) {
    console.error('ASP getawardsinfo error:', err);
    return aspSyntaxError('Database Connect Error');
  }
}
