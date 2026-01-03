# N8N Workflow Integration Guide

## Overview

Your **AI Agent workflow.json** has been updated to automatically feed data from RSS feeds directly into your FreelanceMatch application every 15 minutes.

## What the Workflow Does

The n8n workflow now:

1. **Runs Every 15 Minutes** - Scheduled trigger
2. **Fetches Data** - Pulls from two RSS feeds:
   - Freelancer Jobs RSS: `https://rss.app/feeds/24ensHh8sgrvLOmf.xml`
   - AI News RSS: `https://rss.app/feeds/Wc2EImHqPVtDDzws.xml`
3. **Combines & Processes** - Merges both feeds and formats the data
4. **Sends to FreelanceMatch** - Posts data to your app's webhook endpoint
5. **Saves to Google Sheets** - Also archives to Google Sheets for reference

## Workflow Architecture

```
Every 15 Minutes
      ↓
Workflow Configuration (Set RSS URLs)
      ↓
    ┌─────────────────────────┐
    ↓                         ↓
Get Freelancer Jobs RSS   Get AI News RSS
    ↓                         ↓
    └─────────────────────────┘
              ↓
        Combine RSS Feeds
              ↓
         Split Out Items
              ↓
       Format for Sheets
              ↓
    ┌─────────────────────┐
    ↓                     ↓
Send to FreelanceMatch   Save to Google Sheets
(Webhook)
```

## Setup Instructions

### 1. Import the Workflow to n8n

1. Go to [n8n.io](https://n8n.io) and sign in
2. Create a new workflow or open existing one
3. Click **"Import from file"** or paste the contents of `AI Agent workflow.json`
4. Review the nodes and connections

### 2. Configure the Webhook Endpoint

The workflow sends data to: `http://localhost:3001/api/webhook`

**Update if needed:**
- Change `http://localhost:3001` to your actual server address
- If using n8n cloud, use your public server URL (e.g., `https://yourdomain.com:3001`)

**To update in n8n:**
1. Click on the "Send to FreelanceMatch App" node
2. Update the URL parameter
3. Save the workflow

### 3. Start Your FreelanceMatch Backend

```bash
npm run server
```

This starts the Express server listening on port 3001 with the webhook endpoint enabled.

### 4. Activate the Workflow in n8n

1. Click the **Play/Run** button to activate the workflow
2. The workflow will run every 15 minutes automatically
3. Monitor execution in the **Executions** tab

## Data Flow

### Input (RSS Feeds)
```json
{
  "title": "Job Title",
  "link": "https://...",
  "pubDate": "2024-01-15T10:00:00Z",
  "contentSnippet": "Job description snippet..."
}
```

### Transformation
The workflow converts RSS data into your app's format:
- `title` → Job/News title
- `contentSnippet` → Description
- `link` → External URL
- `pubDate` → Published date
- Determines `type` based on source (JOB or NEWS)

### Output (to Webhook)
```json
{
  "type": "JOB" or "NEWS",
  "title": "Senior React Developer",
  "subtitle": "Freelancer Jobs",
  "description": "Looking for an experienced React developer...",
  "link": "https://example.com/job/123",
  "tags": ["Freelancer Jobs"],
  "rateOrBudget": "Freelancer Jobs",
  "publishedDate": "2024-01-15T10:00:00Z"
}
```

## Your App's Webhook Endpoint

**File:** [server.js](server.js)

**Endpoint:** `POST /api/webhook`

The endpoint receives the formatted data and inserts it into your Supabase database:
- Jobs are inserted as `profile_cards` with type "JOB"
- News articles trigger the news feed update

**Required Environment Variables:**
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
WEBHOOK_SECRET=your-secret-key (optional)
```

## Testing the Integration

### Test Locally
```bash
# 1. Start your app server
npm run server

# 2. Manually send test data
curl -X POST http://localhost:3001/api/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "type": "JOB",
    "title": "Test Job",
    "subtitle": "Test Source",
    "description": "This is a test job description",
    "link": "https://example.com",
    "tags": ["test"],
    "rateOrBudget": "$100/hr"
  }'

# 3. Check Supabase to see if data was inserted
```

### Monitor in n8n
1. Open your workflow in n8n
2. Click the clock icon to view execution history
3. Click on an execution to see input/output data
4. Check for any errors in red nodes

## Troubleshooting

### Webhook Not Receiving Data
- [ ] Verify backend server is running: `npm run server`
- [ ] Check if port 3001 is available
- [ ] Verify URL in n8n workflow (no typos)
- [ ] Check firewall settings if using different host

### RSS Feed Not Updating
- [ ] Verify RSS URLs are still valid
- [ ] Check n8n execution logs for feed errors
- [ ] Wait for the next 15-minute cycle
- [ ] Test RSS URLs directly in browser

### Data Not Appearing in App
- [ ] Check Supabase connection in server.js
- [ ] Verify `SUPABASE_SERVICE_ROLE_KEY` is set in `.env.local`
- [ ] Check database policies allow inserts
- [ ] Review app logs for insertion errors

### Workflow Errors
- [ ] Check n8n execution details for specific errors
- [ ] Verify all node connections are correct
- [ ] Ensure RSS feeds are accessible
- [ ] Test webhook endpoint with curl

## Customization

### Change Update Frequency
Edit the "Every 15 Minutes" trigger:
1. Click the node
2. Adjust "minutesInterval" to desired frequency
3. Save workflow

### Modify Data Sources
Update the "Workflow Configuration" node:
1. Change `freelancerRssUrl` to a different RSS feed
2. Change `aiNewsRssUrl` to a different AI news source
3. The transformation logic will automatically apply

### Add Additional Processing
You can add nodes between "Format for Sheets" and "Send to FreelanceMatch App" to:
- Filter data by keywords
- Enrich with additional data
- Transform field names
- Add AI analysis or classification

## API Reference

For additional data ingestion methods, see [DATA_INGESTION.md](DATA_INGESTION.md)

### Alternative Methods
- **JSON Import:** `POST /api/import/json`
- **CSV Import:** `POST /api/import/csv`
- **Batch Import:** `POST /api/batch`

All methods use the same data format structure.

## Security Notes

1. **Webhook Secret (Optional but Recommended)**
   - Set `WEBHOOK_SECRET` in `.env.local`
   - Add header validation in n8n if needed

2. **Service Role Key**
   - Keep `SUPABASE_SERVICE_ROLE_KEY` private
   - Never commit to Git
   - Only used on backend server

3. **API Credentials**
   - Store sensitive data in environment variables
   - Use `.env.local` (gitignored)

## Next Steps

1. Import workflow to n8n
2. Update webhook URL if using non-localhost
3. Start backend server: `npm run server`
4. Activate workflow in n8n
5. Monitor first execution in workflow history
6. Check your app for new profile cards

---

For more information:
- [README.md](README.md) - Project overview
- [DATA_INGESTION.md](DATA_INGESTION.md) - All ingestion methods
- [server.js](server.js) - Backend implementation
