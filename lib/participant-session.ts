import { eq } from 'drizzle-orm';
import { getDb, registrations } from '../db/active-db';

const cookieName = 'technova-participant';
export const SESSION_LIFETIME_SECONDS = 7 * 24 * 60 * 60;
export function sessionExpiry() { return Date.now() + SESSION_LIFETIME_SECONDS * 1000; }

export function createAccessCode() {
    return crypto.randomUUID().replaceAll('-', '');
}

export async function accessHash(code: string) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function registrationData(row: typeof registrations.$inferSelect) {
    const data = JSON.parse(row.data);
    delete data.participantAccessHash;
    delete data.participantAccessExpiresAt;
    return data;
}

export function participantCookie(req: Request, id?: string, code?: string) {
    const value = id && code ? `${id}.${code}` : '';
    const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
    return `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${value ? SESSION_LIFETIME_SECONDS : 0}${secure}`;
}

export async function participantByCode(id: string, code: string) {
    if (!/^UKF-[A-F0-9]{8}$/.test(id) || !/^[a-f0-9]{32}$/.test(code)) return null;
    const row = (await getDb().select().from(registrations).where(eq(registrations.id, id)))[0];
    if (!row) return null;
    const session = JSON.parse(row.data);
    const expected = session.participantAccessHash;
    if (!Number.isSafeInteger(session.participantAccessExpiresAt) || session.participantAccessExpiresAt <= Date.now()) return null;
    const actual = await accessHash(code);
    if (typeof expected !== 'string' || expected.length !== actual.length) return null;
    let difference = 0;
    for (let index = 0; index < actual.length; index++) {
        difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
    }
    return difference === 0 ? row : null;
}

export async function participantFromCookie(req: Request) {
    const session = req.headers.get('cookie')?.split(';').map(part => part.trim())
        .find(part => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    if (!session) return null;
    const [id, code] = session.split('.');
    return participantByCode(id, code ?? '');
}
