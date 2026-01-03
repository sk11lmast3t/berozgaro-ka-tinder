-- ============================================
-- HIRING PLATFORM TRANSFORMATION
-- Complete idempotent migration
-- Version: 1.0.0
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For text search

-- ============================================
-- SKILL TAXONOMY
-- Canonical skill names with aliases for matching
-- ============================================

CREATE TABLE IF NOT EXISTS skills (
  id SERIAL PRIMARY KEY,
  canonical_name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  aliases TEXT[] DEFAULT '{}',
  parent_skill_id INT REFERENCES skills(id),
  demand_score NUMERIC DEFAULT 50 CHECK (demand_score BETWEEN 0 AND 100),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skills_category ON skills(category);
CREATE INDEX IF NOT EXISTS idx_skills_aliases ON skills USING GIN(aliases);
CREATE INDEX IF NOT EXISTS idx_skills_name_trgm ON skills USING GIN(canonical_name gin_trgm_ops);

-- Seed essential skills
INSERT INTO skills (canonical_name, category, aliases) VALUES
  ('JavaScript', 'Frontend', ARRAY['JS', 'Javascript', 'java script']),
  ('TypeScript', 'Frontend', ARRAY['TS', 'Typescript']),
  ('React.js', 'Frontend', ARRAY['React', 'ReactJS', 'react.js']),
  ('Vue.js', 'Frontend', ARRAY['Vue', 'VueJS', 'vue.js']),
  ('Angular', 'Frontend', ARRAY['AngularJS', 'Angular.js']),
  ('Next.js', 'Frontend', ARRAY['NextJS', 'Next', 'next.js']),
  ('Node.js', 'Backend', ARRAY['Node', 'NodeJS', 'node.js']),
  ('Python', 'Backend', ARRAY['python3', 'Python3']),
  ('Java', 'Backend', ARRAY['java']),
  ('Go', 'Backend', ARRAY['Golang', 'golang']),
  ('Rust', 'Backend', ARRAY['rust-lang']),
  ('PostgreSQL', 'Database', ARRAY['Postgres', 'psql', 'PG']),
  ('MongoDB', 'Database', ARRAY['Mongo', 'mongo']),
  ('Redis', 'Database', ARRAY['redis']),
  ('AWS', 'Cloud', ARRAY['Amazon Web Services', 'amazon aws']),
  ('GCP', 'Cloud', ARRAY['Google Cloud', 'Google Cloud Platform']),
  ('Azure', 'Cloud', ARRAY['Microsoft Azure', 'MS Azure']),
  ('Docker', 'DevOps', ARRAY['docker']),
  ('Kubernetes', 'DevOps', ARRAY['K8s', 'k8s']),
  ('GraphQL', 'API', ARRAY['graphql', 'GQL']),
  ('REST API', 'API', ARRAY['REST', 'RESTful', 'restful api']),
  ('Machine Learning', 'AI/ML', ARRAY['ML', 'ml']),
  ('TensorFlow', 'AI/ML', ARRAY['tensorflow', 'TF']),
  ('PyTorch', 'AI/ML', ARRAY['pytorch']),
  ('CSS', 'Frontend', ARRAY['css3', 'CSS3']),
  ('Tailwind CSS', 'Frontend', ARRAY['Tailwind', 'tailwindcss']),
  ('Figma', 'Design', ARRAY['figma']),
  ('UI/UX Design', 'Design', ARRAY['UI Design', 'UX Design', 'Product Design']),
  ('Agile', 'Methodology', ARRAY['Scrum', 'agile methodology']),
  ('Git', 'Tools', ARRAY['GitHub', 'GitLab', 'version control'])
ON CONFLICT (canonical_name) DO NOTHING;

-- ============================================
-- USER PROFILES ENHANCEMENT
-- Add reputation, verification, and matching fields
-- ============================================

ALTER TABLE user_profiles 
  ADD COLUMN IF NOT EXISTS years_experience INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC,
  ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS timezone_offset INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS available_from DATE,
  ADD COLUMN IF NOT EXISTS verified BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS verification_level TEXT DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS reputation_score NUMERIC DEFAULT 50,
  ADD COLUMN IF NOT EXISTS response_rate NUMERIC DEFAULT 50,
  ADD COLUMN IF NOT EXISTS response_time_hours INT,
  ADD COLUMN IF NOT EXISTS total_hires INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_projects INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ai_bio TEXT,
  ADD COLUMN IF NOT EXISTS ai_bio_updated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS spam_score NUMERIC DEFAULT 0;

-- Add constraints
DO $$
BEGIN
  ALTER TABLE user_profiles ADD CONSTRAINT chk_reputation_range 
    CHECK (reputation_score BETWEEN 0 AND 100);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE user_profiles ADD CONSTRAINT chk_response_rate_range 
    CHECK (response_rate BETWEEN 0 AND 100);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE user_profiles ADD CONSTRAINT chk_spam_score_range 
    CHECK (spam_score BETWEEN 0 AND 100);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ============================================
-- USER SKILLS JUNCTION TABLE
-- Links users to normalized skills with proficiency
-- ============================================

CREATE TABLE IF NOT EXISTS user_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  skill_id INT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  proficiency INT NOT NULL CHECK (proficiency BETWEEN 1 AND 5),
  years_with_skill INT,
  endorsed_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_user_skills_user ON user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_skill ON user_skills(skill_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_proficiency ON user_skills(proficiency DESC);

-- ============================================
-- PROFILE CARDS ENHANCEMENT
-- Add owner, budget range, and AI metadata
-- ============================================

ALTER TABLE profile_cards 
  ADD COLUMN IF NOT EXISTS owner_id TEXT REFERENCES user_profiles(user_id),
  ADD COLUMN IF NOT EXISTS min_experience INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS max_experience INT DEFAULT 99,
  ADD COLUMN IF NOT EXISTS budget_min NUMERIC,
  ADD COLUMN IF NOT EXISTS budget_max NUMERIC,
  ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS timezone_requirement TEXT DEFAULT 'any',
  ADD COLUMN IF NOT EXISTS work_type TEXT DEFAULT 'remote',
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS duration_weeks INT,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS view_count INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS swipe_right_count INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS match_count INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ai_enhanced BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS ai_description TEXT,
  ADD COLUMN IF NOT EXISTS spam_score NUMERIC DEFAULT 0;

-- ============================================
-- CARD SKILLS JUNCTION TABLE
-- Job/freelancer skill requirements
-- ============================================

CREATE TABLE IF NOT EXISTS card_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  card_id TEXT NOT NULL REFERENCES profile_cards(id) ON DELETE CASCADE,
  skill_id INT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  required_level INT NOT NULL CHECK (required_level BETWEEN 1 AND 5),
  is_required BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(card_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_card_skills_card ON card_skills(card_id);
CREATE INDEX IF NOT EXISTS idx_card_skills_skill ON card_skills(skill_id);

-- ============================================
-- USER PREFERENCES
-- Pre-swipe filter settings
-- ============================================

CREATE TABLE IF NOT EXISTS user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT UNIQUE NOT NULL REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  min_budget NUMERIC,
  max_budget NUMERIC,
  preferred_work_types TEXT[] DEFAULT ARRAY['remote'],
  preferred_categories TEXT[] DEFAULT ARRAY[]::TEXT[],
  excluded_categories TEXT[] DEFAULT ARRAY[]::TEXT[],
  min_reputation INT DEFAULT 0,
  verified_only BOOLEAN DEFAULT FALSE,
  timezone_requirement TEXT DEFAULT 'any',
  min_experience INT DEFAULT 0,
  max_experience INT DEFAULT 99,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- SWIPES ENHANCEMENT
-- Track match score and viewing behavior
-- ============================================

ALTER TABLE swipes 
  ADD COLUMN IF NOT EXISTS match_score INT,
  ADD COLUMN IF NOT EXISTS time_spent_ms INT,
  ADD COLUMN IF NOT EXISTS skills_viewed BOOLEAN DEFAULT FALSE;

-- ============================================
-- MATCHES ENHANCEMENT
-- Track hiring outcomes and explanations
-- ============================================

ALTER TABLE matches 
  ADD COLUMN IF NOT EXISTS match_score INT,
  ADD COLUMN IF NOT EXISTS match_explanation TEXT,
  ADD COLUMN IF NOT EXISTS matched_skills INT[],
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS hired_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS feedback_given BOOLEAN DEFAULT FALSE;

-- ============================================
-- MATCH SCORES AUDIT TABLE
-- Historical score calculations for debugging/ML
-- ============================================

CREATE TABLE IF NOT EXISTS match_scores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  card_id TEXT NOT NULL,
  total_score INT NOT NULL,
  skills_score INT,
  experience_score INT,
  budget_score INT,
  reputation_score INT,
  availability_score INT,
  timezone_score INT,
  response_rate_score INT,
  breakdown JSONB,
  explanation TEXT,
  calculated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_match_scores_user_card ON match_scores(user_id, card_id);
CREATE INDEX IF NOT EXISTS idx_match_scores_score ON match_scores(total_score DESC);
CREATE INDEX IF NOT EXISTS idx_match_scores_calculated ON match_scores(calculated_at DESC);

-- ============================================
-- FIX: Update profile_cards to allow NEWS type and lowercase
-- ============================================
ALTER TABLE profile_cards DROP CONSTRAINT IF EXISTS profile_cards_type_check;
ALTER TABLE profile_cards ADD CONSTRAINT profile_cards_type_check 
  CHECK (type IN ('JOB', 'FREELANCER', 'NEWS', 'job', 'freelancer', 'news'));

-- ============================================
-- VERIFICATIONS TABLE
-- Multi-layer identity verification
-- ============================================

CREATE TABLE IF NOT EXISTS verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  verified_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_verifications_user ON verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_verifications_type ON verifications(type);

-- ============================================
-- REPORTS TABLE
-- Abuse/spam reporting
-- ============================================

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id TEXT NOT NULL,
  reported_user_id TEXT,
  reported_card_id TEXT,
  reason TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending',
  reviewed_at TIMESTAMPTZ,
  reviewed_by TEXT,
  action_taken TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_reported_user ON reports(reported_user_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_created ON reports(created_at DESC);

-- ============================================
-- ACTIVITY LOG
-- For reputation calculation
-- ============================================

CREATE TABLE IF NOT EXISTS activity_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  target_id TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_type ON activity_log(event_type);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_log(created_at DESC);

-- ============================================
-- SAVED CARDS (Bookmarks)
-- ============================================

CREATE TABLE IF NOT EXISTS saved_cards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  card_id TEXT NOT NULL REFERENCES profile_cards(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, card_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_cards_user ON saved_cards(user_id);

-- ============================================
-- PERFORMANCE INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_profile_cards_active_type ON profile_cards(is_active, type) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_profile_cards_budget ON profile_cards(budget_min, budget_max);
CREATE INDEX IF NOT EXISTS idx_profile_cards_owner ON profile_cards(owner_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_reputation ON user_profiles(reputation_score DESC) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_user_profiles_verified ON user_profiles(verified) WHERE verified = true;
CREATE INDEX IF NOT EXISTS idx_user_profiles_active ON user_profiles(is_active) WHERE is_active = true;

-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- Proper security - no more "return true"
-- ============================================

-- Drop old permissive policies
DROP POLICY IF EXISTS "Profile cards are viewable by everyone" ON profile_cards;
DROP POLICY IF EXISTS "Service role can insert profile cards" ON profile_cards;
DROP POLICY IF EXISTS "Users can view own swipes" ON swipes;
DROP POLICY IF EXISTS "Users can insert own swipes" ON swipes;
DROP POLICY IF EXISTS "Users can view own matches" ON matches;
DROP POLICY IF EXISTS "Users can insert own matches" ON matches;
DROP POLICY IF EXISTS "Users can view messages in own matches" ON messages;
DROP POLICY IF EXISTS "Users can insert messages in own matches" ON messages;
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON user_profiles;

-- Profile Cards: Active cards viewable, own cards editable
CREATE POLICY "profile_cards_select_active" ON profile_cards
  FOR SELECT USING (is_active = true OR owner_id = current_setting('app.current_user_id', true));

CREATE POLICY "profile_cards_insert_own" ON profile_cards
  FOR INSERT WITH CHECK (owner_id = current_setting('app.current_user_id', true) OR current_setting('app.is_service_role', true)::boolean = true);

CREATE POLICY "profile_cards_update_own" ON profile_cards
  FOR UPDATE USING (owner_id = current_setting('app.current_user_id', true));

-- Swipes: Users can only access their own swipes
CREATE POLICY "swipes_select_own" ON swipes
  FOR SELECT USING (user_id = current_setting('app.current_user_id', true));

CREATE POLICY "swipes_insert_own" ON swipes
  FOR INSERT WITH CHECK (user_id = current_setting('app.current_user_id', true));

-- Matches: Users can access matches they're part of
CREATE POLICY "matches_select_own" ON matches
  FOR SELECT USING (
    user_id_1 = current_setting('app.current_user_id', true) OR 
    user_id_2 = current_setting('app.current_user_id', true)
  );

CREATE POLICY "matches_insert_own" ON matches
  FOR INSERT WITH CHECK (user_id_1 = current_setting('app.current_user_id', true));

CREATE POLICY "matches_update_own" ON matches
  FOR UPDATE USING (
    user_id_1 = current_setting('app.current_user_id', true) OR 
    user_id_2 = current_setting('app.current_user_id', true)
  );

-- Messages: Users can access messages in their matches
CREATE POLICY "messages_select_own_match" ON messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM matches m 
      WHERE m.id = messages.match_id 
      AND (m.user_id_1 = current_setting('app.current_user_id', true) 
           OR m.user_id_2 = current_setting('app.current_user_id', true))
    )
  );

CREATE POLICY "messages_insert_own_match" ON messages
  FOR INSERT WITH CHECK (
    sender_id = current_setting('app.current_user_id', true) AND
    EXISTS (
      SELECT 1 FROM matches m 
      WHERE m.id = messages.match_id 
      AND (m.user_id_1 = current_setting('app.current_user_id', true) 
           OR m.user_id_2 = current_setting('app.current_user_id', true))
    )
  );

-- User Profiles: Read own, read active others
CREATE POLICY "user_profiles_select" ON user_profiles
  FOR SELECT USING (user_id = current_setting('app.current_user_id', true) OR is_active = true);

CREATE POLICY "user_profiles_insert_own" ON user_profiles
  FOR INSERT WITH CHECK (user_id = current_setting('app.current_user_id', true) OR current_setting('app.is_service_role', true)::boolean = true);

CREATE POLICY "user_profiles_update_own" ON user_profiles
  FOR UPDATE USING (user_id = current_setting('app.current_user_id', true));

-- Skills: Public read
CREATE POLICY "skills_select_all" ON skills FOR SELECT USING (true);

-- User Skills: Own access
CREATE POLICY "user_skills_select" ON user_skills
  FOR SELECT USING (user_id = current_setting('app.current_user_id', true));

CREATE POLICY "user_skills_insert_own" ON user_skills
  FOR INSERT WITH CHECK (user_id = current_setting('app.current_user_id', true));

CREATE POLICY "user_skills_update_own" ON user_skills
  FOR UPDATE USING (user_id = current_setting('app.current_user_id', true));

CREATE POLICY "user_skills_delete_own" ON user_skills
  FOR DELETE USING (user_id = current_setting('app.current_user_id', true));

-- Card Skills: Public read if card is active
CREATE POLICY "card_skills_select" ON card_skills
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profile_cards pc WHERE pc.id = card_skills.card_id AND pc.is_active = true)
  );

-- User Preferences: Own access only
CREATE POLICY "user_preferences_select_own" ON user_preferences
  FOR SELECT USING (user_id = current_setting('app.current_user_id', true));

CREATE POLICY "user_preferences_insert_own" ON user_preferences
  FOR INSERT WITH CHECK (user_id = current_setting('app.current_user_id', true));

CREATE POLICY "user_preferences_update_own" ON user_preferences
  FOR UPDATE USING (user_id = current_setting('app.current_user_id', true));

-- Reports: Insert own, no select (admin only)
CREATE POLICY "reports_insert_own" ON reports
  FOR INSERT WITH CHECK (reporter_id = current_setting('app.current_user_id', true));

-- Enable RLS on new tables
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE card_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_cards ENABLE ROW LEVEL SECURITY;

-- Match Scores: Own access
CREATE POLICY "match_scores_select_own" ON match_scores
  FOR SELECT USING (user_id = current_setting('app.current_user_id', true));

-- Verifications: Own access
CREATE POLICY "verifications_select_own" ON verifications
  FOR SELECT USING (user_id = current_setting('app.current_user_id', true));

-- Saved Cards: Own access
CREATE POLICY "saved_cards_all_own" ON saved_cards
  FOR ALL USING (user_id = current_setting('app.current_user_id', true));

-- Activity Log: Service role only for insert
CREATE POLICY "activity_log_insert" ON activity_log
  FOR INSERT WITH CHECK (current_setting('app.is_service_role', true)::boolean = true);

-- ============================================
-- GET RANKED CANDIDATES FUNCTION
-- Core matching algorithm - no randomness
-- ============================================

CREATE OR REPLACE FUNCTION get_ranked_candidates(
  p_user_id TEXT,
  p_limit INT DEFAULT 20,
  p_offset INT DEFAULT 0,
  p_min_score INT DEFAULT 50,
  p_budget_min NUMERIC DEFAULT NULL,
  p_budget_max NUMERIC DEFAULT NULL,
  p_min_experience INT DEFAULT NULL,
  p_max_experience INT DEFAULT NULL,
  p_verified_only BOOLEAN DEFAULT FALSE,
  p_work_types TEXT[] DEFAULT NULL,
  p_skill_ids INT[] DEFAULT NULL
)
RETURNS TABLE (
  card_id TEXT,
  match_score INT,
  skills_matched INT,
  skills_total INT,
  experience_fit INT,
  budget_fit INT,
  reputation INT,
  explanation TEXT,
  is_verified BOOLEAN,
  card_data JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_skill_ids INT[];
  v_user_rate NUMERIC;
  v_user_experience INT;
  v_user_role TEXT;
  v_target_type TEXT;
BEGIN
  -- Get user context
  SELECT 
    up.hourly_rate,
    up.years_experience,
    up.role
  INTO v_user_rate, v_user_experience, v_user_role
  FROM user_profiles up
  WHERE up.user_id = p_user_id;

  -- Get user skills
  SELECT ARRAY_AGG(skill_id) INTO v_user_skill_ids
  FROM user_skills WHERE user_id = p_user_id;
  
  v_user_skill_ids := COALESCE(v_user_skill_ids, ARRAY[]::INT[]);

  -- Determine target type based on user role
  v_target_type := CASE WHEN v_user_role = 'CLIENT' THEN 'FREELANCER' ELSE 'JOB' END;

  RETURN QUERY
  WITH user_swipes AS (
    SELECT s.card_id FROM swipes s WHERE s.user_id = p_user_id
  ),
  candidate_scores AS (
    SELECT 
      pc.id,
      -- Skills overlap calculation (30% weight, max 30 points)
      COALESCE(
        (SELECT (COUNT(*)::FLOAT / NULLIF((SELECT COUNT(*) FROM card_skills cs2 WHERE cs2.card_id = pc.id), 0)) * 30
         FROM card_skills cs 
         WHERE cs.card_id = pc.id 
         AND cs.skill_id = ANY(v_user_skill_ids)),
        0
      )::INT AS skills_score,
      
      -- Count of matched skills
      COALESCE(
        (SELECT COUNT(*)::INT FROM card_skills cs 
         WHERE cs.card_id = pc.id AND cs.skill_id = ANY(v_user_skill_ids)),
        0
      ) AS matched_skill_count,
      
      -- Total required skills
      COALESCE(
        (SELECT COUNT(*)::INT FROM card_skills cs WHERE cs.card_id = pc.id),
        0
      ) AS total_skill_count,
      
      -- Experience fit calculation (20% weight, max 20 points)
      CASE 
        WHEN v_user_experience IS NULL THEN 10 -- neutral if not set
        WHEN v_user_experience >= COALESCE(pc.min_experience, 0) 
             AND v_user_experience <= COALESCE(pc.max_experience, 99) THEN 20
        WHEN v_user_experience < COALESCE(pc.min_experience, 0) THEN 
          GREATEST(0, (v_user_experience::FLOAT / NULLIF(pc.min_experience, 0)) * 20)::INT
        ELSE -- overqualified
          GREATEST(14, 20 - ((v_user_experience - pc.max_experience) * 2))::INT
      END AS exp_score,
      
      -- Budget alignment calculation (15% weight, max 15 points)
      CASE
        WHEN v_user_rate IS NULL OR pc.budget_min IS NULL THEN 8 -- neutral if not set
        WHEN v_user_rate >= COALESCE(pc.budget_min, 0) 
             AND v_user_rate <= COALESCE(pc.budget_max, 999999) THEN 15
        WHEN v_user_rate < pc.budget_min THEN
          GREATEST(0, (v_user_rate / NULLIF(pc.budget_min, 0)) * 15)::INT
        ELSE -- rate too high
          GREATEST(0, 15 - ((v_user_rate - pc.budget_max) / NULLIF(pc.budget_max, 1) * 15))::INT
      END AS budget_score,
      
      -- Reputation score (15% weight, max 15 points)
      COALESCE(owner.reputation_score * 0.15, 7.5)::INT AS rep_score,
      
      -- Availability match (10% weight, max 10 points)
      CASE 
        WHEN pc.start_date IS NULL THEN 7
        WHEN pc.start_date >= CURRENT_DATE THEN 10
        ELSE 5
      END AS avail_score,
      
      -- Timezone proximity (5% weight, max 5 points)
      5 AS tz_score, -- Simplified for now
      
      -- Response rate (5% weight, max 5 points)
      COALESCE(owner.response_rate * 0.05, 2.5)::INT AS response_score,
      
      -- Trust multiplier
      CASE WHEN owner.verified = true THEN 1.15 ELSE 1.0 END AS trust_mult,
      
      -- Owner verification status
      COALESCE(owner.verified, false) AS verified,
      
      -- Full card data as JSONB
      jsonb_build_object(
        'id', pc.id,
        'type', pc.type,
        'title', pc.title,
        'subtitle', pc.subtitle,
        'description', COALESCE(pc.ai_description, pc.description),
        'image', pc.image,
        'tags', pc.tags,
        'rateOrBudget', pc.rate_or_budget,
        'location', pc.location,
        'budgetMin', pc.budget_min,
        'budgetMax', pc.budget_max,
        'minExperience', pc.min_experience,
        'maxExperience', pc.max_experience,
        'workType', pc.work_type,
        'skills', (
          SELECT jsonb_agg(jsonb_build_object(
            'id', s.id,
            'name', s.canonical_name,
            'required', cs.is_required,
            'level', cs.required_level
          ))
          FROM card_skills cs
          JOIN skills s ON s.id = cs.skill_id
          WHERE cs.card_id = pc.id
        ),
        'owner', CASE WHEN owner.user_id IS NOT NULL THEN
          jsonb_build_object(
            'id', owner.user_id,
            'name', owner.name,
            'avatar', owner.avatar,
            'verified', owner.verified,
            'reputation', owner.reputation_score
          )
        ELSE NULL END
      ) AS card_json
      
    FROM profile_cards pc
    LEFT JOIN user_profiles owner ON owner.user_id = pc.owner_id
    WHERE pc.type = v_target_type
      AND pc.is_active = true
      AND pc.id NOT IN (SELECT us.card_id FROM user_swipes us)
      -- Apply filters
      AND (p_budget_min IS NULL OR pc.budget_max >= p_budget_min)
      AND (p_budget_max IS NULL OR pc.budget_min <= p_budget_max)
      AND (p_min_experience IS NULL OR pc.max_experience >= p_min_experience)
      AND (p_max_experience IS NULL OR pc.min_experience <= p_max_experience)
      AND (p_verified_only = false OR owner.verified = true)
      AND (p_work_types IS NULL OR pc.work_type = ANY(p_work_types))
      AND (p_skill_ids IS NULL OR EXISTS (
        SELECT 1 FROM card_skills cs WHERE cs.card_id = pc.id AND cs.skill_id = ANY(p_skill_ids)
      ))
      AND COALESCE(pc.spam_score, 0) < 60
  ),
  final_scores AS (
    SELECT 
      cs.id,
      -- Total score with trust multiplier (max ~115 for verified, ~100 for unverified)
      ROUND((cs.skills_score + cs.exp_score + cs.budget_score + cs.rep_score + 
             cs.avail_score + cs.tz_score + cs.response_score) * cs.trust_mult)::INT AS total,
      cs.matched_skill_count,
      cs.total_skill_count,
      cs.exp_score,
      cs.budget_score,
      cs.rep_score,
      cs.verified,
      cs.card_json
    FROM candidate_scores cs
  )
  SELECT 
    fs.id,
    fs.total,
    fs.matched_skill_count,
    fs.total_skill_count,
    fs.exp_score,
    fs.budget_score,
    fs.rep_score,
    CASE 
      WHEN fs.matched_skill_count >= 5 THEN 'Excellent skill match with ' || fs.matched_skill_count || ' matching skills'
      WHEN fs.matched_skill_count >= 3 THEN 'Good skill overlap - ' || fs.matched_skill_count || ' skills match'
      WHEN fs.matched_skill_count >= 1 THEN 'Some skills align - ' || fs.matched_skill_count || ' match'
      ELSE 'Profile-based recommendation'
    END ||
    CASE WHEN fs.exp_score >= 18 THEN ', experience level fits well' ELSE '' END ||
    CASE WHEN fs.budget_score >= 12 THEN ', budget aligns' ELSE '' END ||
    CASE WHEN fs.verified THEN ', verified profile' ELSE '' END,
    fs.verified,
    fs.card_json
  FROM final_scores fs
  WHERE fs.total >= p_min_score
  ORDER BY fs.total DESC, fs.matched_skill_count DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

-- ============================================
-- CALCULATE REPUTATION FUNCTION
-- Cron job logic for reputation scoring
-- ============================================

CREATE OR REPLACE FUNCTION calculate_reputation(p_user_id TEXT)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_base_score NUMERIC := 50;
  v_response_bonus NUMERIC := 0;
  v_hire_bonus NUMERIC := 0;
  v_report_penalty NUMERIC := 0;
  v_activity_bonus NUMERIC := 0;
  v_verification_bonus NUMERIC := 0;
  v_final_score NUMERIC;
  v_response_rate NUMERIC;
  v_total_hires INT;
  v_last_active TIMESTAMPTZ;
  v_verified BOOLEAN;
  v_report_count INT;
BEGIN
  -- Get user stats
  SELECT 
    response_rate,
    total_hires,
    last_active_at,
    verified
  INTO v_response_rate, v_total_hires, v_last_active, v_verified
  FROM user_profiles WHERE user_id = p_user_id;
  
  -- Response rate bonus (0-15 points)
  v_response_bonus := CASE 
    WHEN v_response_rate >= 90 THEN 15
    WHEN v_response_rate >= 70 THEN 10
    WHEN v_response_rate >= 50 THEN 5
    ELSE 0
  END;
  
  -- Successful hires bonus (0-20 points, 2 per hire, max 20)
  v_hire_bonus := LEAST(COALESCE(v_total_hires, 0) * 2, 20);
  
  -- Report penalty (-5 per valid report, max -30)
  SELECT COUNT(*) INTO v_report_count
  FROM reports 
  WHERE reported_user_id = p_user_id 
    AND status = 'actioned';
  v_report_penalty := GREATEST(v_report_count * -5, -30);
  
  -- Recent activity bonus (0-10 points)
  v_activity_bonus := CASE 
    WHEN v_last_active > NOW() - INTERVAL '1 day' THEN 10
    WHEN v_last_active > NOW() - INTERVAL '7 days' THEN 5
    WHEN v_last_active > NOW() - INTERVAL '30 days' THEN 2
    ELSE 0
  END;
  
  -- Verification bonus (0-5 points)
  v_verification_bonus := CASE WHEN v_verified THEN 5 ELSE 0 END;
  
  -- Calculate final score (clamped to 0-100)
  v_final_score := GREATEST(0, LEAST(100,
    v_base_score + v_response_bonus + v_hire_bonus + 
    v_report_penalty + v_activity_bonus + v_verification_bonus
  ));
  
  -- Update stored reputation
  UPDATE user_profiles 
  SET reputation_score = v_final_score,
      updated_at = NOW()
  WHERE user_id = p_user_id;
  
  RETURN v_final_score;
END;
$$;

-- ============================================
-- BATCH REPUTATION UPDATE
-- For cron job execution
-- ============================================

CREATE OR REPLACE FUNCTION batch_update_reputations()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INT := 0;
  v_user_id TEXT;
BEGIN
  FOR v_user_id IN 
    SELECT user_id FROM user_profiles WHERE is_active = true
  LOOP
    PERFORM calculate_reputation(v_user_id);
    v_count := v_count + 1;
  END LOOP;
  
  RETURN v_count;
END;
$$;

-- ============================================
-- NORMALIZE SKILL FUNCTION
-- Find or create normalized skill from free text
-- ============================================

CREATE OR REPLACE FUNCTION normalize_skill(p_skill_name TEXT)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_skill_id INT;
  v_normalized_name TEXT;
BEGIN
  -- Clean input
  v_normalized_name := TRIM(LOWER(p_skill_name));
  
  -- Try exact match on canonical name
  SELECT id INTO v_skill_id FROM skills 
  WHERE LOWER(canonical_name) = v_normalized_name
  LIMIT 1;
  
  IF v_skill_id IS NOT NULL THEN
    RETURN v_skill_id;
  END IF;
  
  -- Try alias match
  SELECT id INTO v_skill_id FROM skills 
  WHERE v_normalized_name = ANY(SELECT LOWER(unnest(aliases)))
  LIMIT 1;
  
  IF v_skill_id IS NOT NULL THEN
    RETURN v_skill_id;
  END IF;
  
  -- Try fuzzy match using trigram similarity
  SELECT id INTO v_skill_id FROM skills 
  WHERE similarity(LOWER(canonical_name), v_normalized_name) > 0.4
  ORDER BY similarity(LOWER(canonical_name), v_normalized_name) DESC
  LIMIT 1;
  
  RETURN v_skill_id; -- May return NULL if no match
END;
$$;

-- ============================================
-- LOG ACTIVITY FUNCTION
-- For tracking user behavior
-- ============================================

CREATE OR REPLACE FUNCTION log_activity(
  p_user_id TEXT,
  p_event_type TEXT,
  p_target_id TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO activity_log (user_id, event_type, target_id, metadata)
  VALUES (p_user_id, p_event_type, p_target_id, p_metadata)
  RETURNING id INTO v_id;
  
  -- Update last_active_at
  UPDATE user_profiles SET last_active_at = NOW() WHERE user_id = p_user_id;
  
  RETURN v_id;
END;
$$;

-- ============================================
-- UPDATE RESPONSE RATE FUNCTION
-- Called when messages are sent/received
-- ============================================

CREATE OR REPLACE FUNCTION update_response_rate(p_user_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_received INT;
  v_responded INT;
  v_rate NUMERIC;
BEGIN
  -- Count messages received (in matches where user is participant)
  SELECT COUNT(DISTINCT m.id) INTO v_received
  FROM messages msg
  JOIN matches m ON m.id = msg.match_id
  WHERE (m.user_id_1 = p_user_id OR m.user_id_2 = p_user_id)
    AND msg.sender_id != p_user_id
    AND msg.created_at > NOW() - INTERVAL '30 days';
  
  -- Count conversations where user responded
  SELECT COUNT(DISTINCT msg.match_id) INTO v_responded
  FROM messages msg
  JOIN matches m ON m.id = msg.match_id
  WHERE (m.user_id_1 = p_user_id OR m.user_id_2 = p_user_id)
    AND msg.sender_id = p_user_id
    AND msg.created_at > NOW() - INTERVAL '30 days';
  
  -- Calculate rate
  v_rate := CASE 
    WHEN v_received = 0 THEN 50 -- neutral default
    ELSE LEAST(100, (v_responded::FLOAT / v_received) * 100)
  END;
  
  UPDATE user_profiles 
  SET response_rate = v_rate 
  WHERE user_id = p_user_id;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_ranked_candidates TO authenticated;
GRANT EXECUTE ON FUNCTION normalize_skill TO authenticated;
GRANT EXECUTE ON FUNCTION log_activity TO authenticated;

-- Service role only functions
GRANT EXECUTE ON FUNCTION calculate_reputation TO service_role;
GRANT EXECUTE ON FUNCTION batch_update_reputations TO service_role;
GRANT EXECUTE ON FUNCTION update_response_rate TO service_role;
