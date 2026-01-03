# 🎯 Production Deployment & Operations Guide

## Phase 1: Pre-Production (Local Verification)

### Checklist Before Going Live

- [ ] Database schema deployed in Supabase
- [ ] All webhook tests passing (3/3)
- [ ] No console errors in browser
- [ ] Can sign up / sign in successfully
- [ ] Cards loading with sample data
- [ ] Swipe functionality working
- [ ] Matches creating properly
- [ ] Messages sending/receiving
- [ ] n8n workflow active and executing
- [ ] Google Sheets connected and receiving data

---

## Phase 2: Production Deployment

### Architecture for Production

```
                    ┌─────────────────┐
                    │  Your Domain    │
                    │  yourdomain.com │
                    └────────┬────────┘
                             │
         ┌───────────────────┼───────────────────┐
         │                   │                   │
    ┌────▼────┐         ┌────▼────┐        ┌────▼────┐
    │ Frontend │         │ Backend  │        │ Database │
    │ (Vercel) │         │(Railway) │        │(Supabase)│
    │          │         │          │        │          │
    │ React    │◄──────► │ Node.js  │◄──────►│ Tables   │
    │ Vite     │ HTTPS   │ Express  │ HTTPS  │ Auth     │
    └──────────┘         └────┬─────┘        └──────────┘
                              │
                    ┌─────────▼──────────┐
                    │  n8n (Workflow)    │
                    │ moewbaobao.app...  │
                    │                    │
                    │ Runs every 15 min  │
                    │ Sends to Backend   │
                    └──────────┬─────────┘
                               │
                        ┌──────▼──────┐
                        │Google Sheets│
                        │  (Data)     │
                        └─────────────┘
```

---

## Production Step 1: Deploy Backend

### Option A: Railway.app (Recommended - 5 min)

1. **Create Railway Account**
   - Go to https://railway.app
   - Sign up with GitHub/Google
   - Click **"New Project"**

2. **Deploy Your Repository**
   - Select **"Deploy from GitHub"**
   - Connect your GitHub repo: `Meow563/downloader`
   - Railway auto-detects Node.js
   - Sets up environment variables

3. **Add Environment Variables**
   - Go to **Variables** tab
   - Add all variables from `.env.local`:
     ```
     VITE_SUPABASE_URL=https://...
     VITE_SUPABASE_ANON_KEY=sb_...
     SUPABASE_SERVICE_ROLE_KEY=eyJ...
     VITE_CLERK_PUBLISHABLE_KEY=pk_...
     WEBHOOK_SECRET=your-secret
     ```

4. **Get Your Backend URL**
   - Railway generates: `https://yourapp-production.railway.app`
   - Copy this URL

### Option B: Heroku (Alternative - 8 min)

1. Create account at https://heroku.com
2. Install Heroku CLI
3. Run:
   ```bash
   heroku login
   heroku create your-app-name
   git push heroku main
   ```

4. Set environment variables:
   ```bash
   heroku config:set SUPABASE_SERVICE_ROLE_KEY=eyJ...
   heroku config:set VITE_SUPABASE_URL=...
   # ... etc for all variables
   ```

---

## Production Step 2: Deploy Frontend

### Option A: Vercel (Recommended - 5 min)

1. **Create Vercel Account**
   - Go to https://vercel.com
   - Sign up with GitHub

2. **Import Project**
   - Click **"New Project"**
   - Select repository: `Meow563/downloader`
   - Configure build:
     - Framework: **Vite**
     - Build command: `npm run build`
     - Output: `dist`

3. **Add Environment Variables**
   ```
   VITE_CLERK_PUBLISHABLE_KEY=pk_...
   VITE_SUPABASE_URL=https://...
   VITE_SUPABASE_ANON_KEY=sb_...
   VITE_API_URL=https://your-railway-backend.railway.app
   ```

4. **Deploy**
   - Vercel auto-deploys on push to main
   - Get domain: `yourapp.vercel.app`

### Option B: Netlify (Alternative - 5 min)

1. Go to https://netlify.com
2. Click **"Add new site"** → **"Import an existing project"**
3. Select GitHub repo
4. Build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
5. Add environment variables and deploy

---

## Production Step 3: Update n8n Webhook

1. **Go to n8n Dashboard**
   - https://moewbaobao.app.n8n.cloud

2. **Edit Workflow**
   - Click **rss-scraper** workflow
   - Find **"Send to FreelanceMatch App"** node

3. **Update URL**
   - Old: `http://localhost:3001/api/webhook`
   - New: `https://your-railway-backend.railway.app/api/webhook`

4. **Test**
   - Click **"Test"** button
   - Should see 200 OK response

5. **Activate**
   - Click **Play** button
   - Workflow now active

---

## Production Step 4: Update Clerk Settings

1. **Go to Clerk Dashboard**
   - https://dashboard.clerk.com

2. **Add Production Domain**
   - Go to **Configure** → **Domains**
   - Add your Vercel domain: `yourapp.vercel.app`
   - Add your custom domain if using one

3. **Update Authorized Origins**
   - Add your production domain
   - Add `localhost:3000` for local dev

4. **Verify Setup**
   - Test sign up/sign in on production

---

## Production Step 5: Database Backup

1. **Enable Automated Backups**
   - Supabase → **Settings** → **Backups**
   - Enable automatic daily backups

2. **Test Restoration**
   - Create test backup
   - Verify you can restore

3. **Document Procedures**
   - Save backup restoration process
   - Document disaster recovery plan

---

## Monitoring & Maintenance

