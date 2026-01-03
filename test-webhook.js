#!/usr/bin/env node

/**
 * Test Script for FreelanceMatch Webhook Integration
 * 
 * This script tests the webhook endpoint to ensure the backend
 * is properly receiving and processing data from the n8n workflow.
 * 
 * Usage:
 *   node test-webhook.js
 *   node test-webhook.js <server-url>
 *   node test-webhook.js http://your-server:3001
 */

import http from 'http';
import https from 'https';
import { URL } from 'url';

// Configuration
const SERVER_URL = process.argv[2] || 'http://localhost:3001';
const WEBHOOK_ENDPOINT = '/api/webhook';
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || '';

// Test data samples
const TEST_DATA = {
  job: {
    type: 'JOB',
    title: 'Senior React Developer',
    subtitle: 'TechCorp Inc.',
    description: 'We are looking for an experienced React developer with 5+ years of experience...',
    link: 'https://example.com/job/senior-react-dev',
    tags: ['React', 'TypeScript', 'Node.js'],
    rateOrBudget: '$100-150/hr',
    publishedDate: new Date().toISOString()
  },
  news: {
    type: 'NEWS',
    title: 'Latest AI Breakthroughs in 2024',
    subtitle: 'AI News',
    description: 'Discover the latest developments in artificial intelligence...',
    link: 'https://example.com/news/ai-breakthroughs',
    tags: ['AI', 'Technology', 'Machine Learning'],
    publishedDate: new Date().toISOString()
  },
  batch: [
    {
      type: 'JOB',
      title: 'Frontend Developer Needed',
      subtitle: 'StartUp XYZ',
      description: 'Join our growing team...',
      link: 'https://example.com/job/frontend',
      tags: ['React', 'CSS'],
      rateOrBudget: '$80-120/hr'
    },
    {
      type: 'NEWS',
      title: 'Web Development Trends 2024',
      subtitle: 'Tech News',
      description: 'Emerging trends in web development...',
      link: 'https://example.com/news/web-trends',
      tags: ['Web', 'Development']
    }
  ]
};

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function makeRequest(data, isArray = false) {
  return new Promise((resolve, reject) => {
    const url = new URL(SERVER_URL);
    const isHttps = url.protocol === 'https:';
    const client = isHttps ? https : http;

    const body = JSON.stringify(data);

    const options = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: WEBHOOK_ENDPOINT,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      }
    };

    // Add webhook secret if configured
    if (WEBHOOK_SECRET) {
      options.headers['x-webhook-secret'] = WEBHOOK_SECRET;
    }

    const req = client.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseData);
          resolve({
            status: res.statusCode,
            data: parsed,
            isArray
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            data: responseData,
            isArray
          });
        }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function runTests() {
  log('cyan', '\n================================');
  log('cyan', 'FreelanceMatch Webhook Test Suite');
  log('cyan', '================================\n');

  log('blue', `Server URL: ${SERVER_URL}`);
  log('blue', `Endpoint: ${WEBHOOK_ENDPOINT}`);
  if (WEBHOOK_SECRET) {
    log('blue', `Webhook Secret: ${WEBHOOK_SECRET.substring(0, 10)}...`);
  }
  log('blue', '');

  let passed = 0;
  let failed = 0;

  try {
    // Test 1: Single Job
    log('yellow', '\n[Test 1] Sending single job card...');
    try {
      const result = await makeRequest(TEST_DATA.job);
      if (result.status === 200) {
        log('green', `✓ Success (${result.status})`);
        log('blue', `Response: ${JSON.stringify(result.data, null, 2)}`);
        passed++;
      } else {
        log('red', `✗ Failed (${result.status})`);
        log('red', `Response: ${JSON.stringify(result.data)}`);
        failed++;
      }
    } catch (err) {
      log('red', `✗ Error: ${err.message}`);
      failed++;
    }

    // Test 2: Single News
    log('yellow', '\n[Test 2] Sending single news article...');
    try {
      const result = await makeRequest(TEST_DATA.news);
      if (result.status === 200) {
        log('green', `✓ Success (${result.status})`);
        log('blue', `Response: ${JSON.stringify(result.data, null, 2)}`);
        passed++;
      } else {
        log('red', `✗ Failed (${result.status})`);
        log('red', `Response: ${JSON.stringify(result.data)}`);
        failed++;
      }
    } catch (err) {
      log('red', `✗ Error: ${err.message}`);
      failed++;
    }

    // Test 3: Batch Data
    log('yellow', '\n[Test 3] Sending batch data (multiple cards)...');
    try {
      const result = await makeRequest(TEST_DATA.batch, true);
      if (result.status === 200) {
        log('green', `✓ Success (${result.status})`);
        log('blue', `Response: ${JSON.stringify(result.data, null, 2)}`);
        passed++;
      } else {
        log('red', `✗ Failed (${result.status})`);
        log('red', `Response: ${JSON.stringify(result.data)}`);
        failed++;
      }
    } catch (err) {
      log('red', `✗ Error: ${err.message}`);
      failed++;
    }

    // Test 4: Invalid data (missing required field)
    log('yellow', '\n[Test 4] Testing error handling (invalid data)...');
    try {
      const invalidData = { type: 'JOB' }; // Missing required fields
      const result = await makeRequest(invalidData);
      if (result.status >= 400) {
        log('green', `✓ Properly rejected invalid data (${result.status})`);
        passed++;
      } else {
        log('yellow', `⚠ Expected error but got (${result.status})`);
        log('blue', `Response: ${JSON.stringify(result.data)}`);
      }
    } catch (err) {
      log('red', `✗ Error: ${err.message}`);
      failed++;
    }

  } catch (err) {
    log('red', `\nFatal error: ${err.message}`);
    log('red', 'Make sure the backend server is running:');
    log('red', '  npm run server');
  }

  // Summary
  log('cyan', '\n================================');
  log('cyan', 'Test Summary');
  log('cyan', '================================');
  log('green', `✓ Passed: ${passed}`);
  log('red', `✗ Failed: ${failed}`);
  log('blue', `Total:  ${passed + failed}\n`);

  if (failed === 0) {
    log('green', '✓ All tests passed! Webhook integration is working.\n');
    process.exit(0);
  } else {
    log('red', '✗ Some tests failed. Check the errors above.\n');
    log('yellow', 'Troubleshooting tips:');
    log('yellow', '1. Ensure backend server is running: npm run server');
    log('yellow', '2. Check if port 3001 is available');
    log('yellow', '3. Verify .env.local has SUPABASE_SERVICE_ROLE_KEY set');
    log('yellow', '4. Check server console for detailed error messages\n');
    process.exit(1);
  }
}

// Run tests
runTests().catch(err => {
  log('red', `\nFatal error: ${err.message}`);
  process.exit(1);
});
