# FreelanceMatch - AI Agent Workflow Integration Summary

## 🎯 Project Overview

**FreelanceMatch** is a Tinder-like matching platform for freelancers and clients with:
- Modern React/TypeScript frontend with Vite
- Clerk authentication system
- Supabase PostgreSQL database with real-time capabilities
- Multiple data ingestion methods (webhooks, APIs, imports)
- Real-time messaging between matched users
- AI-powered news feed
- Intuitive swipe-based matching interface

## 🤖 AI Agent Workflow Integration

Your **n8n workflow** has been enhanced to automatically feed data into FreelanceMatch every 15 minutes.

### Workflow Features:
✅ **Scheduled Execution** - Runs every 15 minutes automatically
✅ **Multi-Source Data** - Fetches from 2 RSS feeds simultaneously
✅ **Automatic Transformation** - Converts RSS data to app format
✅ **Dual Destination** - Sends to both app webhook AND Google Sheets
✅ **Error Handling** - Built-in error logging and retries

### Data Pipeline:

```
Time Trigger (Every 15 min)
        ↓
Load Configuration (RSS URLs)
        ↓
    ┌───────────────────────────────┐
    ↓                               ↓
Fetch Freelancer Jobs RSS      Fetch AI News RSS
    ↓                               ↓
    └───────────────────────────────┘
                  ↓
            Combine Feeds
                  ↓
            Split Items
                  ↓
         Format Data (Generic)
                  ↓
    ┌─────────────────────────────────┐
    ↓                                 ↓
Format for Webhook           Format for Google Sheets
    ↓                                 ↓
Send to FreelanceMatch App      Save to Google Sheets
```

## 🚀 Quick Start

### 1. Prerequisites
- Node.js 18+
- npm or yarn
- n8n account (free at n8n.io)
- Supabase account
- Clerk account

### 2. Environment Setup
Create `.env.local` in project root:

```env
# Authentication
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...

# Database
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...  # For server only

# Optional
WEBHOOK_SECRET=your-secret-key
IMPORT_API_KEY=your-api-key
GEMINI_API_KEY=AIzaSy...  # For news feature
```

### 3. Install & Run

#### Windows:
```bash
# Install dependencies
npm install

# Run frontend (development)
setup.bat frontend

# Or run backend (in another terminal)
setup.bat backend

# Or run both
setup.bat both
```

#### macOS/Linux:
```bash
# Install dependencies
npm install

# Make script executable
chmod +x setup.sh

# Run frontend
./setup.sh frontend

# Or run backend
./setup.sh backend

# Or run both
./setup.sh both
```

### 4. Access the App
- **Frontend:** http://localhost:3000
- **Backend:** http://localhost:3001
- **API Endpoints:**
  - `POST /api/webhook` - Receive webhook data
  - `POST /api/import/json` - Import JSON data
  - `POST /api/import/csv` - Import CSV data
  - `POST /api/batch` - Batch import

## 📋 Workflow Setup in n8n

