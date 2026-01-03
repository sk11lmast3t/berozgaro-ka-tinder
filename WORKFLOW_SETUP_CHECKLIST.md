# ✅ AI Workflow Integration - Complete Setup Checklist

## Current Status
- ✅ Backend server running on port 3001
- ✅ Frontend running on port 3000
- ✅ Webhook endpoint responding
- ❌ Data not appearing (needs configuration)

## Why Data Isn't Showing Up

The n8n AI Agent workflow hasn't been configured yet. It needs to:
1. Fetch data from RSS feeds
2. Send to your webhook endpoint
3. Save to your database via Supabase

## Step-by-Step Setup

### STEP 1: Verify Environment Variables (5 min)
**File:** `.env.local`

Checklist:
- [ ] `VITE_SUPABASE_URL` = Actual Supabase project URL
- [ ] `VITE_SUPABASE_ANON_KEY` = Real anon key
- [ ] `SUPABASE_SERVICE_ROLE_KEY` = Real service role key (NOT placeholder)
- [ ] `VITE_CLERK_PUBLISHABLE_KEY` = Set
- [ ] `WEBHOOK_SECRET` = Set to secure random value (optional but recommended)

**Get these from:** [Supabase Dashboard](https://app.supabase.com)

**If not set:**
→ Follow: `ENV_SETUP_GUIDE.md`

### STEP 2: Verify Database Schema (5 min)
**File:** `supabase-schema.sql`

Checklist:
- [ ] Run the SQL schema in Supabase SQL Editor
- [ ] Tables created: profile_cards, swipes, matches, messages, user_profiles
- [ ] Row-level security enabled
- [ ] Indexes created

**If not done:**
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Go to **SQL Editor**
3. Open `supabase-schema.sql` file
4. Copy all SQL
5. Paste into Supabase SQL Editor
6. Click **Run**

### STEP 3: Test Webhook (2 min)
**Command:**
```bash
node test-webhook.js
```

Expected output:
```
✓ Passed: 3
✗ Failed: 0
```

**If tests fail:**
- Check if backend is running: `npm run server`
- Verify `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` is correct
- Check backend console for errors

### STEP 4: Setup n8n Workflow (15 min)
**File:** `AI Agent workflow.json`

Steps:
1. [ ] Go to [n8n.io](https://n8n.io) and create account
2. [ ] Create new workflow
3. [ ] Import `AI Agent workflow.json`
4. [ ] Update webhook URL (if using ngrok):
   - Run: `ngrok http 3001`
   - Copy URL: `https://abc123.ngrok.io`
   - In n8n, find "Send to FreelanceMatch App" node
   - Change URL to: `https://abc123.ngrok.io/api/webhook`
5. [ ] (Optional) Add webhook secret header
6. [ ] (Optional) Configure Google Sheets integration
7. [ ] Click **Test** button
8. [ ] Click **Play** to activate

**Detailed guide:** `N8N_SETUP_GUIDE.md`

### STEP 5: Verify Data Flow (5 min)

Check these in order:

1. **n8n Dashboard:**
   - Go to Executions tab
   - Should see "Running" or "Completed" status
   - Click any execution to see the data

2. **Backend Console:**
   - Should see POST requests to `/api/webhook`
   - Should see successful database inserts

3. **Application (http://localhost:3000):**
   - Sign in with your Clerk account
   - Should see new job and news cards
   - Cards should have titles, descriptions, images

4. **Supabase Dashboard:**
   - Go to **profile_cards** table
   - Should see new rows with data
   - Check `created_at` to confirm recent entries

## Troubleshooting

### "Unauthorized" Error on Test
→ `SUPABASE_SERVICE_ROLE_KEY` is wrong or placeholder
→ Follow: `ENV_SETUP_GUIDE.md`

### Workflow Not Executing in n8n
→ Webhook URL not updated
→ Follow: `N8N_SETUP_GUIDE.md` - Step 3A

### Data Inserted But Not Showing in App
→ Check Supabase table exists
→ Verify Clerk authentication works
→ Check browser console for errors

### ngrok URL Expired
→ Restart ngrok: `ngrok http 3001`
→ Update URL in n8n workflow

## Quick Commands

```bash
# Start backend
npm run server

# Start frontend
npm run dev

# Test webhook
node test-webhook.js

# Start ngrok tunnel (requires ngrok installed)
ngrok http 3001

# View Supabase
# Go to: https://app.supabase.com

# View n8n
# Go to: https://n8n.io
```

## File Reference

| File | Purpose |
|------|---------|
| `.env.local` | Environment variables (credentials) |
| `supabase-schema.sql` | Database schema definition |
| `AI Agent workflow.json` | n8n workflow configuration |
| `test-webhook.js` | Webhook testing script |
| `ENV_SETUP_GUIDE.md` | Detailed env vars setup |
| `N8N_SETUP_GUIDE.md` | Detailed n8n workflow setup |

## Timeline

- **5 min:** Verify environment variables
- **5 min:** Run database schema
- **2 min:** Test webhook
- **15 min:** Setup and activate n8n workflow
- **5 min:** Verify data is flowing

**Total: ~30 minutes to full setup**

---

💡 **Pro Tip:** Do STEP 1 first - most issues come from wrong/placeholder credentials!
