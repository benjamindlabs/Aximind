const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing env vars');
  process.exit(1);
}

async function getLeadsDefinition() {
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/`, {
      headers: {
        'apikey': supabaseKey
      }
    });
    const schema = await res.json();
    console.log('Leads properties:');
    if (schema.definitions && schema.definitions.leads) {
      console.log(JSON.stringify(schema.definitions.leads.properties, null, 2));
    } else {
      console.log('No leads definition found in:', Object.keys(schema.definitions || {}));
    }
  } catch (err) {
    console.error('Error:', err);
  }
}

getLeadsDefinition();
