// components/MatchExplanation.tsx
// "Why this match" modal with detailed score breakdown
// Shows skills analysis, compatibility factors, and trust indicators

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X, BadgeCheck, TrendingUp, DollarSign, Clock, Globe,
    MessageSquare, Award, Zap, AlertCircle
} from 'lucide-react';
import { RankedCandidate } from '../services/matchingService';

interface MatchExplanationProps {
    candidate: RankedCandidate;
    onClose: () => void;
}

// Score breakdown item
interface ScoreItemProps {
    label: string;
    value: number;
    maxValue: number;
    icon: React.ReactNode;
    description: string;
}

const ScoreItem: React.FC<ScoreItemProps> = ({ label, value, maxValue, icon, description }) => {
    const percentage = Math.round((value / maxValue) * 100);

    const getBarColor = (pct: number) => {
        if (pct >= 80) return 'bg-emerald-500';
        if (pct >= 60) return 'bg-blue-500';
        if (pct >= 40) return 'bg-amber-500';
        return 'bg-slate-300';
    };

    return (
        <div className="py-3">
            <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                    <span className="text-slate-400">{icon}</span>
                    <span className="font-medium text-slate-700">{label}</span>
                </div>
                <span className="font-bold text-slate-900">{percentage}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className={`h-full rounded-full ${getBarColor(percentage)}`}
                />
            </div>
            <p className="text-xs text-slate-500 mt-1">{description}</p>
        </div>
    );
};

// Overall score circle
const OverallScore: React.FC<{ score: number; verified: boolean }> = ({ score, verified }) => {
    const circumference = 2 * Math.PI * 45;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    const getScoreColor = (s: number) => {
        if (s >= 80) return '#10b981'; // emerald
        if (s >= 60) return '#3b82f6'; // blue
        if (s >= 40) return '#f59e0b'; // amber
        return '#94a3b8'; // slate
    };

    return (
        <div className="relative flex items-center justify-center w-32 h-32 mx-auto">
            <svg className="w-full h-full transform -rotate-90">
                <circle
                    cx="64"
                    cy="64"
                    r="45"
                    stroke="#e2e8f0"
                    strokeWidth="8"
                    fill="none"
                />
                <motion.circle
                    cx="64"
                    cy="64"
                    r="45"
                    stroke={getScoreColor(score)}
                    strokeWidth="8"
                    fill="none"
                    strokeLinecap="round"
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    style={{ strokeDasharray: circumference }}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-slate-900">{score}%</span>
                <span className="text-xs text-slate-500">match</span>
                {verified && (
                    <div className="absolute -bottom-1 flex items-center gap-0.5 text-blue-500">
                        <BadgeCheck size={12} />
                        <span className="text-[10px] font-medium">Verified</span>
                    </div>
                )}
            </div>
        </div>
    );
};

