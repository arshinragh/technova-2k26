import { getDb } from './index';
import { registrations, syncQueue } from './postgres-schema';

export { getDb } from './index';
export { attempts, questions, registrations, settings, syncQueue } from './postgres-schema';

export async function saveRegistration(
    registration: typeof registrations.$inferInsert,
    syncRecord: typeof syncQueue.$inferInsert
) {
    await getDb().transaction(async tx => {
        await tx.insert(registrations).values(registration);
        await tx.insert(syncQueue).values(syncRecord);
    });
}