### Step 1: Import Workflow
1. Go to [n8n.io](https://n8n.io)
2. Create new workflow or open existing one
3. Click "Import from file"
4. Select `AI Agent workflow.json`
5. Review the workflow structure

### Step 2: Configure Webhook URL
1. Click "Send to FreelanceMatch App" node
2. Update URL if using non-localhost:
   - Local: `http://localhost:3001/api/webhook`
   - Cloud: `https://yourdomain.com:3001/api/webhook`
3. Save workflow

### Step 3: Start Backend
```bash
npm run server
```

The server will start on port 3001 with webhook endpoint ready.

### Step 4: Activate Workflow
1. In n8n, click the **Play** button to activate
2. Workflow runs every 15 minutes automatically
3. Monitor in "Executions" tab

## 📊 Data Format

### Input (RSS Feed)
```json
{
  "title": "Job/News Title",
  "link": "https://source.com/article",
  "pubDate": "2024-01-15T10:00:00Z",
  "contentSnippet": "Brief description..."
}
```

### Output (to FreelanceMatch)
```json
{
  "type": "JOB" | "NEWS",
  "title": "Senior React Developer",
  "subtitle": "Freelancer Jobs",
  "description": "Looking for experienced React developer...",
  "link": "https://...",
  "tags": ["React", "TypeScript"],
  "rateOrBudget": "$100/hr",
  "publishedDate": "2024-01-15T10:00:00Z"
}
```

## 🧪 Testing the Integration

### Test with curl:
```bash
curl -X POST http://localhost:3001/api/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "type": "JOB",
    "title": "Test Senior Developer",
    "subtitle": "Test Company",
    "description": "Looking for a talented developer...",
    "link": "https://example.com/job",
    "tags": ["React", "TypeScript"],
    "rateOrBudget": "$100/hr"
  }'
```

### Expected Response:
```json
{
  "success": true,
  "count": 1,
  "message": "Data inserted successfully"
}
```

### Verify in App:
1. Login to your FreelanceMatch account
2. Navigate to Jobs/Freelancers tab
3. New profile cards should appear from webhook data

## 📁 Project Structure

```
downloader/
├── AI Agent workflow.json          # n8n workflow (UPDATED)
├── N8N_WORKFLOW_INTEGRATION.md     # Integration guide (NEW)
├── setup.sh / setup.bat            # Quick start scripts (NEW)
├── 
├── App.tsx                         # Main React app
├── server.js                       # Express backend + webhook
├── package.json                    # Dependencies
├── 
├── components/                     # React components
│   ├── SwipeCard.tsx
│   ├── MatchModal.tsx
│   ├── Navigation.tsx
│   └── ImportData.tsx
├── services/                       # Business logic
│   ├── newsService.ts
│   └── importService.ts
├── lib/                            # Utilities
│   ├── database.ts
│   ├── supabase.ts
│   └── importService.ts
└── api/                            # API handlers
    ├── webhook.ts
    └── webhook-handler.ts
```

## 🔑 Key Files

| File | Purpose |
|------|---------|
| `AI Agent workflow.json` | n8n workflow definition (UPDATED with webhook integration) |
| `N8N_WORKFLOW_INTEGRATION.md` | Complete integration documentation |
| `server.js` | Express backend with data ingestion endpoints |
| `App.tsx` | React frontend - main app component |
| `lib/database.ts` | Supabase database functions |
| `lib/supabase.ts` | Supabase client initialization |

## 🔧 Configuration

### Change Webhook Update Frequency
Edit `AI Agent workflow.json` → "Every 15 Minutes" node:
```json
"rule": {
  "interval": [
    {
      "field": "minutes",
      "minutesInterval": 5  // Change 15 to desired minutes
    }
  ]
}
```

### Change RSS Feed Sources
Edit "Workflow Configuration" node in workflow:
```json
{
  "name": "freelancerRssUrl",
  "value": "https://your-rss-feed.com/jobs.xml"
},
{
  "name": "aiNewsRssUrl",
  "value": "https://your-rss-feed.com/news.xml"
}
```

### Add Custom Headers to Webhook
In n8n "Send to FreelanceMatch App" node, add authentication:
```json
{
  "headerParametersJson": {
    "x-webhook-secret": "your-secret-key"
  }
}
```

## 🛡️ Security Best Practices

1. **Environment Variables**
   - Keep `.env.local` in `.gitignore`
   - Never commit secrets
   - Use different keys for different environments

2. **Webhook Security**
   - Set `WEBHOOK_SECRET` in `.env.local`
   - Add header validation in n8n
   - Use HTTPS in production

3. **Database Access**
   - Use Service Role Key only on backend
   - Anon Key for frontend client
   - Implement proper RLS policies

4. **API Keys**
   - Rotate keys regularly
   - Use environment-specific keys
   - Monitor usage and disable unused keys

## 📝 Logs & Monitoring

### View n8n Workflow Executions
1. Open workflow in n8n
2. Click "Executions" tab
3. View input/output for each run
4. Check for errors (red nodes)

### View Backend Logs
```bash
npm run server
# Logs appear in console
```

### View Database Logs
- Supabase Dashboard → Logs
- Filter by table or function
- Monitor insertion success/errors

## 🐛 Troubleshooting

### Issue: Webhook Not Receiving Data
**Solution:**
- [ ] Verify backend running: `npm run server`
- [ ] Check port 3001 is available
- [ ] Verify webhook URL in n8n
- [ ] Check firewall rules

### Issue: RSS Feeds Not Updating
**Solution:**
- [ ] Verify RSS URLs are valid (test in browser)
- [ ] Check n8n execution logs for errors
- [ ] Wait for next 15-minute cycle
- [ ] Check feed availability

### Issue: Data Not in Database
**Solution:**
- [ ] Verify `SUPABASE_SERVICE_ROLE_KEY` set
- [ ] Check database policies allow inserts
- [ ] Review app console for errors
- [ ] Verify table schema matches

### Issue: n8n Workflow Won't Start
**Solution:**
- [ ] Ensure n8n instance is running
- [ ] Check all required nodes have valid parameters
- [ ] Verify RSS feeds are accessible
- [ ] Check n8n logs for detailed errors

## 📚 Additional Resources

- [README.md](README.md) - Main project documentation
- [DATA_INGESTION.md](DATA_INGESTION.md) - All data import methods
- [N8N_WORKFLOW_INTEGRATION.md](N8N_WORKFLOW_INTEGRATION.md) - Detailed integration guide
- [SETUP.md](SETUP.md) - Initial setup instructions
- [GET_STARTED.md](GET_STARTED.md) - Getting started guide

## 🎓 Learning Resources

- [n8n Documentation](https://docs.n8n.io)
- [Supabase Guide](https://supabase.com/docs)
- [Clerk Auth Docs](https://clerk.com/docs)
- [React 19 Docs](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

## 🤝 Support

For issues or questions:
1. Check troubleshooting section above
2. Review integration documentation
3. Check n8n execution logs
4. Review server console output
5. Check database logs in Supabase

## 📈 Next Steps

1. ✅ Import workflow to n8n
2. ✅ Configure webhook URL
3. ✅ Start backend server
4. ✅ Activate workflow
5. ✅ Monitor first execution
6. ✅ Verify data in app
7. 🔄 Customize RSS sources
8. 🔄 Add additional transformations
9. 🔄 Set up monitoring/alerts
10. 🚀 Deploy to production

---

**Last Updated:** January 2026
**Version:** 1.0 (n8n Integration)
**Status:** Ready for Production
