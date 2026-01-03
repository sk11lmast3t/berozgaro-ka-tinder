# 🚀 Complete Data Flow Setup - Getting Your Google Sheets Data Into the App

## Current Status

✅ **All components deployed:**
- Backend: Running on `http://localhost:3001`
- Frontend: Running on `http://localhost:3000`
- n8n Workflow: Deployed at `https://moewbaobao.app.n8n.cloud`
- Supabase: Database ready
- Google Sheets: Connected to n8n

## The Data Flow

```
Google Sheets
    ↓
n8n Workflow (RSS + Data Processing)
    ↓
Your Backend (http://localhost:3001)
    ↓
Supabase Database
    ↓
Your App (http://localhost:3000)
```

## Getting Data Into Your App

### Option 1: Automatic Data Flow (Recommended)

The n8n workflow is configured to:
1. ✅ Read data from Google Sheets
2. ✅ Process it every 15 minutes
3. ✅ Send to your backend webhook
4. ✅ Data saved to Supabase
5. ✅ Data appears in your app

**Status:** Should already be working!

**Verify it's working:**

1. Check your app at `http://localhost:3000`
2. Sign in with your Clerk account
3. Look for new job/news cards
4. Check Supabase: `profile_cards` table for new entries
5. Check n8n dashboard for execution history

### Option 2: Manual Trigger

If you want to manually trigger data fetch:

```javascript
// Add this button to your React app
import { useState } from 'react';

export function ManualRefreshButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleRefresh = async () => {
    setLoading(true);
    setMessage('Fetching data...');
    
    try {
      // Trigger your local webhook which can trigger n8n
      const response = await fetch('http://localhost:3001/api/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'MANUAL_REFRESH',
          source: 'app'
        })
      });
      
      const data = await response.json();
      setMessage(`✅ Updated! ${data.itemsProcessed || 'Data'} fetched.`);
      
      // Refresh the page to show new cards
      setTimeout(() => window.location.reload(), 1000);
    } catch (error) {
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button 
        onClick={handleRefresh}
        disabled={loading}
        style={{
          padding: '10px 20px',
          fontSize: '16px',
          cursor: loading ? 'not-allowed' : 'pointer'
        }}
      >
        {loading ? '⏳ Refreshing...' : '🔄 Refresh Data'}
      </button>
      {message && <p>{message}</p>}
    </div>
  );
}
```

### Option 3: Direct Supabase Insert (For Testing)

If you just want to add test data to see it in your app:

```javascript
// Test data insertion
const testData = {
  id: `test-${Date.now()}`,
  type: 'JOB',
  title: 'Test Job from Google Sheets',
  subtitle: 'Test Company',
  description: 'This is test data from Google Sheets integration',
  image: 'https://via.placeholder.com/400',
  tags: ['test', 'google-sheets'],
  rate_or_budget: '$100/hr',
  location: 'Remote',
  source: 'google-sheets',
  metadata: { testData: true }
};

// Insert into Supabase via your backend
fetch('http://localhost:3001/api/webhook', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(testData)
});
```

## Troubleshooting Data Not Appearing

### ✅ Step 1: Verify Backend is Running
```bash
# Terminal 1
npm run server

# You should see:
# 🚀 Data ingestion server running on http://localhost:3001
```

### ✅ Step 2: Verify Frontend is Running
```bash
# Terminal 2
npm run dev

# You should see:
# ➜ Local: http://localhost:3000
```

### ✅ Step 3: Check Supabase Connection
- Go to Supabase Dashboard
- Select your project: `bwndvfdvjxmkmxbxffsn`
- Go to **profile_cards** table
- Should see existing data with `created_at` timestamps

### ✅ Step 4: Test Webhook Manually
```bash
node test-webhook.js
```

Expected output:
```
✓ Passed: 3
✗ Failed: 0
```

### ✅ Step 5: Check n8n Workflow Status
1. Go to your n8n dashboard
2. Click on **rss-scraper** workflow
3. Check **Executions** tab
4. Look for recent executions (green = success, red = error)
5. Click any execution to see the data flow

### ✅ Step 6: Verify Google Sheets Connection
In n8n workflow:
1. Find the **Save to Google Sheets** node
2. Check if it's successfully writing data
3. Open your Google Sheet to verify entries

## Common Issues & Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| **No data in app** | n8n not running/triggered | Check n8n dashboard executions |
| **404 on webhook** | Workflow not active in n8n | Activate workflow in n8n (click Play) |
| **401 Unauthorized** | Wrong Supabase key | Update `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` |
| **Data in Sheets, not in app** | Backend not connected | Run `npm run server` and test webhook |
| **Can't see tables in Supabase** | Schema not run | Run `supabase-schema.sql` in Supabase |

## Key Files to Check

| File | Purpose | How to Check |
|------|---------|--------------|
| `.env.local` | Environment variables | Should have real Supabase keys |
| `supabase-schema.sql` | Database schema | Should be run in Supabase |
| Backend logs | Server running? | Terminal showing `npm run server` |
| Frontend logs | App loaded? | Browser console (F12) |
| n8n Dashboard | Workflow executing? | Click on rss-scraper workflow |
| Google Sheets | Data being saved? | Check your connected sheet |

## Quick Commands

```bash
# Terminal 1: Start Backend
cd f:\hackathon\question\ 1\smart\ appointment\ system\downloader
npm run server

# Terminal 2: Start Frontend
npm run dev

# Terminal 3: Test Webhook
node test-webhook.js

# Check n8n
# Visit: https://moewbaobao.app.n8n.cloud/
```

## Next Steps

1. **Verify everything is running:**
   - Backend: `http://localhost:3001` (POST /api/webhook)
   - Frontend: `http://localhost:3000` (sign in with Clerk)
   - n8n: Check dashboard for executions

2. **If data not appearing:**
   - Run `test-webhook.js` to verify backend
   - Check n8n executions for errors
   - Verify `.env.local` has correct keys

3. **Once data flows:**
   - You should see job/news cards in your app
   - New entries every 15 minutes (automatic)
   - Or manually trigger with refresh button

## Success Criteria

✅ Data is working when:
1. You see job/news cards in your app
2. Supabase `profile_cards` table has new entries
3. n8n dashboard shows successful executions
4. Google Sheet has data rows

---

**Your system is ready!** 🎉 Just verify the components are running and check the logs if data isn't flowing.
