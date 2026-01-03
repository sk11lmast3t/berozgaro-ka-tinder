# 🔑 Setup Environment Variables - IMPORTANT

## Problem
Your webhook is returning 401 Unauthorized because the `.env.local` file has placeholder values instead of your actual credentials.

## Solution - Get Your Actual Credentials

### 1️⃣ Get Supabase Keys

**CRITICAL FOR WORKFLOW:** You have the Supabase credentials but need to update the SERVICE_ROLE_KEY

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project: **bwndvfdvjxmkmxbxffsn**
3. Go to **Settings** → **API**
4. Copy these keys:
   - **Project URL** → Copy to `VITE_SUPABASE_URL`
   - **anon/public key** → Copy to `VITE_SUPABASE_ANON_KEY`
   - **Service Role Key** → Copy to `SUPABASE_SERVICE_ROLE_KEY` (⚠️ KEEP SECRET!)

**Update .env.local:**
```env
VITE_SUPABASE_URL=https://bwndvfdvjxmkmxbxffsn.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_q5LGa8Q_Ir8Qz_kMTXlRxw_15TD3Vlz
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9ABCD... (FULL KEY)
```

### 2️⃣ Get Clerk Keys (Already Done ✓)

Your Clerk key is set:
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_Y2xvc2UtZ3J1Yi0wLmNsZXJrLmFjY291bnRzLmRldiQ
```

### 3️⃣ Optional: Get Google Sheets Access (For AI News)

If you want Google Sheets integration in n8n workflow:
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create OAuth 2.0 credentials
3. Configure in n8n when setting up workflow

### 4️⃣ Optional: Get Gemini API Key (For AI Features)

If you want AI-powered features:
1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Create API key
3. Add to `.env.local`:
```env
GEMINI_API_KEY=YOUR_KEY_HERE
```

## Current Status

✅ **Already Set:**
- Clerk authentication
- Supabase URL and anon key
- Gemini API key

⚠️ **NEEDS UPDATE:**
- Supabase Service Role Key (replace the placeholder)

## How to Find Supabase Service Role Key

1. Open [Supabase Dashboard](https://app.supabase.com)
2. Click on project: **bwndvfdvjxmkmxbxffsn**
3. Go to **Settings** (bottom left)
4. Click **API**
5. Under "Your API keys" section, find **"Service role"** key
6. Click "Copy" button
7. Paste the FULL key into `.env.local` (replace `eyJhbGciOi...`)

## After Updating .env.local

1. **Restart backend server:**
   ```bash
   npm run server
   ```

2. **Test webhook:**
   ```bash
   node test-webhook.js
   ```
   
   You should see: ✓ All tests passed!

3. **Then setup n8n workflow** (see N8N_SETUP_GUIDE.md)

## ⚠️ Security Warning

**NEVER COMMIT .env.local TO GITHUB!**
- `.env.local` is in `.gitignore` (already excluded)
- Service Role Key is secret - don't share it
- Each environment should have its own `.env.local`

---

**Once you update the Service Role Key and restart the server, the webhook tests should pass!**
