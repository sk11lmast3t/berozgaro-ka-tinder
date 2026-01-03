# N8N Workflow Integration

This directory contains the n8n workflow configuration for automated data ingestion.

## Overview

The workflow performs:
1. **Freelancer Jobs Ingestion** - Scrapes jobs every 6 hours, enriches with AI, posts to backend
2. **AI News Ingestion** - Scrapes AI news every 6 hours, analyzes with AI, posts to backend
3. **Error Monitoring** - Logs errors to Google Sheets and sends email alerts

## Setup Instructions

### 1. Import Workflow

1. Open your n8n instance
2. Go to **Workflows** → **Import from File**
3. Select `workflow-template.json`
4. The workflow will be imported with placeholders

### 2. Configure Credentials

You need to set up the following credentials in n8n:

| Credential Type | Purpose |
|-----------------|---------|
| **Google Sheets OAuth2** | Access to store data in spreadsheets |
| **OpenAI API** | AI enrichment of jobs and news |
| **SMTP** | Email alerts for errors |

### 3. Update Configuration Nodes

After importing, update the "Workflow Configuration" nodes with your values:

```
JOBS_SHEET_ID: 1FTpOmjatZIlD-VR67IvnYCp0dB-KZJ6cUyhUSXBF7F4
NEWS_SHEET_ID: 19Gu3xXtWIoOuF9LNTS2Y1HbvHVc0pMYuefOCXKzohQY
LOGS_SHEET_ID: 1EBRHhTC_xhcNwis1MILAlG2Aq9RamUdWo64qiLeHu48
BACKEND_API_URL: http://localhost:3000/api
ALERT_EMAIL: syedabdulsami71@gmail.com
```

### 4. Start Backend Server

Make sure the backend server is running to receive workflow data:

```bash
npm run server
```

The server exposes these endpoints:
- `POST /api/jobs/import` - Receives enriched job data
- `POST /api/ai-news/import` - Receives analyzed news articles

### 5. Activate Workflow

In n8n, toggle the workflow to **Active** to start the scheduled triggers.

## API Authentication

All requests from n8n include the API key in the Authorization header:

```
Authorization: Bearer 13145622acc1f3fe746ea80c345e13ed
```

## Troubleshooting

- **Workflow not triggering**: Check if the workflow is activated
- **Google Sheets errors**: Reconnect OAuth credentials
- **Backend connection refused**: Ensure server is running on port 3000
- **Email not sending**: Verify SMTP credentials in n8n
## 🟢 AI Agent Workflow (Advanced)
This workflow uses an AI agent to fetch RSS feeds, analyze them against your user profile (from Google Sheets), and recommend the best matches.

### 1. Prerequisite: Google Sheet for User Profile
Create a Google Sheet with a tab named `Sheet2` and the following headers in row 1:
- `Skills`
- `Experience`
- `Preferences`

Fill in row 2 with your details.

### 2. Import Workflow
1. Import `n8n/ai-agent-workflow-template.json` into n8n.
2. Open the **Workflow Configuration** node.
3. Update these values:
   - `BACKEND_API_URL`: Your backend URL (e.g., `http://localhost:3001/api`)
   - `API_KEY`: Your N8N_API_KEY from `.env.local`
   - `SHEET_ID_USER_PROFILE`: The ID of your Google Sheet
   - `freelancerRssUrl`: (Optional) Your custom Freelancer RSS feed
   - `aiNewsRssUrl`: (Optional) Your custom AI News search feed

### 3. Setup Credentials
- **OpenAI**: Add your OpenAI API key credentials in n8n.
- **Google Sheets**: Ensure your Google Sheets credentials are authorized.

### 4. Run & Verify
- Execute the workflow manually.
- It will:
    1. Fetch Jobs & News
    2. Read your Profile from Sheets
    3. Use AI to Match them
    4. Post matches to your App's **Feed**.
- Check your app's "Swipe" feed for new cards tagged as "AI Match".
