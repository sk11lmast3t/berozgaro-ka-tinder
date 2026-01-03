// supabase/functions/ai-enhance-profile/index.ts
// AI-powered profile enhancement using Gemini 1.5 Flash
// Features: Bio rewriting, skill normalization, spam detection

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface EnhanceRequest {
    user_id: string;
    bio: string;
    skills: string[];
    role: 'FREELANCER' | 'CLIENT';
    enhance_type: 'bio' | 'skills' | 'full' | 'spam_check';
}

interface NormalizedSkill {
    original: string;
    canonical: string;
    skill_id: number | null;
    confidence: number;
}

interface EnhanceResponse {
    enhanced_bio?: string;
    normalized_skills?: NormalizedSkill[];
    spam_score?: number;
    spam_reasons?: string[];
    credits_used: number;
}

// Rate limiting using simple in-memory counter (use Redis in production)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW_MS = 3600000; // 1 hour
const RATE_LIMIT_MAX = 10; // 10 calls per hour per user

function checkRateLimit(userId: string): boolean {
    const now = Date.now();
    const userLimit = rateLimitMap.get(userId);

    if (!userLimit || now > userLimit.resetTime) {
        rateLimitMap.set(userId, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
        return true;
    }

    if (userLimit.count >= RATE_LIMIT_MAX) {
        return false;
    }

    userLimit.count++;
    return true;
}

// Call Gemini API
async function callGemini(prompt: string, apiKey: string): Promise<string> {
    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 500,
                    topP: 0.9,
                },
                safetySettings: [
                    { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_LOW_AND_ABOVE' },
                    { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_LOW_AND_ABOVE' },
                    { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_LOW_AND_ABOVE' },
                    { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_LOW_AND_ABOVE' },
                ]
            })
        }
    );

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Gemini API error: ${error}`);
    }

    const data = await response.json();

    // Extract text from response
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
        throw new Error('No content in Gemini response');
    }

    return text.trim();
}

// Enhance bio to be professional
async function enhanceBio(
    bio: string,
    skills: string[],
    role: string,
    apiKey: string
): Promise<string> {
    const prompt = `You are a professional copywriter for a hiring platform. Rewrite the following ${role.toLowerCase()} bio to be professional, clear, and compelling.

ORIGINAL BIO:
"${bio}"

RELEVANT SKILLS: ${skills.join(', ')}

REQUIREMENTS:
- Maximum 150 words
- Maintain factual accuracy - do NOT invent experience or credentials
- Use active voice and confident tone
- Highlight value proposition clearly
- DO NOT use buzzwords like "passionate", "guru", "ninja", "rockstar", "synergy"
- DO NOT use emojis
- First person is acceptable
- Make it scannable (no walls of text)

OUTPUT: Return only the rewritten bio text, nothing else.`;

    try {
        const enhanced = await callGemini(prompt, apiKey);
        // Basic sanitization
        return enhanced
            .replace(/^["']|["']$/g, '') // Remove surrounding quotes
            .replace(/\n\n+/g, '\n\n') // Normalize line breaks
            .trim();
    } catch (error) {
        console.error('Bio enhancement failed:', error);
        return bio; // Return original on failure
    }
}

// Normalize skills to canonical names
async function normalizeSkills(
    skills: string[],
    supabase: any,
    apiKey: string
): Promise<NormalizedSkill[]> {
    const results: NormalizedSkill[] = [];

    for (const skill of skills) {
        // First try database lookup
        const { data: exactMatch } = await supabase
            .from('skills')
            .select('id, canonical_name')
            .or(`canonical_name.ilike.${skill},aliases.cs.{${skill.toLowerCase()}}`)
            .limit(1)
            .single();

        if (exactMatch) {
            results.push({
                original: skill,
                canonical: exactMatch.canonical_name,
                skill_id: exactMatch.id,
                confidence: 1.0
            });
            continue;
        }

        // Try fuzzy match in database
        const { data: fuzzyMatch } = await supabase
            .rpc('normalize_skill', { p_skill_name: skill });

        if (fuzzyMatch) {
            const { data: skillData } = await supabase
                .from('skills')
                .select('id, canonical_name')
                .eq('id', fuzzyMatch)
                .single();

            if (skillData) {
                results.push({
                    original: skill,
                    canonical: skillData.canonical_name,
                    skill_id: skillData.id,
                    confidence: 0.8
                });
                continue;
            }
        }

        // Use AI as last resort
        const prompt = `Map this skill to a standard technology/skill name:
Input: "${skill}"

Common mappings:
- "ReactJS" or "react.js" → "React.js"
- "nodejs" or "Node" → "Node.js"  
- "postgres" or "psql" → "PostgreSQL"
- "k8s" → "Kubernetes"
- "ML" → "Machine Learning"

Return ONLY the canonical skill name, nothing else. If it's already standard, return it as-is.`;

        try {
            const canonical = await callGemini(prompt, apiKey);

            // Try to find the AI-suggested name in our database
            const { data: aiMatch } = await supabase
                .from('skills')
                .select('id, canonical_name')
                .ilike('canonical_name', canonical.trim())
                .limit(1)
                .single();

            results.push({
                original: skill,
                canonical: aiMatch?.canonical_name || canonical.trim(),
                skill_id: aiMatch?.id || null,
                confidence: aiMatch ? 0.9 : 0.5
            });
        } catch (error) {
            // Fallback: return original
            results.push({
                original: skill,
                canonical: skill,
                skill_id: null,
                confidence: 0.3
            });
        }
    }

    return results;
}

