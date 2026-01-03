// supabase/functions/calculate-match-score/index.ts
// Calculates match score between a user and a candidate card
// Uses weighted algorithm: Skills(30%) + Experience(20%) + Budget(15%) + Reputation(15%) + Availability(10%) + Timezone(5%) + Response(5%)

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface MatchScoreRequest {
  user_id: string;
  candidate_id: string;
}

interface SkillMatch {
  skill_id: number;
  skill_name: string;
  user_proficiency: number;
  required_level: number;
  fit: number;
}

interface ScoreBreakdown {
  skills: number;
  experience: number;
  budget: number;
  reputation: number;
  availability: number;
  timezone: number;
  response: number;
}

interface MatchScoreResponse {
  match_score: number;
  breakdown: ScoreBreakdown;
  matched_skills: SkillMatch[];
  missing_skills: string[];
  explanation: string;
  trust_verified: boolean;
  trust_multiplier: number;
}

// Experience fit calculation - no placeholders, actual logic
function calculateExperienceFit(
  userYears: number | null,
  minRequired: number | null,
  maxRequired: number | null
): number {
  // Handle null cases with neutral score
  if (userYears === null || userYears === undefined) return 0.5;
  
  const min = minRequired ?? 0;
  const max = maxRequired ?? 99;
  
  // Perfect fit - within range
  if (userYears >= min && userYears <= max) {
    return 1.0;
  }
  
  // Underqualified - proportional score
  if (userYears < min) {
    // e.g., 2 years when 3 required = 0.67
    return Math.max(0, userYears / min);
  }
  
  // Overqualified - slight penalty (they might leave or cost more)
  // e.g., 10 years when max is 5 = 1 - (5 * 0.05) = 0.75
  const overqualifiedPenalty = (userYears - max) * 0.05;
  return Math.max(0.5, 1 - overqualifiedPenalty);
}

// Budget alignment calculation - no placeholders, actual logic
function calculateBudgetAlignment(
  userRate: number | null,
  budgetMin: number | null,
  budgetMax: number | null
): number {
  // Handle null cases with neutral score
  if (userRate === null || userRate === undefined) return 0.5;
  if (budgetMin === null && budgetMax === null) return 0.5;
  
  const min = budgetMin ?? 0;
  const max = budgetMax ?? 999999;
  
  // Perfect fit - within budget range
  if (userRate >= min && userRate <= max) {
    return 1.0;
  }
  
  // User rate below minimum (they're cheaper - usually fine)
  if (userRate < min) {
    // Slight reduction as very low rates may indicate quality concerns
    // e.g., $30/hr when min is $50 = 0.6
    return Math.max(0.4, userRate / min);
  }
  
  // User rate above maximum (too expensive)
  // e.g., $100/hr when max is $80 = 1 - (20/80) = 0.75
  const overBudgetRatio = (userRate - max) / max;
  return Math.max(0, 1 - overBudgetRatio);
}

// Timezone proximity calculation
function calculateTimezoneProximity(
  userTzOffset: number | null,
  candidateTzRequirement: string | null,
  candidateTzOffset: number | null
): number {
  // No requirement
  if (!candidateTzRequirement || candidateTzRequirement === 'any') {
    return 1.0;
  }
  
  const userOffset = userTzOffset ?? 0;
  const candidateOffset = candidateTzOffset ?? 0;
  const hoursDiff = Math.abs(userOffset - candidateOffset);
  
  if (candidateTzRequirement === 'same') {
    // Must be same timezone (within 1 hour)
    return hoursDiff <= 1 ? 1.0 : Math.max(0, 1 - hoursDiff * 0.15);
  }
  
  if (candidateTzRequirement === 'overlap') {
    // Need reasonable overlap (within 4 hours)
    if (hoursDiff <= 4) return 1.0;
    if (hoursDiff <= 8) return 0.7;
    return 0.3;
  }
  
  // Default: gradual reduction based on distance
  return Math.max(0, 1 - (hoursDiff / 12));
}

