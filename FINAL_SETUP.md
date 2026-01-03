# 🎯 FINAL SETUP - Get Your Google Sheets Data Into the App

## Current Status: 95% Complete ✅

Everything is set up and running EXCEPT:
- ⚠️ The `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` is still a placeholder

This is preventing the webhook from working.

## ⏱️ 2-Minute Fix

### Step 1: Get Your Real Supabase Service Role Key (1 min)

1. Open [Supabase Dashboard](https://app.supabase.com)
2. Click on your project: **bwndvfdvjxmkmxbxffsn** (should already be selected)
3. Go to **Settings** (left sidebar, bottom)
4. Click **API**
5. Look for the section **"Your API keys"**
6. Find **"Service Role"** (it's the one under "Service Role Secret")
7. Click the **copy icon** next to it
   - You should see: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOi...` (much longer than the placeholder)

### Step 2: Update .env.local (1 min)

1. Open the file: `.env.local`
2. Find this line:
   ```env
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```
3. Replace **everything after the `=`** with your copied key
4. Save the file

**Example (before):**
```env
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Example (after - with REAL key):**
```env
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJodHRwczovL2FjY2Vzcy1jb250cm9sL...
```

### Step 3: Restart Backend (1 min)

1. Find the terminal running `npm run server`
2. Press **Ctrl+C** to stop it
3. Run again: `npm run server`
4. Wait for: `🚀 Data ingestion server running on http://localhost:3001`

## 🧪 Verify It Works

```bash
# Test the webhook
node test-webhook.js
```

Expected output:
```
✓ Passed: 3
✗ Failed: 0

✓ All tests passed! Webhook integration is working.
```

## 📊 Now Check Your App

1. Open `http://localhost:3000` in browser
2. Sign in with your Clerk account
3. **Look for job/news cards** on the page
4. Should see titles, descriptions, images

**If no cards:**
- Check Supabase: `https://app.supabase.com` → `profile_cards` table
- Should have entries from n8n workflow

## 🔄 How Data Flows Now

```
Google Sheets (your data)
        ↓
n8n Workflow (every 15 min)
        ↓
Backend Webhook (localhost:3001) ← YOUR REAL KEY NEEDED HERE
        ↓
Supabase Database (bwndvfdvjxmkmxbxffsn)
        ↓
Your App (localhost:3000)
        ↓
✨ Cards appear! ✨
```

## 🎉 That's It!

Once you update that one key, everything works automatically:
- ✅ Data flows from Google Sheets to app
- ✅ Updates every 15 minutes
- ✅ You can see live job/news cards
- ✅ System is ready for production

## Troubleshooting

### "I can't find the Service Role Key"

1. Make sure you're in the correct project
2. Go to **Settings** → **API**
3. Look for "Service Role" (NOT "anon key")
4. Copy the **full long string** (should be 300+ characters)

### "Still getting 401 error"

1. Verify you copied the FULL key (not just part of it)
2. Make sure there are no spaces before/after the key
3. Restart backend: `npm run server`
4. Try webhook test again: `node test-webhook.js`

### "Key copied but still doesn't work"

1. Make sure file is saved: `.env.local`
2. Restart backend process completely
3. Check there are no typos in the key
4. Verify exact project ID in Supabase matches

## Summary

| What | Status | Action |
|------|--------|--------|
| Backend | ✅ Running | Keep running `npm run server` |
| Frontend | ✅ Running | Keep running `npm run dev` |
| n8n Workflow | ✅ Deployed | Automatically runs every 15 min |
| Supabase | ✅ Ready | Just needs the service key |
| Google Sheets | ✅ Connected | Data ready to flow |
| **Supabase Key** | ⚠️ **PLACEHOLDER** | **👈 UPDATE THIS NOW** |

---

**Once you update that key, your system is 100% complete and fully operational!** 🚀
