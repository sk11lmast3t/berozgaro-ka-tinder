
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing credentials');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkData() {
    console.log('Checking database...');

    // 1. Check count
    const { data: cards, error: cardsError } = await supabase
        .from('profile_cards')
        .select('count', { count: 'exact', head: true });

    if (cardsError) console.error('Error checking count:', cardsError);
    else console.log(`Total Profile Cards (Count): ${cards ? cards.length : 'N/A'}`);

    // Also try select id to count rows manually
    const { data: allRows } = await supabase
        .from('profile_cards')
        .select('id');
    console.log(`Total Profile Cards (Row Count): ${allRows ? allRows.length : 0}`);

    // 2. Try to insert
    console.log('\n--- Attempting Insert ---');
    const testCard = {
        id: `debug_${Date.now()}`,
        type: 'JOB',
        title: 'Debug Test Job ' + Date.now(),
        description: 'Created by check_db.js',
        image: 'https://via.placeholder.com/150',
        location: 'Remote',
        source: 'debug_script'
    };

    const { data: insertData, error: insertError } = await supabase
        .from('profile_cards')
        .insert(testCard)
        .select();

    if (insertError) {
        console.error('Insert Failed:', insertError);
    } else {
        console.log('Insert Success. New ID:', insertData[0].id);
    }

    // 3. Read again
    console.log('\n--- Final Read ---');
    const { data: finalRead, error: finalReadError } = await supabase
        .from('profile_cards')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5);

    if (finalRead && finalRead.length > 0) {
        console.log(`Read ${finalRead.length} cards.`);
        console.log(JSON.stringify(finalRead, null, 2));
    } else {
        console.log('Final Read: No data found.');
        if (finalReadError) console.error('Final Read Error:', finalReadError);
    }
}

checkData();
