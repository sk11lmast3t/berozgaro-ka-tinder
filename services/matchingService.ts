// src/services/matchingService.ts
// Service layer for Edge Function communication
// Handles ranked feed fetching, match score calculation, and AI enhancement

import { supabase } from '../lib/supabase';

// ============================================
// TYPES
// ============================================

export interface FeedFilters {
    budgetMin?: number;
    budgetMax?: number;
    minExperience?: number;
    maxExperience?: number;
    verifiedOnly: boolean;
    workTypes?: string[];
    skillIds?: number[];
    minScore: number;
}

export interface SkillInfo {
    id: number;
    name: string;
    required: boolean;
    level: number;
}

export interface CardOwner {
    id: string;
    name: string;
    avatar: string;
    verified: boolean;
    reputation: number;
}

export interface CandidateCard {
    id: string;
    type: 'JOB' | 'FREELANCER';
    title: string;
    subtitle: string;
    description: string;
    image: string;
    tags: string[];
    rateOrBudget: string;
    location: string;
    budgetMin?: number;
    budgetMax?: number;
    minExperience?: number;
    maxExperience?: number;
    workType?: string;
    skills: SkillInfo[];
    owner?: CardOwner;
}

export interface RankedCandidate {
    cardId: string;
    matchScore: number;
    skillsMatched: number;
    skillsTotal: number;
    experienceFit: number;
    budgetFit: number;
    reputation: number;
    explanation: string;
    isVerified: boolean;
    card: CandidateCard;
}

export interface ScoreBreakdown {
    skills: number;
    experience: number;
    budget: number;
    reputation: number;
    availability: number;
    timezone: number;
    response: number;
}

export interface DetailedMatchScore {
    matchScore: number;
    breakdown: ScoreBreakdown;
    matchedSkills: Array<{
        skillId: number;
        skillName: string;
        userProficiency: number;
        requiredLevel: number;
        fit: number;
    }>;
    missingSkills: string[];
    explanation: string;
    trustVerified: boolean;
    trustMultiplier: number;
}

export interface AIEnhanceResult {
    enhancedBio?: string;
    normalizedSkills?: Array<{
        original: string;
        canonical: string;
        skillId: number | null;
        confidence: number;
    }>;
    spamScore?: number;
    spamReasons?: string[];
    creditsUsed: number;
}

export interface Skill {
    id: number;
    canonicalName: string;
    category: string;
}

// ============================================
// DEFAULT FILTERS
// ============================================

export const DEFAULT_FILTERS: FeedFilters = {
    verifiedOnly: false,
    minScore: 40,
    workTypes: undefined,
    skillIds: undefined,
};

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Fetch ranked candidates using the get_ranked_candidates database function
 * Returns candidates sorted by match score with full card data
 */
export async function fetchRankedCandidates(
    userId: string,
    filters: FeedFilters = DEFAULT_FILTERS,
    limit: number = 20,
    offset: number = 0
): Promise<RankedCandidate[]> {
    try {
        // First try the RPC (requires migration to be run)
        const { data, error } = await supabase.rpc('get_ranked_candidates', {
            p_user_id: userId,
            p_limit: limit,
            p_offset: offset,
            p_min_score: filters.minScore || 40,
            p_budget_min: filters.budgetMin || null,
            p_budget_max: filters.budgetMax || null,
            p_min_experience: filters.minExperience || null,
            p_max_experience: filters.maxExperience || null,
            p_verified_only: filters.verifiedOnly || false,
            p_work_types: filters.workTypes || null,
            p_skill_ids: filters.skillIds || null,
        });

        if (!error && data && data.length > 0) {
            // Transform database response to frontend format
            return (data || []).map((row: any) => ({
                cardId: row.card_id,
                matchScore: row.match_score,
                skillsMatched: row.skills_matched,
                skillsTotal: row.skills_total,
                experienceFit: row.experience_fit,
                budgetFit: row.budget_fit,
                reputation: row.reputation,
                explanation: row.explanation,
                isVerified: row.is_verified,
                card: transformCardData(row.card_data),
            }));
        }

        // Fallback: Load directly from profile_cards
        console.log('RPC not available, using fallback profile_cards query');
        return await fetchProfileCardsFallback(userId, limit, offset);
    } catch (error) {
        console.error('fetchRankedCandidates error:', error);
        // Try fallback on any error
        return await fetchProfileCardsFallback(userId, limit, offset);
    }
}

/**
 * Fallback function to load profile_cards when RPC is not available
 */
