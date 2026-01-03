// Express server for data ingestion
// Supports: Generic webhooks, CSV/JSON import, n8n workflows
// Run with: npm run server

import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import multer from 'multer';
import csv from 'csv-parser';
import { Readable } from 'stream';

dotenv.config({ path: '.env.local' });

const app = express();
const PORT = process.env.PORT || 3001;
const upload = multer({ storage: multer.memoryStorage() });

// Supabase client with service role key
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) {
  console.error('❌ Missing VITE_SUPABASE_URL in .env.local');
  process.exit(1);
}

if (!supabaseServiceKey) {
  console.warn('⚠️  SUPABASE_SERVICE_ROLE_KEY not set. Endpoints will not work.');
}

const supabase = supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey)
  : null;

app.use(cors());
app.use(express.json());

// Helper function to insert profile card
const insertProfileCard = async (cardData) => {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }
  const profileCard = {
    id: cardData.id || `import_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    type: cardData.type,
    title: cardData.title,
    subtitle: cardData.subtitle || '',
    description: cardData.description,
    image: cardData.image || `https://picsum.photos/400/600?random=${Date.now()}`,
    tags: Array.isArray(cardData.tags) ? cardData.tags : (cardData.tags ? cardData.tags.split(',').map(t => t.trim()) : []),
    rate_or_budget: cardData.rateOrBudget || cardData.rate_or_budget || 'N/A',
    location: cardData.location || 'Remote',
    source: cardData.source || 'api',
    metadata: cardData.metadata || {}
  };

  const { data, error } = await supabase
    .from('profile_cards')
    .insert(profileCard)
    .select()
    .single();

  if (error) throw error;
  return data;
};

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    endpoints: ['/api/webhook', '/api/jobs', '/api/news', '/api/import/json']
  });
});

// ============================================
// N8N API KEY MIDDLEWARE
// ============================================
const validateN8nApiKey = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const apiKey = process.env.N8N_API_KEY;

  // If no API key set, allow all (for development)
  if (!apiKey) {
    return next();
  }

  // Check Bearer token
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    if (token === apiKey) return next();
  }

  // Check api_key in body
  if (req.body?.api_key === apiKey) return next();

  // Check x-api-key header
  if (req.headers['x-api-key'] === apiKey) return next();

  return res.status(401).json({ error: 'Unauthorized' });
};

// ============================================
// N8N JOBS ENDPOINT (matches workflow /api/jobs)
// ============================================
async function handleJobsImport(req, res) {
  try {
    const jobData = req.body;
    const jobs = Array.isArray(jobData) ? jobData : [jobData];

    console.log(`📥 Received ${jobs.length} job(s) from n8n`);

    const results = [];
    for (const job of jobs) {
      try {
        const profileCard = {
          id: job.job_id || `n8n_job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: 'job',
          title: job.job_title || job.title,
          subtitle: job.category || job.job_category || 'Freelance',
          description: job.job_description || job.summary || job.description,
          image: `https://picsum.photos/seed/${Date.now()}/400/600`,
          tags: job.skills_required || job.skills || [],
          rate_or_budget: job.budget_range || 'Negotiable',
          location: 'Remote',
          source: 'n8n-jobs',
          metadata: {
            job_url: job.job_url,
            published_date: job.published_date,
            experience_level: job.experience_level,
            urgency: job.urgency,
            scraped_at: job.scraped_at
          }
        };

        const result = await insertProfileCard(profileCard);
        results.push({ success: true, id: result.id });
      } catch (error) {
        results.push({ success: false, error: error.message });
      }
    }

    console.log(`✅ Imported ${results.filter(r => r.success).length}/${jobs.length} jobs`);
    res.json({ success: true, imported: results.filter(r => r.success).length, results });
  } catch (error) {
    console.error('❌ Jobs import error:', error);
    res.status(500).json({ error: error.message });
  }
}

app.post('/api/jobs', validateN8nApiKey, handleJobsImport);
app.post('/api/jobs/import', validateN8nApiKey, handleJobsImport);

