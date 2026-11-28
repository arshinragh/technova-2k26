import postgres from 'postgres';
import { isLocalDatabaseUrl } from '../db/index';
import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(scryptCallback);
let connection: ReturnType<typeof postgres> | undefined;
function db() {
  if (!connection) { const url = process.env.DATABASE_URL; if (!url) throw new Error('Database unavailable'); connection = postgres(url, { ssl: isLocalDatabaseUrl(url) ? false : 'require', prepare: false, max: 1, connect_timeout: 10 }); }
  return connection;
}
export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export async function passwordHash(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = await scrypt(password, salt, 64) as Buffer;
  return `scrypt:${salt}:${hash.toString('hex')}`;
}
async function matches(password: string, encoded: string) {
  const [algorithm, salt, hash] = encoded.split(':');
  if (algorithm !== 'scrypt' || !/^[a-f0-9]{32}$/.test(salt || '') || !/^[a-f0-9]{128}$/.test(hash || '')) return false;
  const result = await scrypt(password, salt, 64) as Buffer;
  return timingSafeEqual(result, Buffer.from(hash, 'hex'));
}
export async function savePasswordRegistration(registration: { id: string; userId: string; data: string; created: string }, sync: {id: string; payload: string; created: string}, email: string, password: string) {
  const hash = await passwordHash(password);
  await db().begin(async tx => {
    await tx`insert into registrations (id, user_id, data, created) values (${registration.id}, ${registration.userId}, ${registration.data}, ${registration.created})`;
    await tx`insert into participant_credentials (email, registration_id, password_hash) values (${email}, ${registration.id}, ${hash})`;
    await tx`insert into sync_queue (id, payload, created) values (${sync.id}, ${sync.payload}, ${sync.created})`;
  });
}
export async function authenticate(email: string, password: string) {
  const key = createHash('sha256').update(email).digest('hex');
  const sql = db();
  const [rate] = await sql`insert into participant_login_limits (key, attempts, window_started) values (${key}, 1, now()) on conflict (key) do update set attempts = case when participant_login_limits.window_started < now() - interval '15 minutes' then 1 else participant_login_limits.attempts + 1 end, window_started = case when participant_login_limits.window_started < now() - interval '15 minutes' then now() else participant_login_limits.window_started end returning attempts`;
  if (Number(rate.attempts) > 8) return null;
  const [record] = await sql`select registration_id, password_hash from participant_credentials where email=${email}`;
  const dummy = 'scrypt:00000000000000000000000000000000:' + '00'.repeat(64);
  if (!await matches(password, record?.password_hash || dummy) || !record) return null;
  await sql`delete from participant_login_limits where key=${key}`;
  return String(record.registration_id);
}