// Generate human-readable explanation
function generateMatchExplanation(
  score: number,
  matchedSkills: SkillMatch[],
  missingSkills: string[],
  expFit: number,
  budgetFit: number,
  isVerified: boolean
): string {
  const parts: string[] = [];
  
  // Skills explanation
  if (matchedSkills.length >= 5) {
    parts.push(`Strong skill match (${matchedSkills.length} skills align)`);
  } else if (matchedSkills.length >= 3) {
    parts.push(`Good skill overlap (${matchedSkills.length} matching)`);
  } else if (matchedSkills.length >= 1) {
    const names = matchedSkills.slice(0, 2).map(s => s.skill_name).join(', ');
    parts.push(`Skills include ${names}`);
  }
  
  // Experience explanation
  if (expFit >= 0.9) {
    parts.push('experience level fits perfectly');
  } else if (expFit >= 0.7) {
    parts.push('experience aligns well');
  }
  
  // Budget explanation
  if (budgetFit >= 0.9) {
    parts.push('budget range matches');
  } else if (budgetFit >= 0.7) {
    parts.push('budget is compatible');
  }
  
  // Verification
  if (isVerified) {
    parts.push('verified profile');
  }
  
  // Missing skills note (if significant)
  if (missingSkills.length > 0 && missingSkills.length <= 2) {
    parts.push(`Consider: missing ${missingSkills.join(', ')}`);
  }
  
  if (parts.length === 0) {
    if (score >= 70) return 'Solid match based on overall profile compatibility';
    if (score >= 50) return 'Potential match - review profile for fit';
    return 'Exploratory match - some criteria met';
  }
  
  return parts.join(', ');
}