### Daily Checks
- [ ] n8n workflow ran successfully (check Executions)
- [ ] No errors in application logs
- [ ] Database has new profile cards
- [ ] Users can sign in and use app

### Weekly Checks
- [ ] Review workflow executions for patterns
- [ ] Check database storage usage
- [ ] Verify Google Sheets receiving data
- [ ] Test critical workflows

### Monthly Maintenance
- [ ] Update dependencies: `npm update`
- [ ] Review security patches
- [ ] Backup critical data
- [ ] Performance optimization review

---

## Performance Optimization

### Frontend Optimization
```bash
# Build analysis
npm run build

# Measure bundle size
npm install -g source-map-explorer
source-map-explorer dist/**/*.js
```

### Database Optimization
1. Add indexes for frequently queried columns
2. Archive old swipes/messages
3. Monitor slow queries

### Workflow Optimization
1. Reduce n8n execution frequency if not needed
2. Filter data before saving to database
3. Cache frequently accessed data

---

## Troubleshooting Production Issues

### Issue: Frontend Can't Connect to Backend
**Solution:**
1. Check CORS settings in backend
2. Verify API URL in frontend `.env`
3. Check backend is running: `GET /health`
4. Verify HTTPS certificates

### Issue: Data Not Updating
**Solution:**
1. Check n8n Executions tab
2. Verify webhook URL in n8n points to production
3. Check Supabase database for new entries
4. Review backend logs

### Issue: Authentication Failing
**Solution:**
1. Verify Clerk keys correct
2. Verify domain added to Clerk dashboard
3. Check browser console for errors
4. Clear browser cache and cookies

### Issue: Database Connection Error
**Solution:**
1. Verify `SUPABASE_SERVICE_ROLE_KEY` is correct
2. Check database is running
3. Review Supabase status page
4. Check network connectivity

---

## Scaling Considerations

### When You Have 100+ Users
- Enable Supabase connection pooling
- Implement API rate limiting
- Add caching layer (Redis)
- Monitor database performance

### When You Have 1000+ Users
- Migrate to dedicated database
- Implement CDN for frontend assets
- Add API load balancing
- Implement data archival strategy

### When You Have 10000+ Users
- Implement microservices architecture
- Add message queue (e.g., RabbitMQ)
- Implement real-time messaging (WebSocket)
- Consider GraphQL for queries

---

## Disaster Recovery Plan

### Backup Strategy
- Daily automated Supabase backups
- Weekly manual backups to S3
- Code backups in GitHub
- Configuration backup in secure location

### Recovery Procedures
1. **Database Corruption**: Restore from latest backup
2. **Data Loss**: Recover from daily backup
3. **Service Outage**: Failover to backup domain
4. **Code Issues**: Rollback to previous version

### Testing Backup Recovery
- Test weekly: Restore backup to test database
- Verify: All tables and data present
- Document: Time required to restore
- Plan: Communicate timeline to users

---

## Security Checklist

### Before Going Live
- [ ] Remove console.log statements (debugging code)
- [ ] Enable HTTPS everywhere
- [ ] Set secure CORS origins
- [ ] Rotate all API keys
- [ ] Enable database backups
- [ ] Set up SSL/TLS certificates
- [ ] Configure firewall rules
- [ ] Enable rate limiting
- [ ] Set up error tracking (Sentry)
- [ ] Enable GDPR compliance logging

### Ongoing Security
- [ ] Monitor for suspicious activities
- [ ] Keep dependencies updated
- [ ] Review access logs weekly
- [ ] Rotate credentials monthly
- [ ] Penetration testing quarterly
- [ ] Security audit annually

---

## Cost Optimization

### Estimated Monthly Costs

| Service | Free Tier | Cost if Exceeded |
|---------|-----------|-----------------|
| Vercel | Up to 100 GB/month | $0.15/GB |
| Railway | Up to $5 free | $10-50/month |
| Supabase | 500MB storage | $10/100GB |
| Clerk | Up to 10,000 MAU | $0.07/MAU |
| n8n Cloud | 1000 workflow executions | $50-300/month |

**Total Estimated: $0-30/month** (if staying under free tiers)

### Cost Reduction Tips
1. Optimize n8n workflow frequency
2. Archive old data regularly
3. Use CDN for static assets
4. Compress database backups
5. Monitor and limit API calls

---

## Going Live Checklist

### Week Before Launch
- [ ] Load testing completed
- [ ] All bugs fixed
- [ ] Security review passed
- [ ] Backup plan documented
- [ ] Monitoring setup complete
- [ ] Team trained on procedures

### Launch Day
- [ ] Monitor all systems 24/7
- [ ] Have support team on standby
- [ ] Communications plan ready
- [ ] Rollback plan ready

### Post-Launch
- [ ] Monitor error rates
- [ ] Track user feedback
- [ ] Performance metrics
- [ ] Database growth rate
- [ ] API response times

---

## Success Criteria for Production

✅ **Production Deployment Complete When:**

1. Frontend loads without errors
2. Users can sign up/sign in
3. Data updates automatically
4. All features working as designed
5. Performance acceptable (< 3s page load)
6. Error rate < 0.1%
7. 99.9% uptime maintained
8. Support process in place

---

## Summary

```
🚀 Deployment Timeline:
- Backend: 10 minutes (Railway)
- Frontend: 10 minutes (Vercel)
- n8n Update: 5 minutes
- Testing: 15 minutes
- Total: ~40 minutes

📊 Monthly Cost: $0-30 (free tiers)

🎯 After This Setup:
- ✅ Production ready
- ✅ Auto-scaling
- ✅ Globally distributed
- ✅ Monitored 24/7
```

---

**Next: Follow the production deployment steps above!**
