import db from '@/lib/db';
import { aspError } from '@/lib/playerinfo/helpers';
import { REQUIRED_BFHQ_KEYS, handleFullBfhqProfile } from '@/lib/playerinfo/bfhqProfile';
import {
  isGameServerRequest,
  handleRankOnly,
  handleGameServerStats,
  handleTimeSubquery,
  handleMapSubquery,
} from '@/lib/playerinfo/serverAndSubqueries';

const TEXT_HEADERS = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' };

function buildWhereFilter() {
  let where = '';
  if ((process.env.BFHQ_HIDE_BOTS || '1') === '1') where += ' AND player.isbot = 0';
  if ((process.env.BFHQ_HIDE_HIDDEN_PLAYERS || '1') === '1') where += ' AND player.hidden = 0';
  const pidStart = parseInt(process.env.BFHQ_HIDE_PIDS_START || '0', 10);
  if (pidStart > 0) where += ` AND player.id >= ${pidStart}`;
  const pidEnd = parseInt(process.env.BFHQ_HIDE_PIDS_END || '0', 10);
  if (pidEnd > 0) where += ` AND player.id <= ${pidEnd}`;
  return where;
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const rawPid = searchParams.get('pid');
  const info = searchParams.get('info') || '';
  const rawTranspose = searchParams.get('transpose') ?? '0';

  const pid = rawPid ? parseInt(rawPid, 10) : NaN;
  const transpose = parseInt(rawTranspose, 10);

  if (!rawPid || isNaN(pid) || isNaN(transpose) || info === '') {
    return aspError('Invalid Syntax!');
  }

  const conn = await db.getConnection();
  try {
    if (info.includes(REQUIRED_BFHQ_KEYS)) {
      const payload = await handleFullBfhqProfile(conn, pid, info, transpose, buildWhereFilter());
      return new Response(payload, { status: 200, headers: TEXT_HEADERS });
    }

    if (info === 'ktm-,vtm-,wtm-,mtm-') {
      const payload = await handleTimeSubquery(conn, pid, searchParams, transpose);
      if (!payload) return aspError('Player Not Found!');
      return new Response(payload, { status: 200, headers: TEXT_HEADERS });
    }

    if (
      info === 'mtm-,mwn-,mls-' ||
      info === 'mtm-,mwn-,mls-,mbs-,mws-' ||
      info === 'mtm-,mwn-,mls-,cmap-' ||
      info === 'mtm-,mwn-,mls-,mbs-,mws-,cmap-'
    ) {
      const payload = await handleMapSubquery(conn, pid, info, transpose);
      if (!payload) return aspError('Player Not Found!');
      return new Response(payload, { status: 200, headers: TEXT_HEADERS });
    }

    if (info === 'rank') {
      const payload = await handleRankOnly(conn, pid, transpose);
      return new Response(payload, { status: 200, headers: TEXT_HEADERS });
    }

    if (isGameServerRequest(info)) {
      const payload = await handleGameServerStats(conn, pid, info, transpose);
      if (!payload) return aspError('Player Not Found!');
      return new Response(payload, { status: 200, headers: TEXT_HEADERS });
    }

    return aspError('Parameter Error!');
  } catch (err) {
    console.error('ASP getplayerinfo error:', err);
    return aspError('Database Connect Error');
  } finally {
    conn.release();
  }
}
