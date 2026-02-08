const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing Supabase configuration. Please set SUPABASE_URL and SUPABASE_SERVICE_KEY in .env');
}

// Admin client for all operations (using service role key)
const supabase = createClient(supabaseUrl || '', supabaseServiceKey || '');
const supabaseAdmin = supabase;

module.exports = { supabase, supabaseAdmin };