const MatchExplanation: React.FC<MatchExplanationProps> = ({ candidate, onClose }) => {
    const { matchScore, skillsMatched, skillsTotal, experienceFit, budgetFit, reputation, explanation, isVerified, card } = candidate;

    // Simulated breakdown (in real app, would come from detailed score API)
    const breakdown = {
        skills: skillsTotal > 0 ? Math.round((skillsMatched / skillsTotal) * 100) : 50,
        experience: experienceFit || 70,
        budget: budgetFit || 75,
        reputation: reputation || 60,
        availability: 85, // Would come from actual data
        timezone: 90,
        response: 80,
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
                onClick={onClose}
            >
                <motion.div
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 20 }}
                    className="w-full max-w-md max-h-[85vh] bg-white rounded-3xl shadow-2xl overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="relative p-6 pb-4 border-b border-slate-100">
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                        >
                            <X size={20} />
                        </button>

                        <h2 className="text-xl font-bold text-slate-900 mb-1">
                            Why This Match?
                        </h2>
                        <p className="text-sm text-slate-500">
                            Understanding your compatibility with {card.title}
                        </p>
                    </div>

                    {/* Content */}
                    <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(85vh - 180px)' }}>
                        {/* Overall Score */}
                        <div className="mb-6">
                            <OverallScore score={matchScore} verified={isVerified} />
                        </div>

                        {/* Summary Explanation */}
                        <div className="p-4 bg-slate-50 rounded-2xl mb-6">
                            <div className="flex items-start gap-3">
                                <Award className="text-amber-500 mt-0.5 flex-shrink-0" size={20} />
                                <p className="text-sm text-slate-700 leading-relaxed">
                                    {explanation}
                                </p>
                            </div>
                        </div>

                        {/* Algorithm Breakdown */}
                        <div className="mb-6">
                            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-4">
                                Match Factors
                            </h3>

                            <ScoreItem
                                label="Skills Match"
                                value={breakdown.skills}
                                maxValue={100}
                                icon={<Zap size={16} />}
                                description={`${skillsMatched} of ${skillsTotal} required skills align with your profile`}
                            />

                            <ScoreItem
                                label="Experience Fit"
                                value={breakdown.experience}
                                maxValue={100}
                                icon={<TrendingUp size={16} />}
                                description="Your experience level matches their requirements"
                            />

                            <ScoreItem
                                label="Budget Alignment"
                                value={breakdown.budget}
                                maxValue={100}
                                icon={<DollarSign size={16} />}
                                description="Your rate falls within their budget range"
                            />

                            <ScoreItem
                                label="Reputation"
                                value={breakdown.reputation}
                                maxValue={100}
                                icon={<Award size={16} />}
                                description="Based on past hires and response history"
                            />

                            <ScoreItem
                                label="Availability"
                                value={breakdown.availability}
                                maxValue={100}
                                icon={<Clock size={16} />}
                                description="You can start when they need"
                            />

                            <ScoreItem
                                label="Timezone"
                                value={breakdown.timezone}
                                maxValue={100}
                                icon={<Globe size={16} />}
                                description="Working hours overlap for collaboration"
                            />

                            <ScoreItem
                                label="Response Rate"
                                value={breakdown.response}
                                maxValue={100}
                                icon={<MessageSquare size={16} />}
                                description="How reliably they respond to messages"
                            />
                        </div>

                        {/* Skills Detail */}
                        {card.skills.length > 0 && (
                            <div className="mb-6">
                                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">
                                    Skills Analysis
                                </h3>

                                <div className="space-y-2">
                                    {card.skills.slice(0, 6).map((skill, idx) => {
                                        const isMatched = idx < skillsMatched;
                                        return (
                                            <div
                                                key={skill.id}
                                                className={`flex items-center justify-between p-3 rounded-xl border ${isMatched
                                                        ? 'bg-emerald-50 border-emerald-200'
                                                        : 'bg-slate-50 border-slate-200'
                                                    }`}
                                            >
                                                <div className="flex items-center gap-2">
                                                    {isMatched && (
                                                        <span className="w-5 h-5 bg-emerald-500 text-white rounded-full flex items-center justify-center text-xs">
                                                            ✓
                                                        </span>
                                                    )}
                                                    {!isMatched && (
                                                        <span className="w-5 h-5 bg-slate-300 rounded-full flex items-center justify-center text-xs text-white">
                                                            –
                                                        </span>
                                                    )}
                                                    <span className={`font-medium ${isMatched ? 'text-emerald-700' : 'text-slate-600'}`}>
                                                        {skill.name}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <span className="text-xs text-slate-400">
                                                        {skill.required ? 'Required' : 'Nice to have'}
                                                    </span>
                                                    <span className="text-xs text-slate-300">•</span>
                                                    <span className="text-xs text-slate-400">
                                                        Level {skill.level}/5
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {card.skills.length > 6 && (
                                        <p className="text-xs text-slate-400 text-center pt-2">
                                            +{card.skills.length - 6} more skills
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Trust Indicators */}
                        {isVerified && (
                            <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
                                <div className="flex items-start gap-3">
                                    <BadgeCheck className="text-blue-500 mt-0.5 flex-shrink-0" size={20} />
                                    <div>
                                        <h4 className="font-semibold text-blue-900 mb-1">Verified Profile</h4>
                                        <p className="text-sm text-blue-700">
                                            This profile has been verified through our identity and employment checks.
                                            Verified profiles have a 15% trust bonus applied to their match score.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Low score warning */}
                        {matchScore < 50 && (
                            <div className="mt-4 p-4 bg-amber-50 rounded-2xl border border-amber-100">
                                <div className="flex items-start gap-3">
                                    <AlertCircle className="text-amber-500 mt-0.5 flex-shrink-0" size={20} />
                                    <div>
                                        <h4 className="font-semibold text-amber-900 mb-1">Lower Match Score</h4>
                                        <p className="text-sm text-amber-700">
                                            This profile has fewer matching criteria. Review carefully to see if
                                            there's potential not captured by our algorithm.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="p-4 border-t border-slate-100 bg-slate-50">
                        <p className="text-xs text-center text-slate-400">
                            Match scores are calculated using skills, experience, budget, and trust factors.
                            <br />
                            Higher scores indicate better compatibility, not guaranteed fit.
                        </p>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};

export default MatchExplanation;