// Check for spam/fake profile indicators
async function checkSpam(
    bio: string,
    skills: string[],
    apiKey: string
): Promise<{ score: number; reasons: string[] }> {
    const reasons: string[] = [];
    let score = 0;

    // Rule-based checks first (fast, no API call needed)
    const bioLower = bio.toLowerCase();

    // External contact info (spam indicator)
    if (/\b(whatsapp|telegram|signal|wechat)\b/i.test(bio)) {
        score += 25;
        reasons.push('Contains external messaging platform references');
    }

    // Crypto/forex/investment spam
    if (/\b(crypto|forex|investment|trading|bitcoin|nft)\b/i.test(bio)) {
        score += 20;
        reasons.push('Contains financial/crypto references');
    }

    // Too many links
    const linkCount = (bio.match(/https?:\/\//g) || []).length;
    if (linkCount > 2) {
        score += 15;
        reasons.push('Excessive external links');
    }

    // Very short bio
    if (bio.length < 20) {
        score += 10;
        reasons.push('Bio is suspiciously short');
    }

    // No skills
    if (skills.length === 0) {
        score += 10;
        reasons.push('No skills provided');
    }

    // All caps
    const capsRatio = (bio.match(/[A-Z]/g) || []).length / bio.length;
    if (capsRatio > 0.5 && bio.length > 20) {
        score += 10;
        reasons.push('Excessive capitalization');
    }

    // Email in bio (should use platform messaging)
    if (/\b[\w.-]+@[\w.-]+\.\w{2,}\b/.test(bio)) {
        score += 15;
        reasons.push('Contains email address');
    }

    // Phone number in bio
    if (/\+?\d{10,}/.test(bio.replace(/\s/g, ''))) {
        score += 15;
        reasons.push('Contains phone number');
    }

    // Use AI for more nuanced detection if score is borderline
    if (score >= 20 && score < 60) {
        const prompt = `Analyze this profile for spam/fake indicators:

BIO: "${bio}"
SKILLS: ${skills.join(', ')}

Rate spam likelihood 0-100 and explain briefly. Format:
SCORE: [number]
REASONS: [comma-separated reasons or "none"]`;

        try {
            const response = await callGemini(prompt, apiKey);
            const scoreMatch = response.match(/SCORE:\s*(\d+)/i);
            const reasonMatch = response.match(/REASONS:\s*(.+)/i);

            if (scoreMatch) {
                const aiScore = parseInt(scoreMatch[1]);
                // Blend AI score with rule-based score
                score = Math.round((score + aiScore) / 2);
            }

            if (reasonMatch && reasonMatch[1].toLowerCase() !== 'none') {
                const aiReasons = reasonMatch[1].split(',').map(r => r.trim());
                reasons.push(...aiReasons);
            }
        } catch (error) {
            console.error('AI spam check failed:', error);
            // Continue with rule-based score only
        }
    }

    return {
        score: Math.min(100, score),
        reasons: [...new Set(reasons)] // Deduplicate
    };
}

serve(async (req) => {
    try {
        // CORS
        if (req.method === 'OPTIONS') {
            return new Response(null, {
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Methods': 'POST, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
                },
            });
        }

        const body = await req.json() as EnhanceRequest;
        const { user_id, bio, skills, role, enhance_type } = body;

        if (!user_id) {
            return new Response(
                JSON.stringify({ error: 'Missing user_id' }),
                { status: 400, headers: { 'Content-Type': 'application/json' } }
            );
        }

        // Rate limiting
        if (!checkRateLimit(user_id)) {
            return new Response(
                JSON.stringify({ error: 'Rate limit exceeded. Max 10 AI calls per hour.' }),
                { status: 429, headers: { 'Content-Type': 'application/json' } }
            );
        }

        const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
        const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

        if (!geminiApiKey) {
            return new Response(
                JSON.stringify({ error: 'AI service not configured' }),
                { status: 503, headers: { 'Content-Type': 'application/json' } }
            );
        }

        const supabase = createClient(supabaseUrl, supabaseKey);

        const response: EnhanceResponse = { credits_used: 0 };

        // Bio enhancement
        if (enhance_type === 'bio' || enhance_type === 'full') {
            if (bio && bio.length >= 10) {
                const enhanced = await enhanceBio(bio, skills || [], role || 'FREELANCER', geminiApiKey);
                response.enhanced_bio = enhanced;
                response.credits_used += 1;

                // Update in database
                await supabase
                    .from('user_profiles')
                    .update({
                        ai_bio: enhanced,
                        ai_bio_updated_at: new Date().toISOString()
                    })
                    .eq('user_id', user_id);
            }
        }

        // Skill normalization
        if (enhance_type === 'skills' || enhance_type === 'full') {
            if (skills && skills.length > 0) {
                const normalized = await normalizeSkills(skills, supabase, geminiApiKey);
                response.normalized_skills = normalized;
                response.credits_used += 1;

                // Update user_skills with normalized IDs
                for (const skill of normalized) {
                    if (skill.skill_id) {
                        await supabase
                            .from('user_skills')
                            .upsert({
                                user_id,
                                skill_id: skill.skill_id,
                                proficiency: 3, // Default to mid-level
                            }, {
                                onConflict: 'user_id,skill_id',
                                ignoreDuplicates: true
                            });
                    }
                }
            }
        }

        // Spam check
        if (enhance_type === 'spam_check' || enhance_type === 'full') {
            const spamResult = await checkSpam(bio || '', skills || [], geminiApiKey);
            response.spam_score = spamResult.score;
            response.spam_reasons = spamResult.reasons;

            // Update spam score in database
            await supabase
                .from('user_profiles')
                .update({ spam_score: spamResult.score })
                .eq('user_id', user_id);
        }

        // Log activity
        await supabase.rpc('log_activity', {
            p_user_id: user_id,
            p_event_type: 'ai_enhance',
            p_metadata: { enhance_type, credits_used: response.credits_used }
        });

        return new Response(
            JSON.stringify(response),
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                }
            }
        );

    } catch (error) {
        console.error('AI enhance error:', error);
        return new Response(
            JSON.stringify({ error: 'Internal server error', details: error.message }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }
});
