const http = require('http');

const apiKey = process.argv[2];
const port = process.argv[3] || '3000';

if (!apiKey) {
  console.error('❌ Error: API Key is required.');
  console.log('Usage: node scripts/test-lead-capture.js <api_key> [port]');
  process.exit(1);
}

const postData = JSON.stringify({
  email: 'john.doe@example.com',
  name: 'Inbound Webflow Lead: John Doe',
  company: 'Doe Enterprises',
  phone: '+15555551234',
  source: 'website_form',
  source_url: 'https://example.com/contact',
  custom_fields: {
    first_name: 'John',
    last_name: 'Doe',
    estimated_value: 15000
  },
  consent: {
    marketing: true,
    terms: true
  }
});

const options = {
  hostname: 'localhost',
  port: parseInt(port),
  path: '/api/public/leads',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`,
    'Content-Length': Buffer.byteLength(postData)
  }
};

console.log(`Sending test lead to http://localhost:${port}/api/public/leads...`);
console.log('Payload:', postData);

const req = http.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  console.log(`HEADERS: ${JSON.stringify(res.headers, null, 2)}`);
  res.setEncoding('utf8');
  
  let body = '';
  res.on('data', (chunk) => {
    body += chunk;
  });
  
  res.on('end', () => {
    console.log('BODY:');
    try {
      console.log(JSON.stringify(JSON.parse(body), null, 2));
    } catch (e) {
      console.log(body);
    }
  });
});

req.on('error', (e) => {
  console.error(`❌ Request failed: ${e.message}`);
});

req.write(postData);
req.end();
