#!/usr/bin/env node

/**
 * Test n8n Webhook Integration
 * Tests the deployed n8n workflow webhook
 */

import https from 'https';

const WEBHOOK_URL = 'https://moewbaobao.app.n8n.cloud/webhook/rss-scraper';

console.log('\n================================');
console.log('N8N Webhook Test');
console.log('================================\n');

console.log(`Testing webhook: ${WEBHOOK_URL}\n`);

const options = {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  }
};

const req = https.request(WEBHOOK_URL, options, (res) => {
  let data = '';

  console.log(`Status Code: ${res.statusCode}`);
  console.log(`Headers: ${JSON.stringify(res.headers, null, 2)}\n`);

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    try {
      const parsed = JSON.parse(data);
      console.log('Response:');
      console.log(JSON.stringify(parsed, null, 2));
      console.log('\n✅ Webhook is working!');
      process.exit(0);
    } catch (e) {
      console.log('Response (raw):');
      console.log(data);
      if (res.statusCode === 200) {
        console.log('\n✅ Webhook is working!');
        process.exit(0);
      } else {
        console.log(`\n⚠️  Status ${res.statusCode}`);
        process.exit(1);
      }
    }
  });
});

req.on('error', (error) => {
  console.log('❌ Error testing webhook:');
  console.log(error.message);
  process.exit(1);
});

// Set timeout
req.setTimeout(10000, () => {
  console.log('⏱️  Request timeout after 10 seconds');
  req.destroy();
  process.exit(1);
});

// Send request
req.write(JSON.stringify({}));
req.end();
