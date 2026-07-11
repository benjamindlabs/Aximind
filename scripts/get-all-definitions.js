const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing env vars');
  process.exit(1);
}

async function getDefinitions() {
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/`, {
      headers: {
        'apikey': supabaseKey
      }
    });
    const schema = await res.json();
    if (schema.definitions) {
      Object.keys(schema.definitions).forEach(d => {
        console.log(`- Table: ${d}`);
        console.log('  Columns:', Object.keys(schema.definitions[d].properties).join(', '));
      });
    }
  } catch (err) {
    console.error('Error:', err);
  }
}

getDefinitions();