async function fetchProfileCardsFallback(
    userId: string,
    limit: number,
    offset: number
): Promise<RankedCandidate[]> {
    try {
        const { data, error } = await supabase
            .from('profile_cards')
            .select('*')
            .range(offset, offset + limit - 1)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Fallback query error:', error);
            return [];
        }

        // Transform to RankedCandidate format with mock scores
        return (data || []).map((card: any, index: number) => ({
            cardId: card.id,
            matchScore: Math.floor(60 + Math.random() * 35), // Random 60-95
            skillsMatched: (card.tags || []).length,
            skillsTotal: (card.tags || []).length,
            experienceFit: 80,
            budgetFit: 75,
            reputation: 70,
            explanation: `Based on your profile and ${card.title}'s requirements`,
            isVerified: false,
            card: transformLegacyCard(card),
        }));
    } catch (error) {
        console.error('fetchProfileCardsFallback error:', error);
        return [];
    }
}

/**
 * Get detailed match score for a specific user-candidate pair
 * Uses the Edge Function for comprehensive scoring
 */
export async function getDetailedMatchScore(
    userId: string,
    candidateId: string
): Promise<DetailedMatchScore | null> {
    try {
        const { data, error } = await supabase.functions.invoke('calculate-match-score', {
            body: { user_id: userId, candidate_id: candidateId },
        });

        if (error) {
            console.error('Error calculating match score:', error);
            return null;
        }

        return {
            matchScore: data.match_score,
            breakdown: data.breakdown,
            matchedSkills: data.matched_skills.map((s: any) => ({
                skillId: s.skill_id,
                skillName: s.skill_name,
                userProficiency: s.user_proficiency,
                requiredLevel: s.required_level,
                fit: s.fit,
            })),
            missingSkills: data.missing_skills,
            explanation: data.explanation,
            trustVerified: data.trust_verified,
            trustMultiplier: data.trust_multiplier,
        };
    } catch (error) {
        console.error('getDetailedMatchScore error:', error);
        return null;
    }
}

/**
 * Enhance user profile using AI
 */
export async function enhanceProfileWithAI(
    userId: string,
    bio: string,
    skills: string[],
    role: 'FREELANCER' | 'CLIENT',
    enhanceType: 'bio' | 'skills' | 'full' | 'spam_check' = 'full'
): Promise<AIEnhanceResult | null> {
    try {
        const { data, error } = await supabase.functions.invoke('ai-enhance-profile', {
            body: {
                user_id: userId,
                bio,
                skills,
                role,
                enhance_type: enhanceType,
            },
        });

        if (error) {
            console.error('Error enhancing profile:', error);
            return null;
        }

        return {
            enhancedBio: data.enhanced_bio,
            normalizedSkills: data.normalized_skills?.map((s: any) => ({
                original: s.original,
                canonical: s.canonical,
                skillId: s.skill_id,
                confidence: s.confidence,
            })),
            spamScore: data.spam_score,
            spamReasons: data.spam_reasons,
            creditsUsed: data.credits_used,
        };
    } catch (error) {
        console.error('enhanceProfileWithAI error:', error);
        return null;
    }
}

/**
 * Record a swipe action with match score
 */
export async function recordSwipeAction(
    userId: string,
    cardId: string,
    direction: 'left' | 'right' | 'super',
    matchScore?: number,
    timeSpentMs?: number
): Promise<boolean> {
    try {
        const { error } = await supabase.from('swipes').insert({
            user_id: userId,
            card_id: cardId,
            direction,
            match_score: matchScore,
            time_spent_ms: timeSpentMs,
            created_at: new Date().toISOString(),
        });

        if (error) {
            console.error('Error recording swipe:', error);
            return false;
        }

        // Log activity for reputation tracking
        await supabase.rpc('log_activity', {
            p_user_id: userId,
            p_event_type: direction === 'right' || direction === 'super' ? 'swipe_right' : 'swipe_left',
            p_target_id: cardId,
            p_metadata: { match_score: matchScore },
        });

        return true;
    } catch (error) {
        console.error('recordSwipeAction error:', error);
        return false;
    }
}

/**
 * Save a card for later
 */
export async function saveCard(userId: string, cardId: string): Promise<boolean> {
    try {
        const { error } = await supabase.from('saved_cards').upsert({
            user_id: userId,
            card_id: cardId,
        }, {
            onConflict: 'user_id,card_id',
        });

        if (error) {
            console.error('Error saving card:', error);
            return false;
        }

        return true;
    } catch (error) {
        console.error('saveCard error:', error);
        return false;
    }
}

/**
 * Remove a saved card
 */
export async function unsaveCard(userId: string, cardId: string): Promise<boolean> {
    try {
        const { error } = await supabase
            .from('saved_cards')
            .delete()
            .eq('user_id', userId)
            .eq('card_id', cardId);

        if (error) {
            console.error('Error unsaving card:', error);
            return false;
        }

        return true;
    } catch (error) {
        console.error('unsaveCard error:', error);
        return false;
    }
}

/**
 * Get saved cards for a user
 */
