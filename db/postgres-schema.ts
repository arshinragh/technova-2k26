import { bigint, integer, pgTable, text } from 'drizzle-orm/pg-core';

export const registrations = pgTable('registrations', {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().unique(),
    data: text('data').notNull(),
    created: text('created').notNull()
});

export const questions = pgTable('questions', {
    id: text('id').primaryKey(),
    subject: text('subject').notNull(),
    data: text('data').notNull(),
    published: integer('published').notNull().default(0)
});

export const attempts = pgTable('attempts', {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().unique(),
    data: text('data').notNull(),
    started: bigint('started', { mode: 'number' }).notNull(),
    submitted: integer('submitted').notNull().default(0),
    score: integer('score')
});

export const settings = pgTable('settings', {
    key: text('key').primaryKey(),
    value: text('value').notNull()
});

export const syncQueue = pgTable('sync_queue', {
    id: text('id').primaryKey(),
    payload: text('payload').notNull(),
    synced: integer('synced').notNull().default(0),
    created: text('created').notNull()
});
