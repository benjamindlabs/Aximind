const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing env vars');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testInsert() {
  const sourcesToTest = [
    'direct', 'Direct', 'inbound', 'Inbound', 'outbound', 'Outbound', 
    'web', 'Web', 'google', 'Google', 'facebook', 'Facebook', 
    'newsletter', 'Newsletter', 'cold_email', 'Cold Email', 
    'cold_call', 'Cold Call', 'adwords', 'AdWords', 'organic', 'Organic', 
    'paid', 'Paid', 'chat', 'Chat', 'api', 'API', 'public_api', 'Public API',
    'Organic Search', 'Paid Search', 'Social Media', 'Referral', 'Email', 'Other',
    'organic search', 'paid search', 'social media', 'referral', 'email', 'other'
  ];
  
  for (const src of sourcesToTest) {
    const { data, error } = await supabase
      .from('leads')
      .insert([
        {
          name: 'Test ' + src,
          email: 'test@example.com',
          source: src,
          status: 'new'
        }
      ])
      .select('id');

    if (!error) {
      console.log(`✅ Success for source value: "${src}"! Created ID:`, data[0].id);
      await supabase.from('leads').delete().eq('id', data[0].id);
      return;
    }
  }
  console.log('❌ All tested source values failed.');
}

testInsert();