serve(async (req) => {
  try {
    // CORS headers
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
      });
    }

    const { user_id, candidate_id } = await req.json() as MatchScoreRequest;
    
    if (!user_id || !candidate_id) {
      return new Response(
        JSON.stringify({ error: 'Missing user_id or candidate_id' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch user profile with skills
    const { data: user, error: userError } = await supabase
      .from('user_profiles')
      .select(`
        user_id,
        years_experience,
        hourly_rate,
        timezone_offset,
        available_from,
        verified
      `)
      .eq('user_id', user_id)
      .single();

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'User not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Fetch user skills
    const { data: userSkillsData } = await supabase
      .from('user_skills')
      .select(`
        skill_id,
        proficiency,
        skills!inner(canonical_name)
      `)
      .eq('user_id', user_id);

    const userSkills = new Map<number, { proficiency: number; name: string }>();
    (userSkillsData || []).forEach((s: any) => {
      userSkills.set(s.skill_id, {
        proficiency: s.proficiency,
        name: s.skills?.canonical_name || 'Unknown'
      });
    });

    // Fetch candidate card with owner and skills
    const { data: candidate, error: candidateError } = await supabase
      .from('profile_cards')
      .select(`
        id,
        type,
        title,
        min_experience,
        max_experience,
        budget_min,
        budget_max,
        timezone_requirement,
        start_date
      `)
      .eq('id', candidate_id)
      .single();

    if (candidateError || !candidate) {
      return new Response(
        JSON.stringify({ error: 'Candidate not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Fetch candidate required skills
    const { data: cardSkillsData } = await supabase
      .from('card_skills')
      .select(`
        skill_id,
        required_level,
        is_required,
        skills!inner(canonical_name)
      `)
      .eq('card_id', candidate_id);

    const requiredSkills = cardSkillsData || [];

    // Fetch card owner for reputation/verification
    const { data: ownerData } = await supabase
      .from('profile_cards')
      .select('owner_id')
      .eq('id', candidate_id)
      .single();

    let ownerReputation = 50;
    let ownerResponseRate = 50;
    let ownerVerified = false;

    if (ownerData?.owner_id) {
      const { data: owner } = await supabase
        .from('user_profiles')
        .select('reputation_score, response_rate, verified')
        .eq('user_id', ownerData.owner_id)
        .single();

      if (owner) {
        ownerReputation = owner.reputation_score ?? 50;
        ownerResponseRate = owner.response_rate ?? 50;
        ownerVerified = owner.verified ?? false;
      }
    }

    // ============================================
    // SKILL MATCHING (30% weight)
    // ============================================
    const matchedSkills: SkillMatch[] = [];
    const missingSkills: string[] = [];
    let totalSkillScore = 0;
    let totalSkillWeight = 0;

    for (const skill of requiredSkills) {
      const skillId = skill.skill_id;
      const requiredLevel = skill.required_level;
      const skillName = (skill as any).skills?.canonical_name || 'Unknown';
      const isRequired = skill.is_required;
      
      // Weight required skills more heavily
      const weight = isRequired ? 1.0 : 0.5;
      totalSkillWeight += weight;

      if (userSkills.has(skillId)) {
        const userSkill = userSkills.get(skillId)!;
        // Proficiency fit: user proficiency vs required level
        const proficiencyFit = Math.min(userSkill.proficiency / requiredLevel, 1.0);
        
        matchedSkills.push({
          skill_id: skillId,
          skill_name: skillName,
          user_proficiency: userSkill.proficiency,
          required_level: requiredLevel,
          fit: proficiencyFit
        });
        
        totalSkillScore += proficiencyFit * weight;
      } else {
        if (isRequired) {
          missingSkills.push(skillName);
        }
      }
    }

    // Skill score as percentage (0-1)
    const skillScoreRaw = totalSkillWeight > 0 ? totalSkillScore / totalSkillWeight : 0.5;

    // ============================================
    // EXPERIENCE FIT (20% weight)
    // ============================================
    const experienceFit = calculateExperienceFit(
      user.years_experience,
      candidate.min_experience,
      candidate.max_experience
    );

    // ============================================
    // BUDGET ALIGNMENT (15% weight)
    // ============================================
    const budgetFit = calculateBudgetAlignment(
      user.hourly_rate,
      candidate.budget_min,
      candidate.budget_max
    );

    // ============================================
    // AVAILABILITY MATCH (10% weight)
    // ============================================
    let availabilityFit = 0.7; // Neutral default
    if (candidate.start_date) {
      const startDate = new Date(candidate.start_date);
      const userAvailable = user.available_from ? new Date(user.available_from) : new Date();
      
      if (userAvailable <= startDate) {
        availabilityFit = 1.0; // Available in time
      } else {
        // How many days late?
        const daysLate = Math.ceil((userAvailable.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        availabilityFit = Math.max(0.3, 1 - daysLate * 0.05);
      }
    }

    // ============================================
    // TIMEZONE PROXIMITY (5% weight)
    // ============================================
    const timezoneFit = calculateTimezoneProximity(
      user.timezone_offset,
      candidate.timezone_requirement,
      null // Candidate timezone - could be extracted from location
    );

    // ============================================
    // REPUTATION SCORE (15% weight)
    // ============================================
    const reputationFit = ownerReputation / 100; // Normalize to 0-1

    // ============================================
    // RESPONSE RATE (5% weight)
    // ============================================
    const responseFit = ownerResponseRate / 100; // Normalize to 0-1

    // ============================================
    // TRUST MULTIPLIER
    // Verified accounts get a 15% boost (max score ~115)
    // ============================================
    const trustMultiplier = ownerVerified ? 1.15 : 1.0;

    // ============================================
    // FINAL WEIGHTED SCORE
    // ============================================
    const rawScore = (
      skillScoreRaw * 30 +     // 30% max
      experienceFit * 20 +     // 20% max
      budgetFit * 15 +         // 15% max
      reputationFit * 15 +     // 15% max
      availabilityFit * 10 +   // 10% max
      timezoneFit * 5 +        // 5% max
      responseFit * 5          // 5% max
    );

    const finalScore = Math.round(rawScore * trustMultiplier);

    // Generate breakdown (as percentages)
    const breakdown: ScoreBreakdown = {
      skills: Math.round(skillScoreRaw * 100),
      experience: Math.round(experienceFit * 100),
      budget: Math.round(budgetFit * 100),
      reputation: Math.round(reputationFit * 100),
      availability: Math.round(availabilityFit * 100),
      timezone: Math.round(timezoneFit * 100),
      response: Math.round(responseFit * 100)
    };

    // Generate explanation
    const explanation = generateMatchExplanation(
      finalScore,
      matchedSkills,
      missingSkills,
      experienceFit,
      budgetFit,
      ownerVerified
    );

    // Store score in audit table
    await supabase.from('match_scores').insert({
      user_id,
      card_id: candidate_id,
      total_score: finalScore,
      skills_score: breakdown.skills,
      experience_score: breakdown.experience,
      budget_score: breakdown.budget,
      reputation_score: breakdown.reputation,
      availability_score: breakdown.availability,
      timezone_score: breakdown.timezone,
      response_rate_score: breakdown.response,
      breakdown: {
        raw: rawScore,
        trustMultiplier,
        matchedSkillCount: matchedSkills.length,
        missingSkillCount: missingSkills.length
      },
      explanation
    });

    const response: MatchScoreResponse = {
      match_score: finalScore,
      breakdown,
      matched_skills: matchedSkills,
      missing_skills: missingSkills,
      explanation,
      trust_verified: ownerVerified,
      trust_multiplier: trustMultiplier
    };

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
    console.error('Match score calculation error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
