
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const { Client } = pg;

// Parse connection string properly
// VITE_SUPABASE_URL is like https://...supabase.co
// We need the postgres connection string, usually: postgres://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres
// But we might not have the password in .env.local if simply using REST URL.

// Wait, standard Supabase .env often has DATABASE_URL or POSTGRES_URL?
// If not, I can't connect with pg.
// Let's check environment output from check_db.js? No, I can't see full env.

// I will try to use the DATABASE_URL if it exists.
const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

if (!connectionString) {
    console.error('❌ Missing DATABASE_URL or POSTGRES_URL in .env.local');
    console.log('Available keys:', Object.keys(process.env).filter(k => k.includes('URL') || k.includes('DB')));
    process.exit(1);
}

const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
});

async function runMigration() {
    try {
        await client.connect();
        console.log('Connected to database.');

        const sql = `
      ALTER TABLE profile_cards DROP CONSTRAINT IF EXISTS profile_cards_type_check;
      ALTER TABLE profile_cards ADD CONSTRAINT profile_cards_type_check 
        CHECK (type IN ('JOB', 'FREELANCER', 'NEWS', 'job', 'freelancer', 'news'));
    `;

        await client.query(sql);
        console.log('✅ Migration applied: Constraint relaxed.');

    } catch (err) {
        console.error('❌ Migration failed:', err);
    } finally {
        await client.end();
    }
}

runMigration();
