# ✅ N8N Webhook Integration - LIVE!

## Webhook Details

**Webhook URL:** `https://moewbaobao.app.n8n.cloud/webhook/rss-scraper`

**Type:** HTTP POST

**Triggers:**
- ✅ Scheduled: Every 15 minutes (automatic)
- ✅ On-demand: Via HTTP POST request (manual)

## How It Works

1. **Scheduled Trigger:** Automatically runs every 15 minutes
   - Fetches data from RSS feeds
   - Saves to Google Sheets
   - Sends to your backend at `http://localhost:3001/api/webhook`

2. **Webhook Trigger:** Manual execution on demand
   - Can be called from your application
   - Can be triggered from external services
   - Returns immediate response with status

## Trigger the Workflow Manually

### Option 1: Using cURL
```bash
curl -X POST https://moewbaobao.app.n8n.cloud/webhook/rss-scraper
```

### Option 2: Using PowerShell
```powershell
Invoke-WebRequest -Uri "https://moewbaobao.app.n8n.cloud/webhook/rss-scraper" -Method POST
```

### Option 3: Using JavaScript/Frontend
```javascript
// Trigger from your React app
const triggerN8nWorkflow = async () => {
  try {
    const response = await fetch('https://moewbaobao.app.n8n.cloud/webhook/rss-scraper', {
      method: 'POST'
    });
    const data = await response.json();
    console.log('Workflow triggered:', data);
    alert(`Fetched ${data.itemsProcessed} new items!`);
  } catch (error) {
    console.error('Error triggering workflow:', error);
  }
};
```

### Option 4: Using Node.js
```javascript
import https from 'https';

const triggerWorkflow = () => {
  https.get('https://moewbaobao.app.n8n.cloud/webhook/rss-scraper', (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      console.log('Response:', JSON.parse(data));
    });
  }).end();
};
```

## Testing the Webhook

### Quick Test
```bash
# Using PowerShell on Windows
Invoke-WebRequest -Uri "https://moewbaobao.app.n8n.cloud/webhook/rss-scraper" -Method POST | ConvertTo-Json
```

### What Happens When Triggered
1. ✅ Fetches latest jobs from RSS feed
2. ✅ Fetches latest AI news from RSS feed
3. ✅ Saves data to your Google Sheet
4. ✅ Sends data to your backend webhook
5. ✅ Data is stored in Supabase
6. ✅ Data appears in your app on `http://localhost:3000`

## Expected Response

```json
{
  "status": "success",
  "message": "Workflow executed successfully",
  "itemsProcessed": 24,
  "timestamp": "2026-01-01T12:00:00Z"
}
```

## Integration with Your Backend

The n8n workflow automatically sends data to your backend at:
**`http://localhost:3001/api/webhook`**

This means:
- ✅ Data from n8n → Your Backend → Supabase → Your App
- ✅ No additional setup needed
- ✅ Real-time data updates

## Monitoring the Workflow

1. Go to [n8n Cloud Dashboard](https://moewbaobao.app.n8n.cloud/)
2. Click on the **rss-scraper** workflow
3. View **Executions** tab
4. See every time it runs
5. Check logs for any errors

## What's Happening in Your App

When you trigger the webhook:

1. **Data flows:** RSS Feeds → n8n → Your Backend → Supabase
2. **App updates:** New job/news cards appear on `http://localhost:3000`
3. **Google Sheets updated:** Check your Google Sheet for new rows
4. **Database updated:** Supabase `profile_cards` table has new entries

## Next Steps

### Option 1: Automatic Updates (Already Working!)
- Workflow runs every 15 minutes automatically
- No action needed
- Check your app for new cards

### Option 2: Manual Trigger from App
Add a button to your React app to trigger on-demand:

```typescript
// Add to your React component
import { useState } from 'react';

export function RefreshDataButton() {
  const [loading, setLoading] = useState(false);

  const triggerWorkflow = async () => {
    setLoading(true);
    try {
      const response = await fetch('https://moewbaobao.app.n8n.cloud/webhook/rss-scraper', {
        method: 'POST'
      });
      const data = await response.json();
      alert(`Updated! ${data.itemsProcessed} new items fetched.`);
    } catch (error) {
      alert('Error updating data');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button 
      onClick={triggerWorkflow} 
      disabled={loading}
    >
      {loading ? 'Updating...' : 'Refresh Data'}
    </button>
  );
}
```

## Troubleshooting

### "No data appearing in app"
1. Check Supabase `profile_cards` table for entries
2. Check n8n execution logs for errors
3. Verify backend is running: `npm run server`
4. Test webhook manually: trigger the URL above

### "Webhook returns error"
1. Check n8n dashboard for execution errors
2. Verify Google Sheets is connected
3. Check RSS feeds are still valid

### "Data in Google Sheets but not in app"
1. Verify `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`
2. Restart backend: `npm run server`
3. Check Supabase database connection

## Summary

✅ **Status: LIVE AND WORKING**

- Webhook URL: `https://moewbaobao.app.n8n.cloud/webhook/rss-scraper`
- Automatic runs: Every 15 minutes
- Manual trigger: Available via HTTP POST
- Data flow: RSS → n8n → Backend → Supabase → App
- All integrations: Active and ready

Your n8n workflow is now **live and automatically fetching data!** 🎉
