// components/CandidateCard.tsx
// Enhanced card component with match score, verification badge, and skill display
// Replaces the basic SwipeCard with informed decision UI

import React, { useState, useEffect } from 'react';
import { motion, useMotionValue, useTransform, useAnimation, PanInfo } from 'framer-motion';
import {
    DollarSign, MapPin, BadgeCheck, Star, ChevronDown, ChevronUp,
    Briefcase, Clock, Award
} from 'lucide-react';
import { RankedCandidate, SkillInfo } from '../services/matchingService';
import MatchExplanation from './MatchExplanation';

interface CandidateCardProps {
    candidate: RankedCandidate;
    onAction: (action: 'skip' | 'save' | 'interest' | 'invite') => void;
    isFront: boolean;
    isSaved?: boolean;
    onStartViewing?: () => void;
}

// Match score color based on value
function getScoreColor(score: number): string {
    if (score >= 80) return 'text-emerald-500';
    if (score >= 60) return 'text-blue-500';
    if (score >= 40) return 'text-amber-500';
    return 'text-slate-400';
}

function getScoreBgColor(score: number): string {
    if (score >= 80) return 'bg-emerald-500/10 border-emerald-500/30';
    if (score >= 60) return 'bg-blue-500/10 border-blue-500/30';
    if (score >= 40) return 'bg-amber-500/10 border-amber-500/30';
    return 'bg-slate-500/10 border-slate-500/30';
}

// Skill badge component
const SkillBadge: React.FC<{ skill: SkillInfo; isMatched?: boolean }> = ({ skill, isMatched }) => (
    <span
        className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${isMatched
                ? 'bg-emerald-500/20 text-emerald-700 border-emerald-500/40'
                : skill.required
                    ? 'bg-slate-100 text-slate-600 border-slate-200'
                    : 'bg-slate-50 text-slate-500 border-slate-100'
            }`}
    >
        {skill.name}
        {isMatched && <span className="ml-1 text-emerald-500">✓</span>}
    </span>
);

const CandidateCard: React.FC<CandidateCardProps> = ({
    candidate,
    onAction,
    isFront,
    isSaved = false,
    onStartViewing,
}) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [showExplanation, setShowExplanation] = useState(false);

    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const rotate = useTransform(x, [-200, 200], [-12, 12]);
    const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0.5, 1, 1, 1, 0.5]);

    // Swipe overlays
    const likeOpacity = useTransform(x, [50, 120], [0, 1]);
    const nopeOpacity = useTransform(x, [-50, -120], [0, 1]);

    const controls = useAnimation();

    // Track viewing time
    useEffect(() => {
        if (isFront && onStartViewing) {
            onStartViewing();
        }
    }, [isFront, onStartViewing]);

    const handleDragEnd = async (_: any, info: PanInfo) => {
        const threshold = 100;
        const velocity = info.velocity.x;

        if (info.offset.x > threshold || velocity > 500) {
            await controls.start({ x: 500, opacity: 0 });
            onAction('interest');
        } else if (info.offset.x < -threshold || velocity < -500) {
            await controls.start({ x: -500, opacity: 0 });
            onAction('skip');
        } else {
            controls.start({ x: 0, y: 0 });
        }
    };

    const { card, matchScore, explanation, isVerified, skillsMatched, skillsTotal } = candidate;

    // Non-front cards (stack behind)
    if (!isFront) {
        return (
            <div className="absolute inset-0 flex items-center justify-center select-none scale-[0.96] -z-10 translate-y-3 opacity-60">
                <div className="w-full h-full max-w-md max-h-[75vh] rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-lg">
                    <CardContent
                        candidate={candidate}
                        isExpanded={false}
                        onToggleExpand={() => { }}
                        showExplanation={false}
                        onToggleExplanation={() => { }}
                    />
                </div>
            </div>
        );
    }

    return (
        <>
            <motion.div
                drag="x"
                dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
                x={x}
                y={y}
                rotate={rotate}
                opacity={opacity}
                animate={controls}
                onDragEnd={handleDragEnd}
                className="absolute inset-0 flex items-center justify-center cursor-grab active:cursor-grabbing z-10 touch-none select-none p-4"
                style={{ touchAction: 'none' }}
            >
                <div className="relative w-full h-full max-w-md max-h-[75vh] rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-2xl">
                    {/* Swipe Overlays */}
                    <motion.div
                        style={{ opacity: likeOpacity }}
                        className="absolute top-8 left-8 z-30 transform -rotate-12 border-4 border-emerald-500 rounded-xl px-4 py-2 bg-white/90 backdrop-blur-sm shadow-lg"
                    >
                        <span className="text-emerald-500 font-black text-3xl uppercase tracking-widest">
                            INTERESTED
                        </span>
                    </motion.div>

                    <motion.div
                        style={{ opacity: nopeOpacity }}
                        className="absolute top-8 right-8 z-30 transform rotate-12 border-4 border-rose-500 rounded-xl px-4 py-2 bg-white/90 backdrop-blur-sm shadow-lg"
                    >
                        <span className="text-rose-500 font-black text-3xl uppercase tracking-widest">
                            SKIP
                        </span>
                    </motion.div>

                    {/* Match Score Badge - Top Right */}
                    <div className="absolute top-4 right-4 z-20">
                        <button
                            onClick={() => setShowExplanation(true)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${getScoreBgColor(matchScore)} backdrop-blur-sm transition-transform hover:scale-105`}
                        >
                            <span className={`text-lg font-bold ${getScoreColor(matchScore)}`}>
                                {matchScore}%
                            </span>
                            <span className="text-xs text-slate-500">match</span>
                        </button>
                    </div>

                    {/* Verified Badge - Top Left */}
                    {isVerified && (
                        <div className="absolute top-4 left-4 z-20">
                            <div className="flex items-center gap-1 px-2.5 py-1 bg-blue-500 text-white rounded-full text-xs font-semibold shadow-lg">
                                <BadgeCheck size={14} />
                                Verified
                            </div>
                        </div>
                    )}

                    <CardContent
                        candidate={candidate}
                        isExpanded={isExpanded}
                        onToggleExpand={() => setIsExpanded(!isExpanded)}
                        showExplanation={showExplanation}
                        onToggleExplanation={() => setShowExplanation(!showExplanation)}
                    />
                </div>
            </motion.div>

            {/* Match Explanation Modal */}
            {showExplanation && (
                <MatchExplanation
                    candidate={candidate}
                    onClose={() => setShowExplanation(false)}
                />
            )}
        </>
    );
};

