import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import { sql } from 'drizzle-orm';
import { getDb } from '@/db/active-db';

const WINDOW_MS = 60_000;
const MAX_POSTS = 10;

function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded && isIP(forwarded)) return forwarded;
  const real = req.headers.get('x-real-ip')?.trim();
  if (real && isIP(real)) return real;
  return 'unknown';
}

function tooManyResponse(): Response {
  return Response.json(
    { error: 'Too many requests. Please try again shortly.' },
    {
      status: 429,
      headers: {
        'Cache-Control': 'no-store',
        'Retry-After': '60',
      },
    }
  );
}

// Shared across PM2 workers via Postgres. Each key keeps only the timestamps
// inside the last minute, so the limit is a true sliding window, not a bucket.
export async function tooManyPosts(req: Request): Promise<Response | null> {
  const ip = clientIp(req);
  const key = 'post:' + createHash('sha256').update(ip).digest('hex');
  const now = Date.now();
  const cutoff = now - WINDOW_MS;

  const allowed = await getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${key}))`);

    const rows = await tx.execute(sql`select timestamps from post_rate_limits where key = ${key}`);
    const stored = (rows as unknown as Array<{ timestamps: Array<number | string> }>)[0]?.timestamps ?? [];
    const recent = Array.from(stored, Number).filter((timestamp) => timestamp > cutoff);

    if (recent.length >= MAX_POSTS) return false;
    recent.push(now);

    await tx.execute(sql`
      insert into post_rate_limits (key, timestamps, updated_at)
      values (${key}, ${sql.param(recent)}::bigint[], now())
      on conflict (key) do update
        set timestamps = excluded.timestamps, updated_at = now()
    `);

    if (Math.random() < 0.01) {
      await tx.execute(sql`delete from post_rate_limits where updated_at < now() - interval '1 hour'`);
    }
    return true;
  });

  return allowed ? null : tooManyResponse();
}
