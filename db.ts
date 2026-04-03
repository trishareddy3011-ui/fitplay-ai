import knex from 'knex';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// SQLite configuration for local development
// This can be easily switched to MySQL by changing the client and connection config
const db = knex({
  client: 'better-sqlite3',
  connection: {
    filename: path.join(__dirname, 'fitplay.sqlite'),
  },
  useNullAsDefault: true,
});

// Initialize database schema
export async function initDb() {
  const hasUsers = await db.schema.hasTable('users');
  if (!hasUsers) {
    await db.schema.createTable('users', (table) => {
      table.string('uid').primary();
      table.string('displayName');
      table.string('email');
      table.integer('xp').defaultTo(0);
      table.integer('level').defaultTo(1);
      table.integer('streak').defaultTo(0);
      table.string('lastWorkoutAt');
      table.integer('dailyGoal').defaultTo(500);
      table.string('role').defaultTo('user');
      table.timestamps(true, true);
    });
  }

  const hasWorkouts = await db.schema.hasTable('workouts');
  if (!hasWorkouts) {
    await db.schema.createTable('workouts', (table) => {
      table.increments('id').primary();
      table.string('userId').references('uid').inTable('users');
      table.string('levelName');
      table.string('exercise');
      table.integer('reps');
      table.float('calories');
      table.float('accuracy');
      table.integer('duration');
      table.string('createdAt');
    });
  }

  const hasAchievements = await db.schema.hasTable('achievements');
  if (!hasAchievements) {
    await db.schema.createTable('achievements', (table) => {
      table.increments('id').primary();
      table.string('userId').references('uid').inTable('users');
      table.integer('badgeId');
      table.string('badgeName');
      table.string('unlockedAt');
    });
  }
}

export default db;