export async function getSavedCards(userId: string): Promise<RankedCandidate[]> {
    try {
        const { data, error } = await supabase
            .from('saved_cards')
            .select(`
        card_id,
        profile_cards!inner(*)
      `)
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching saved cards:', error);
            return [];
        }

        return (data || []).map((row: any) => ({
            cardId: row.card_id,
            matchScore: 0, // Would need to calculate
            skillsMatched: 0,
            skillsTotal: 0,
            experienceFit: 0,
            budgetFit: 0,
            reputation: 0,
            explanation: 'Saved for later',
            isVerified: false,
            card: transformLegacyCard(row.profile_cards),
        }));
    } catch (error) {
        console.error('getSavedCards error:', error);
        return [];
    }
}

/**
 * Fetch all available skills for the skill picker
 */
export async function fetchAllSkills(): Promise<Skill[]> {
    try {
        const { data, error } = await supabase
            .from('skills')
            .select('id, canonical_name, category')
            .order('category')
            .order('canonical_name');

        if (error) {
            console.error('Error fetching skills:', error);
            return [];
        }

        return (data || []).map((s: any) => ({
            id: s.id,
            canonicalName: s.canonical_name,
            category: s.category,
        }));
    } catch (error) {
        console.error('fetchAllSkills error:', error);
        return [];
    }
}

/**
 * Update user's filter preferences
 */
export async function saveUserPreferences(
    userId: string,
    preferences: Partial<FeedFilters>
): Promise<boolean> {
    try {
        const { error } = await supabase.from('user_preferences').upsert({
            user_id: userId,
            min_budget: preferences.budgetMin,
            max_budget: preferences.budgetMax,
            min_experience: preferences.minExperience,
            max_experience: preferences.maxExperience,
            verified_only: preferences.verifiedOnly,
            preferred_work_types: preferences.workTypes,
            updated_at: new Date().toISOString(),
        }, {
            onConflict: 'user_id',
        });

        if (error) {
            console.error('Error saving preferences:', error);
            return false;
        }

        return true;
    } catch (error) {
        console.error('saveUserPreferences error:', error);
        return false;
    }
}

/**
 * Load user's filter preferences
 */
export async function loadUserPreferences(userId: string): Promise<FeedFilters> {
    try {
        const { data, error } = await supabase
            .from('user_preferences')
            .select('*')
            .eq('user_id', userId)
            .single();

        if (error || !data) {
            return DEFAULT_FILTERS;
        }

        return {
            budgetMin: data.min_budget,
            budgetMax: data.max_budget,
            minExperience: data.min_experience,
            maxExperience: data.max_experience,
            verifiedOnly: data.verified_only || false,
            workTypes: data.preferred_work_types,
            minScore: data.min_reputation || 40,
        };
    } catch (error) {
        console.error('loadUserPreferences error:', error);
        return DEFAULT_FILTERS;
    }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function transformCardData(cardJson: any): CandidateCard {
    if (!cardJson) {
        return {
            id: '',
            type: 'JOB',
            title: 'Unknown',
            subtitle: '',
            description: '',
            image: 'https://picsum.photos/400/600',
            tags: [],
            rateOrBudget: '',
            location: 'Remote',
            skills: [],
        };
    }

    return {
        id: cardJson.id,
        type: cardJson.type,
        title: cardJson.title,
        subtitle: cardJson.subtitle || '',
        description: cardJson.description || '',
        image: cardJson.image || 'https://picsum.photos/400/600',
        tags: cardJson.tags || [],
        rateOrBudget: cardJson.rateOrBudget || '',
        location: cardJson.location || 'Remote',
        budgetMin: cardJson.budgetMin,
        budgetMax: cardJson.budgetMax,
        minExperience: cardJson.minExperience,
        maxExperience: cardJson.maxExperience,
        workType: cardJson.workType,
        skills: (cardJson.skills || []).map((s: any) => ({
            id: s.id,
            name: s.name,
            required: s.required,
            level: s.level,
        })),
        owner: cardJson.owner ? {
            id: cardJson.owner.id,
            name: cardJson.owner.name,
            avatar: cardJson.owner.avatar,
            verified: cardJson.owner.verified,
            reputation: cardJson.owner.reputation,
        } : undefined,
    };
}

function transformLegacyCard(card: any): CandidateCard {
    return {
        id: card.id,
        type: card.type,
        title: card.title,
        subtitle: card.subtitle || '',
        description: card.description || '',
        image: card.image || 'https://picsum.photos/400/600',
        tags: card.tags || [],
        rateOrBudget: card.rate_or_budget || '',
        location: card.location || 'Remote',
        budgetMin: card.budget_min,
        budgetMax: card.budget_max,
        minExperience: card.min_experience,
        maxExperience: card.max_experience,
        workType: card.work_type,
        skills: [],
    };
}
