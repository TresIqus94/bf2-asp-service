import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    const [rows] = await db.query('SELECT COUNT(*) AS totalPlayers FROM player');
    return NextResponse.json({
      status: 'ok',
      database: 'connected',
      totalPlayers: rows[0]?.totalPlayers ?? 0,
    });
  } catch (err) {
    console.error('Database connection failed:', err);
    return NextResponse.json(
      {
        status: 'error',
        code: err.code || 'DB_ERROR',
        message: err.message,
      },
      { status: 500 }
    );
  }
}