// ============================================
// N8N NEWS ENDPOINT (matches workflow /api/news)
// ============================================
async function handleNewsImport(req, res) {
  try {
    const newsData = req.body;
    const articles = Array.isArray(newsData) ? newsData : [newsData];

    console.log(`📰 Received ${articles.length} article(s) from n8n`);

    const results = [];
    for (const article of articles) {
      try {
        const profileCard = {
          id: `n8n_news_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: 'news',
          title: article.article_title || article.title,
          subtitle: article.source || 'AI News',
          description: article.summary || article.article_description || article.description,
          image: `https://picsum.photos/seed/${Date.now()}/400/600`,
          tags: article.key_topics || article.key_trends || [],
          rate_or_budget: article.importance_score ? `Score: ${article.importance_score}` : 'N/A',
          location: article.category || 'Tech',
          source: 'n8n-news',
          metadata: {
            article_url: article.article_url,
            published_date: article.published_date,
            sentiment: article.sentiment,
            key_takeaways: article.key_takeaways,
            scraped_at: article.scraped_at
          }
        };

        const result = await insertProfileCard(profileCard);
        results.push({ success: true, id: result.id });
      } catch (error) {
        results.push({ success: false, error: error.message });
      }
    }

    console.log(`✅ Imported ${results.filter(r => r.success).length}/${articles.length} articles`);
    res.json({ success: true, imported: results.filter(r => r.success).length, results });
  } catch (error) {
    console.error('❌ News import error:', error);
    res.status(500).json({ error: error.message });
  }
}

app.post('/api/news', validateN8nApiKey, handleNewsImport);
app.post('/api/ai-news/import', validateN8nApiKey, handleNewsImport);

// ============================================
// GENERIC WEBHOOK
// ============================================
app.post('/api/webhook', async (req, res) => {
  try {
    const webhookSecret = req.headers['x-webhook-secret'] || req.headers['authorization'];
    const expectedSecret = process.env.WEBHOOK_SECRET;

    if (expectedSecret && webhookSecret !== `Bearer ${expectedSecret}` && webhookSecret !== expectedSecret) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const payload = req.body;
    const items = Array.isArray(payload) ? payload : [payload];

    const results = [];
    for (const item of items) {
      if (!item.type || !item.title || !item.description) continue;
      try {
        const result = await insertProfileCard(item);
        results.push(result);
      } catch (error) {
        results.push({ error: error.message });
      }
    }

    res.json({ success: true, created: results.length, results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// JSON IMPORT
// ============================================
app.post('/api/import/json', async (req, res) => {
  try {
    const apiKey = req.headers['x-api-key'];
    const expectedKey = process.env.IMPORT_API_KEY;

    if (expectedKey && apiKey !== expectedKey) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const data = req.body;
    const items = Array.isArray(data) ? data : [data];

    const results = [];
    for (const item of items) {
      if (!item.type || !item.title || !item.description) {
        results.push({ error: 'Missing required fields', item });
        continue;
      }
      try {
        const result = await insertProfileCard(item);
        results.push({ success: true, id: result.id });
      } catch (error) {
        results.push({ error: error.message });
      }
    }

    res.json({ success: true, imported: results.filter(r => r.success).length, results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// AI AGENT WORKFLOW ENDPOINT
// ============================================
app.post('/api/ai-matched-jobs', validateN8nApiKey, async (req, res) => {
  try {
    const item = req.body;
    console.log('🤖 Received AI-matched job:', item.title);

    // Transform to profile_card format
    const profileCard = {
      id: `ai_match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: item.source && item.source.includes('News') ? 'news' : 'job',
      title: item.title,
      subtitle: item.source || 'AI Recommendation',
      description: item.contentSnippet || item.explanation || 'No description available',
      image: `https://picsum.photos/seed/${Date.now()}/400/600`, // Placeholder
      tags: item.keyMatchingSkills ? item.keyMatchingSkills.split(',').map(s => s.trim()) : [],
      rate_or_budget: item.matchScore ? `Match: ${item.matchScore}%` : 'N/A',
      location: 'Remote',
      source: 'ai-agent-workflow',
      metadata: {
        original_link: item.link,
        published_date: item.pubDate,
        match_score: item.matchScore,
        explanation: item.explanation,
        recommendation: item.recommendation,
        analyzed_at: item.analyzedAt
      }
    };

    const result = await insertProfileCard(profileCard);

    console.log(`✅ Saved AI match: ${result.title} (Score: ${item.matchScore})`);
    res.json({ success: true, id: result.id, matchScore: item.matchScore });
  } catch (error) {
    console.error('❌ AI match save error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// SERVER STARTUP
// ============================================
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`\n📡 N8N Endpoints:`);
  console.log(`   POST /api/jobs   - Jobs from n8n workflow`);
  console.log(`   POST /api/news   - News from n8n workflow`);
  console.log(`\n📡 Other Endpoints:`);
  console.log(`   POST /api/webhook      - Generic webhook`);
  console.log(`   POST /api/import/json  - JSON import`);
  console.log(`\n🔐 Set N8N_API_KEY in .env.local to secure n8n endpoints`);
});
