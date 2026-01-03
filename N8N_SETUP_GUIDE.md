# N8N Workflow Setup Guide

## Problem
The AI Agent workflow is not running because:
1. It hasn't been imported to n8n.io
2. The webhook URL is hardcoded to `localhost:3001` (only works locally)
3. Google Sheets credentials need to be configured

## Solution - 3 Steps

### Step 1: Export Your Application for Public Access

Before deploying to n8n, you need a public URL for your webhook. Options:

**Option A: Use ngrok (Recommended for Testing)**
```bash
# Install ngrok: https://ngrok.com/download
# Or use npm: npm install -g ngrok

# Create public tunnel to localhost:3001
ngrok http 3001
# You'll get a URL like: https://abc123.ngrok.io
```

**Option B: Deploy to Production Server**
- Deploy backend to AWS, Heroku, or your own server
- Get a public URL (e.g., https://yourapp.com)

**Option C: Use Localhost with ngrok Permanently**
- Keep ngrok running and use the generated URL

### Step 2: Import Workflow to n8n.io

1. Sign up/Login to [n8n.io](https://n8n.io)
2. Click **"+ Create Workflow"**
3. Click **"Import from file"** (or paste JSON)
4. Select [AI Agent workflow.json](AI Agent workflow.json)
5. Wait for import to complete

### Step 3: Configure Workflow for Your Environment

#### A. Update Webhook URL
1. Click the **"Send to FreelanceMatch App"** node (HTTP Request)
2. Change URL from `http://localhost:3001/api/webhook` to your public URL:
   - With ngrok: `https://abc123.ngrok.io/api/webhook`
   - With production: `https://yourapp.com/api/webhook`
3. Save

#### B. (Optional) Add Webhook Secret
If you set `WEBHOOK_SECRET` in `.env.local`:
1. Click **"Send to FreelanceMatch App"** node
2. Scroll to **Authentication** section
3. Change authentication from **Generic** to **Custom Headers**
4. Add header:
   - Name: `x-webhook-secret`
   - Value: (your WEBHOOK_SECRET from .env.local)
5. Save

#### C. Configure Google Sheets (Optional)
1. Click **"Save to Google Sheets"** node
2. Click **"Authenticate"** button
3. Sign in with your Google account
4. Allow n8n to access Google Sheets
5. Select your spreadsheet and sheet name
6. Save

### Step 4: Test the Workflow

1. Click **"Test"** or **"Execute"** button
2. Check if data arrives in your app
3. Verify in Supabase: Go to `profile_cards` table
4. Look for newly created records

### Step 5: Activate Workflow

1. Click the **Play** button (top-right)
2. Workflow will now run every 15 minutes
3. You should see new job and news cards in your app

## Troubleshooting

### Data Not Appearing
- [ ] Is ngrok running? (if using ngrok)
- [ ] Is the webhook URL correct in n8n?
- [ ] Is the backend server running? (`npm run server`)
- [ ] Check n8n execution logs for errors
- [ ] Check backend server console for errors

### Webhook Returns 400 Error
- [ ] Check if `.env.local` has `SUPABASE_SERVICE_ROLE_KEY`
- [ ] Check if Supabase connection is working
- [ ] Test webhook locally: `node test-webhook.js`

### Google Sheets Not Updating
- [ ] Check if Google authentication was successful
- [ ] Verify correct spreadsheet ID and sheet name
- [ ] Check n8n logs for Google Sheets errors

## Testing Without n8n (Local Testing)

To verify your webhook works locally:

```bash
node test-webhook.js
# Should output: ✓ All tests passed!
```

This tests without needing n8n to be running.

## Next Steps

Once workflow is working:
1. Deploy backend to production server
2. Update webhook URL to production domain
3. Remove ngrok dependency
4. Activate workflow in n8n
5. Monitor execution history in n8n dashboard

---

**Need Help?**
- Check n8n docs: https://docs.n8n.io
- Check workflow logs in n8n dashboard
- Check backend logs: `npm run server`
