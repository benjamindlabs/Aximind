const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing env vars');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function listTables() {
  const { data, error } = await supabase.rpc('get_tables'); // Check if there's a custom rpc
  
  if (error) {
    // If no RPC, try querying information_schema via a postgres function or a standard query if allowed
    const { data: tables, error: tablesError } = await supabase
      .from('pg_tables') // Usually this will fail if RLS/permissions block it
      .select('*');
      
    if (tablesError) {
      console.log('Could not query tables directly. Running direct SQL check via schema cache...');
      // Let's try to query information_schema.tables if mapped, or just print errors
      console.error('Tables query error:', tablesError);
    } else {
      console.log('Tables:', tables);
    }
  } else {
    console.log('Tables from RPC:', data);
  }
}

listTables();
