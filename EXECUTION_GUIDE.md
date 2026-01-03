# 🚀 EXECUTION GUIDE - FreelanceMatch with AI Agent Workflow

## ⚡ TL;DR - Quick Start (5 minutes)

```bash
# 1. Install dependencies
npm install

# 2. Setup .env.local with your credentials (see below)
# ... create .env.local file ...

# 3. Terminal 1: Start Backend
npm run server

# 4. Terminal 2: Start Frontend
npm run dev

# 5. Terminal 3: Deploy workflow to n8n.io and activate it
# (See "Deploying the Workflow" section)

# 6. Verify integration (optional)
node test-webhook.js
```

---

## 📋 Step-by-Step Execution Guide

### Step 1: Prerequisites Setup

**1.1 Create Free Accounts** (if you don't have them):
- [Clerk](https://dashboard.clerk.com) - User authentication
- [Supabase](https://app.supabase.com) - Database
- [n8n](https://n8n.io) - Workflow automation (free tier available)

**1.2 Verify Node.js Installation**
```bash
node --version   # Should be 18 or higher
npm --version    # Should be 9 or higher
```

### Step 2: Get Your Credentials

**2.1 From Clerk Dashboard:**
1. Go to https://dashboard.clerk.com
2. Select your application
3. Go to **API Keys** tab
4. Copy **Publishable Key**
5. Save it: `VITE_CLERK_PUBLISHABLE_KEY=pk_test_xxxxx`

**2.2 From Supabase Dashboard:**
1. Go to https://app.supabase.com
2. Select your project
3. Go to **Settings** → **API**
4. Copy **Project URL**
5. Copy **anon/public key**
6. Go to **Settings** → **API** → **Service Role**
7. Copy **Service Role Key** (⚠️ Keep secret!)
8. Save them:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
   ```

**2.3 (Optional) From Google Cloud:**
1. Get Gemini API key (for AI news feature)
2. Save it: `GEMINI_API_KEY=AIzaSy...`

### Step 3: Create .env.local File

In your project root directory, create `.env.local`:

```env
# =========================
# Clerk Authentication
# =========================
VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here

# =========================
# Supabase Database
# =========================
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# =========================
# Optional: Webhook Security
# =========================
WEBHOOK_SECRET=your-random-secret-key-12345

# =========================
# Optional: Data Import API
# =========================
IMPORT_API_KEY=your-import-api-key

# =========================
# Optional: AI News (Gemini)
# =========================
GEMINI_API_KEY=AIzaSyD7Y...
```

**⚠️ IMPORTANT:** Add `.env.local` to `.gitignore` (already done in this project)

### Step 4: Initialize Supabase Database

1. Go to Supabase Dashboard
2. Select your project
3. Go to **SQL Editor**
4. Click **New Query**
5. Open [supabase-schema.sql](supabase-schema.sql) file
6. Copy **all** the SQL content
7. Paste into Supabase SQL Editor
8. Click **Run**
9. Wait for tables and policies to be created

### Step 5: Install Dependencies

```bash
npm install
```

This installs all required packages (React, TypeScript, Supabase, Clerk, etc.)

### Step 6: Run the Application

You can run frontend and backend separately or together:

#### Option A: Using Setup Script (Recommended)

**Windows:**
```bash
# Frontend only
setup.bat frontend

# Backend only (in another terminal)
setup.bat backend

# Both together
setup.bat both
```

**macOS/Linux:**
```bash
chmod +x setup.sh

# Frontend only
./setup.sh frontend

# Backend only (in another terminal)
./setup.sh backend

# Both together
./setup.sh both
```

#### Option B: Manual Commands

**Terminal 1 - Backend (Webhook Server):**
```bash
npm run server
# Output: "✅ Webhook server running on port 3001"
```

**Terminal 2 - Frontend (Vite Dev Server):**
```bash
npm run dev
# Output: "➜ Local: http://localhost:3000"
```

### Step 7: Access the Application

Open your browser:
- **Frontend:** http://localhost:3000
- **Backend:** http://localhost:3001

### Step 8: Deploy Workflow to n8n

**8.1 Import Workflow to n8n.io:**

1. Sign up/Login to [n8n.io](https://n8n.io)
2. Create a new workflow (or open existing)
3. Click **Import from file** (top menu)
4. Select [AI Agent workflow.json](AI Agent workflow.json)
5. Wait for import to complete

**8.2 Configure the Workflow:**

1. Click **"Send to FreelanceMatch App"** node (HTTP Request)
2. Update the URL:
   - **Local testing:** `http://localhost:3001/api/webhook`
   - **Production:** `https://yourdomain.com:3001/api/webhook`
3. (Optional) Add webhook secret header:
   - Click **Authentication** dropdown
   - Add **HTTP Header Auth**
   - Header name: `x-webhook-secret`
   - Value: (your WEBHOOK_SECRET)

**8.3 Test the Configuration:**

1. Click the **"Test"** button on the HTTP Request node
2. You should see a successful response (200 OK)
3. Check your app's database to see if test data was inserted

**8.4 Activate the Workflow:**

1. Click the **Play** button (top-right)
2. Workflow is now active
3. Will run every 15 minutes automatically

### Step 9: Monitor the Workflow

**9.1 View Executions in n8n:**

1. Go to **Executions** tab
2. You should see execution history
3. Click any execution to view:
   - Input data (RSS feed items)
   - Output data (formatted for app)
   - Errors (if any)

**9.2 View Data in Your App:**

1. Open http://localhost:3000
2. Sign in to your account
3. Go to **Jobs** or **Freelancers** tab
4. New profile cards from RSS feeds should appear

**9.3 Verify in Database:**

1. Supabase Dashboard → **profile_cards** table
2. Filter by `created_at` (recently created)
3. Verify data structure matches expected format

### Step 10: Test the Webhook (Optional)

Run the included test script:

```bash
# Test with local server
node test-webhook.js

# Test with custom URL
node test-webhook.js http://your-server:3001
```

Expected output:
```
✓ Passed: 3
✗ Failed: 0
✓ All tests passed! Webhook integration is working.
```

---

## 🔄 Data Flow Diagram

```
┌─────────────────────┐
│  n8n Workflow       │
│  (Every 15 min)     │
└──────────┬──────────┘
           │
           ├─→ RSS Feed 1 (Freelancer Jobs)
           │
           ├─→ RSS Feed 2 (AI News)
           │
           ↓
┌─────────────────────┐
│ Combine & Format    │
│ Data Transformation │
└──────────┬──────────┘
           │
           ├─→ ┌──────────────────┐
           │   │ Google Sheets    │ (Archived)
           │   └──────────────────┘
           │
           └─→ ┌──────────────────┐
               │ FreelanceMatch   │
               │ Webhook          │
               │ (localhost:3001) │
               └────────┬─────────┘
                        │
                        ↓
               ┌──────────────────┐
               │   Express        │
               │   Server         │
               │   /api/webhook   │
               └────────┬─────────┘
                        │
                        ↓
               ┌──────────────────┐
               │ Supabase         │
               │ profile_cards    │
               │ (Database)       │
               └────────┬─────────┘
                        │
                        ↓
               ┌──────────────────┐
               │ React Frontend   │
               │ (localhost:3000) │
               │ Display Cards    │
               └──────────────────┘
```

---

## 🧪 Testing Checklist

- [ ] Node.js 18+ installed
- [ ] All credentials in `.env.local`
- [ ] Supabase tables created
- [ ] Backend server running (`npm run server`)
- [ ] Frontend server running (`npm run dev`)
- [ ] Can login at http://localhost:3000
- [ ] Workflow imported to n8n
- [ ] Webhook URL updated in workflow
- [ ] Workflow activated (Play button clicked)
- [ ] Test webhook returns 200 OK
- [ ] Profile cards appear in app after 15 minutes
- [ ] Data visible in Supabase database

---

## 🚨 Common Issues & Solutions

### "Cannot find module" Error
```bash
# Solution: Reinstall dependencies
rm -rf node_modules
npm install
```

### "Port already in use" Error
```bash
# Solution: Kill process on port 3000/3001
# Windows:
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# macOS/Linux:
lsof -i :3001
kill -9 <PID>
```

### "SUPABASE_SERVICE_ROLE_KEY not set" Warning
```bash
# Solution: Add to .env.local
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
```

### Webhook Not Receiving Data
1. Ensure backend is running: `npm run server`
2. Verify URL in n8n (no typos)
3. Check firewall allows port 3001
4. Run test: `node test-webhook.js`

### RSS Feeds Not Updating
1. Verify feeds are accessible in browser
2. Check n8n execution logs
3. Wait for next 15-minute trigger
4. Check time in server vs. n8n

---

## 🔐 Security Checklist

- [ ] `.env.local` in `.gitignore`
- [ ] Never share `SUPABASE_SERVICE_ROLE_KEY`
- [ ] Set `WEBHOOK_SECRET` in production
- [ ] Use HTTPS for webhook in production
- [ ] Rotate API keys regularly
- [ ] Monitor Supabase logs for unauthorized access

---

## 📊 Production Deployment

When ready to deploy to production:

1. **Backend Server:**
   ```bash
   npm run build
   npm run server  # Use process manager like PM2
   ```

2. **Frontend Build:**
   ```bash
   npm run build
   # Deploy to Vercel, Netlify, or your hosting
   ```

3. **n8n Workflow:**
   - Update webhook URL to: `https://yourdomain.com/api/webhook`
   - Configure environment variables in n8n
   - Enable error notifications

4. **Environment Variables:**
   - Use environment-specific .env files
   - Never hardcode secrets
   - Use secrets management tool

---

## 📞 Support Resources

- **Project README:** [README.md](README.md)
- **Setup Guide:** [SETUP.md](SETUP.md)
- **Data Ingestion:** [DATA_INGESTION.md](DATA_INGESTION.md)
- **Workflow Integration:** [N8N_WORKFLOW_INTEGRATION.md](N8N_WORKFLOW_INTEGRATION.md)
- **Full Summary:** [INTEGRATION_SUMMARY.md](INTEGRATION_SUMMARY.md)

---

## ✅ Success Indicators

You'll know everything is working when:

1. ✅ Frontend loads at http://localhost:3000
2. ✅ Can sign in with Clerk
3. ✅ Backend webhook receives test data
4. ✅ Profile cards appear in database
5. ✅ n8n workflow shows successful executions
6. ✅ New data arrives every 15 minutes
7. ✅ Data visible in app UI

---

**Created:** January 2026  
**Status:** Ready for Production  
**Version:** 1.0
