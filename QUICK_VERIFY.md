# ✅ Quick Verification - Is Your Data Working?

## Test in 60 Seconds

### 1. Check Backend (10 sec)
```bash
node test-webhook.js
```

Expected: `✓ All tests passed!`

### 2. Check Frontend (10 sec)
Open: `http://localhost:3000`

Expected: App loads, you can sign in

### 3. Check Database (15 sec)
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select project: `bwndvfdvjxmkmxbxffsn`
3. Click **profile_cards** table
4. Look for entries with recent `created_at` timestamps

Expected: See 3+ entries (jobs/news)

### 4. Check n8n (15 sec)
1. Go to [n8n Dashboard](https://moewbaobao.app.n8n.cloud/)
2. Click **rss-scraper** workflow
3. Click **Executions** tab
4. Look for green ✅ (successful) recent runs

Expected: 1+ successful execution in last 15 minutes

### 5. Check App (10 sec)
1. Open `http://localhost:3000`
2. Sign in with Clerk
3. Look at job/news cards

Expected: See cards with titles, descriptions, images

---

## If Something Doesn't Work

### ❌ Test webhook fails?
```bash
# Restart backend
npm run server

# Check .env.local has real Supabase keys
```

### ❌ Database shows no data?
```bash
# Run the schema in Supabase
# File: supabase-schema.sql
# Go to: Supabase → SQL Editor → Paste & Run
```

### ❌ No recent executions in n8n?
- Workflow might not be active
- Click **Play** button in n8n editor
- Or manually trigger:
  ```bash
  # From Windows terminal
  $webRequest = Invoke-WebRequest -Uri "https://moewbaobao.app.n8n.cloud/webhook/rss-scraper" -Method POST
  $webRequest.Content
  ```

### ❌ App shows no cards?
1. Verify you signed in with Clerk
2. Check browser console (F12) for errors
3. Verify Supabase data exists (see step 3 above)
4. Restart frontend: `npm run dev`

---

## What Each Component Does

| Component | Purpose | How to Verify |
|-----------|---------|---------------|
| **n8n** | Fetches data, triggers every 15 min | Check Executions dashboard |
| **Backend** | Receives data, saves to DB | Run `test-webhook.js` |
| **Supabase** | Stores data in tables | Check `profile_cards` table |
| **Frontend** | Displays cards | Open app at localhost:3000 |

---

## Data Flow Diagram

```
Every 15 minutes:
  n8n workflow runs
    ↓
  Reads RSS feeds
    ↓
  Sends to backend at localhost:3001
    ↓
  Backend saves to Supabase
    ↓
  App fetches from Supabase
    ↓
  Cards appear in your app ✨
```

---

## Still Not Working?

### Most Common Issues:

1. **Wrong Supabase Key**
   - Solution: Update `.env.local` with real `SUPABASE_SERVICE_ROLE_KEY`
   - Get from: Supabase → Settings → API → Service Role

2. **Backend Not Running**
   - Solution: `npm run server` in new terminal
   - Check it says: `🚀 Data ingestion server running`

3. **n8n Not Active**
   - Solution: Go to n8n → Click Play button
   - Should show blue "Active" status

4. **Database Schema Missing**
   - Solution: Run `supabase-schema.sql` in Supabase SQL Editor
   - Paste entire file → Click Run

---

## Success! 🎉

Once all 5 checks pass:
- ✅ Data is flowing from Google Sheets → n8n → Backend → Supabase → App
- ✅ New cards appear every 15 minutes
- ✅ You can trigger manual updates
- ✅ System is production-ready

Your smart appointment system is **LIVE** and working! 🚀