// Card content component
interface CardContentProps {
    candidate: RankedCandidate;
    isExpanded: boolean;
    onToggleExpand: () => void;
    showExplanation: boolean;
    onToggleExplanation: () => void;
}

const CardContent: React.FC<CardContentProps> = ({
    candidate,
    isExpanded,
    onToggleExpand,
}) => {
    const { card, matchScore, skillsMatched, skillsTotal, explanation, isVerified } = candidate;

    // Determine which skills are matched (simplified - in real app, get from match score)
    const matchedSkillNames = new Set(
        card.skills.slice(0, skillsMatched).map((s) => s.name)
    );

    return (
        <div className="h-full flex flex-col">
            {/* Image Section */}
            <div className="relative h-[45%] overflow-hidden">
                <img
                    src={card.image}
                    alt={card.title}
                    className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-white" />
            </div>

            {/* Content Section */}
            <div className="flex-1 p-5 overflow-y-auto">
                {/* Title & Subtitle */}
                <div className="mb-3">
                    <h2 className="text-2xl font-bold text-slate-900 leading-tight">
                        {card.title}
                    </h2>
                    <p className="text-slate-500 font-medium flex items-center gap-1.5">
                        <Briefcase size={14} />
                        {card.subtitle}
                    </p>
                </div>

                {/* Quick Stats Row */}
                <div className="flex flex-wrap gap-2 mb-4">
                    {card.rateOrBudget && (
                        <div className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-medium">
                            <DollarSign size={14} />
                            {card.rateOrBudget}
                        </div>
                    )}
                    {card.location && (
                        <div className="flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium">
                            <MapPin size={14} />
                            {card.location}
                        </div>
                    )}
                    {card.workType && (
                        <div className="flex items-center gap-1 px-2.5 py-1 bg-purple-50 text-purple-700 rounded-lg text-sm font-medium">
                            <Clock size={14} />
                            {card.workType}
                        </div>
                    )}
                </div>

                {/* Skills Match Preview */}
                {card.skills.length > 0 && (
                    <div className="mb-4">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                                Skills ({skillsMatched}/{skillsTotal} match)
                            </span>
                            <button
                                onClick={onToggleExpand}
                                className="text-xs text-blue-500 hover:text-blue-600 font-medium flex items-center gap-0.5"
                            >
                                {isExpanded ? 'Less' : 'More'}
                                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {card.skills.slice(0, isExpanded ? undefined : 5).map((skill) => (
                                <SkillBadge
                                    key={skill.id}
                                    skill={skill}
                                    isMatched={matchedSkillNames.has(skill.name)}
                                />
                            ))}
                            {!isExpanded && card.skills.length > 5 && (
                                <span className="px-2.5 py-1 text-xs text-slate-400">
                                    +{card.skills.length - 5} more
                                </span>
                            )}
                        </div>
                    </div>
                )}

                {/* Why This Match - Brief */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex items-start gap-2">
                        <Award className="text-amber-500 mt-0.5 flex-shrink-0" size={16} />
                        <p className="text-sm text-slate-600 leading-relaxed">
                            {explanation}
                        </p>
                    </div>
                </div>

                {/* Description (expanded only) */}
                {isExpanded && card.description && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
                            Description
                        </h4>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            {card.description}
                        </p>
                    </div>
                )}

                {/* Owner Info (if available) */}
                {card.owner && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                        <div className="flex items-center gap-3">
                            <img
                                src={card.owner.avatar}
                                alt={card.owner.name}
                                className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
                            />
                            <div>
                                <div className="flex items-center gap-1.5">
                                    <span className="font-semibold text-slate-900">
                                        {card.owner.name}
                                    </span>
                                    {card.owner.verified && (
                                        <BadgeCheck size={14} className="text-blue-500" />
                                    )}
                                </div>
                                <div className="flex items-center gap-1 text-xs text-slate-500">
                                    <Star size={12} className="text-amber-400 fill-amber-400" />
                                    <span>{card.owner.reputation}% reputation</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CandidateCard;
