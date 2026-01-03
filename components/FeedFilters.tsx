// components/FeedFilters.tsx
// Pre-swipe filter controls for setting matching criteria
// Allows users to filter by budget, experience, skills, work type, and verification

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X, Filter, DollarSign, Briefcase, BadgeCheck, MapPin,
    ChevronDown, RotateCcw, Search, ChevronRight
} from 'lucide-react';
import { FeedFilters as IFeedFilters, Skill, fetchAllSkills } from '../services/matchingService';

interface FeedFiltersProps {
    isOpen: boolean;
    onClose: () => void;
    filters: IFeedFilters;
    onApply: (filters: Partial<IFeedFilters>) => void;
    onReset: () => void;
}

// Range input component
interface RangeInputProps {
    label: string;
    minValue?: number;
    maxValue?: number;
    onMinChange: (value: number | undefined) => void;
    onMaxChange: (value: number | undefined) => void;
    prefix?: string;
    suffix?: string;
    step?: number;
}

const RangeInput: React.FC<RangeInputProps> = ({
    label,
    minValue,
    maxValue,
    onMinChange,
    onMaxChange,
    prefix = '',
    suffix = '',
    step = 1,
}) => {
    return (
        <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">{label}</label>
            <div className="flex items-center gap-3">
                <div className="flex-1 relative">
                    {prefix && (
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                            {prefix}
                        </span>
                    )}
                    <input
                        type="number"
                        value={minValue ?? ''}
                        onChange={(e) => onMinChange(e.target.value ? Number(e.target.value) : undefined)}
                        placeholder="Min"
                        step={step}
                        className={`w-full py-2.5 border border-slate-200 rounded-xl bg-white text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors ${prefix ? 'pl-7 pr-3' : 'px-3'
                            }`}
                    />
                </div>
                <span className="text-slate-400">–</span>
                <div className="flex-1 relative">
                    {prefix && (
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                            {prefix}
                        </span>
                    )}
                    <input
                        type="number"
                        value={maxValue ?? ''}
                        onChange={(e) => onMaxChange(e.target.value ? Number(e.target.value) : undefined)}
                        placeholder="Max"
                        step={step}
                        className={`w-full py-2.5 border border-slate-200 rounded-xl bg-white text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors ${prefix ? 'pl-7 pr-3' : 'px-3'
                            }`}
                    />
                    {suffix && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                            {suffix}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};

// Multi-select chip component
interface ChipSelectProps {
    label: string;
    options: Array<{ value: string; label: string }>;
    selected: string[];
    onChange: (selected: string[]) => void;
}

const ChipSelect: React.FC<ChipSelectProps> = ({ label, options, selected, onChange }) => {
    const toggleOption = (value: string) => {
        if (selected.includes(value)) {
            onChange(selected.filter((v) => v !== value));
        } else {
            onChange([...selected, value]);
        }
    };

    return (
        <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">{label}</label>
            <div className="flex flex-wrap gap-2">
                {options.map((option) => {
                    const isSelected = selected.includes(option.value);
                    return (
                        <button
                            key={option.value}
                            onClick={() => toggleOption(option.value)}
                            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${isSelected
                                ? 'bg-blue-500 text-white border-blue-500'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                                }`}
                        >
                            {option.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

// Skill selector with search
interface SkillSelectorProps {
    selectedIds: number[];
    onChange: (ids: number[]) => void;
}

const SkillSelector: React.FC<SkillSelectorProps> = ({ selectedIds, onChange }) => {
    const [skills, setSkills] = useState<Skill[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
        fetchAllSkills().then(setSkills);
    }, []);

    const filteredSkills = skills.filter((skill) =>
        skill.canonicalName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        skill.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const toggleSkill = (id: number) => {
        if (selectedIds.includes(id)) {
            onChange(selectedIds.filter((sid) => sid !== id));
        } else {
            onChange([...selectedIds, id]);
        }
    };

    const selectedSkills = skills.filter((s) => selectedIds.includes(s.id));

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-slate-700">Required Skills</label>
                <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="text-xs text-blue-500 hover:text-blue-600 font-medium flex items-center gap-1"
                >
                    {isExpanded ? 'Collapse' : 'Expand'}
                    <ChevronDown
                        size={14}
                        className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    />
                </button>
            </div>

            {/* Selected skills */}
            {selectedSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                    {selectedSkills.map((skill) => (
                        <span
                            key={skill.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium"
                        >
                            {skill.canonicalName}
                            <button
                                onClick={() => toggleSkill(skill.id)}
                                className="hover:bg-blue-200 rounded-full p-0.5"
                            >
                                <X size={12} />
                            </button>
                        </span>
                    ))}
                </div>
            )}

            {/* Search and selector */}
            {isExpanded && (
                <div className="space-y-3">
                    <div className="relative">
                        <Search
                            size={16}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search skills..."
                            className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl bg-white text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                        />
                    </div>

                    <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1">
                        {filteredSkills.length === 0 ? (
                            <p className="text-sm text-slate-500 text-center py-4">No skills found</p>
                        ) : (
                            filteredSkills.slice(0, 20).map((skill) => (
                                <button
                                    key={skill.id}
                                    onClick={() => toggleSkill(skill.id)}
                                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${selectedIds.includes(skill.id)
                                        ? 'bg-blue-50 text-blue-700'
                                        : 'hover:bg-slate-50 text-slate-700'
                                        }`}
                                >
                                    <span>{skill.canonicalName}</span>
                                    <span className="text-xs text-slate-400">{skill.category}</span>
                                </button>
                            ))
                        )}
                        {filteredSkills.length > 20 && (
                            <p className="text-xs text-slate-400 text-center py-2">
                                Showing 20 of {filteredSkills.length} results
                            </p>
                        )}
                    </div>
                </div>
            )}

            {!isExpanded && selectedSkills.length === 0 && (
                <button
                    onClick={() => setIsExpanded(true)}
                    className="w-full py-3 border-2 border-dashed border-slate-200 rounded-xl text-sm text-slate-500 hover:border-blue-300 hover:text-blue-500 transition-colors"
                >
                    + Add skill filters
                </button>
            )}
        </div>
    );
};

// Toggle switch
interface ToggleSwitchProps {
    label: string;
    description?: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    icon?: React.ReactNode;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
    label,
    description,
    checked,
    onChange,
    icon,
}) => (
    <button
        onClick={() => onChange(!checked)}
        className="w-full flex items-center justify-between p-4 bg-white border border-slate-200 rounded-xl hover:border-blue-300 transition-colors"
    >
        <div className="flex items-center gap-3">
            {icon && <span className="text-slate-400">{icon}</span>}
            <div className="text-left">
                <span className="block font-medium text-slate-700">{label}</span>
                {description && (
                    <span className="block text-xs text-slate-500">{description}</span>
                )}
            </div>
        </div>
        <div
            className={`w-11 h-6 rounded-full transition-colors relative ${checked ? 'bg-blue-500' : 'bg-slate-200'
                }`}
        >
            <div
                className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'
                    }`}
            />
        </div>
    </button>
);

// Main component
const FeedFilters: React.FC<FeedFiltersProps> = ({
    isOpen,
    onClose,
    filters,
    onApply,
    onReset,
}) => {
    // Local state for editing
    const [localFilters, setLocalFilters] = useState<IFeedFilters>(filters);

    // Sync with external filters
    useEffect(() => {
        setLocalFilters(filters);
    }, [filters]);

    const handleApply = () => {
        onApply(localFilters);
        onClose();
    };

    const handleReset = () => {
        onReset();
        onClose();
    };

    const workTypeOptions = [
        { value: 'remote', label: '🏠 Remote' },
        { value: 'hybrid', label: '🔄 Hybrid' },
        { value: 'onsite', label: '🏢 On-site' },
    ];

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm"
                        onClick={onClose}
                    />

                    {/* Panel */}
                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-slate-50 shadow-2xl flex flex-col"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 bg-white border-b border-slate-200">
                            <div className="flex items-center gap-2">
                                <Filter size={20} className="text-blue-500" />
                                <h2 className="text-lg font-bold text-slate-900">Filters</h2>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-6">
                            {/* Budget Range */}
                            <RangeInput
                                label="Budget Range ($/hr)"
                                minValue={localFilters.budgetMin}
                                maxValue={localFilters.budgetMax}
                                onMinChange={(v) => setLocalFilters({ ...localFilters, budgetMin: v })}
                                onMaxChange={(v) => setLocalFilters({ ...localFilters, budgetMax: v })}
                                prefix="$"
                                suffix="/hr"
                                step={5}
                            />

                            {/* Experience Range */}
                            <RangeInput
                                label="Experience (years)"
                                minValue={localFilters.minExperience}
                                maxValue={localFilters.maxExperience}
                                onMinChange={(v) => setLocalFilters({ ...localFilters, minExperience: v })}
                                onMaxChange={(v) => setLocalFilters({ ...localFilters, maxExperience: v })}
                                suffix="yrs"
                                step={1}
                            />

                            {/* Work Type */}
                            <ChipSelect
                                label="Work Type"
                                options={workTypeOptions}
                                selected={localFilters.workTypes || []}
                                onChange={(v) => setLocalFilters({ ...localFilters, workTypes: v })}
                            />

                            {/* Skills */}
                            <SkillSelector
                                selectedIds={localFilters.skillIds || []}
                                onChange={(ids) => setLocalFilters({ ...localFilters, skillIds: ids })}
                            />

                            {/* Minimum Match Score */}
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-slate-700">
                                    Minimum Match Score: {localFilters.minScore}%
                                </label>
                                <input
                                    type="range"
                                    min={0}
                                    max={80}
                                    step={5}
                                    value={localFilters.minScore}
                                    onChange={(e) =>
                                        setLocalFilters({ ...localFilters, minScore: Number(e.target.value) })
                                    }
                                    className="w-full accent-blue-500"
                                />
                                <div className="flex justify-between text-xs text-slate-400">
                                    <span>All</span>
                                    <span>High quality only</span>
                                </div>
                            </div>

                            {/* Verified Only Toggle */}
                            <ToggleSwitch
                                label="Verified Profiles Only"
                                description="Show only profiles that have completed identity verification"
                                checked={localFilters.verifiedOnly}
                                onChange={(v) => setLocalFilters({ ...localFilters, verifiedOnly: v })}
                                icon={<BadgeCheck size={20} />}
                            />
                        </div>

                        {/* Footer Actions */}
                        <div className="p-4 bg-white border-t border-slate-200 flex gap-3">
                            <button
                                onClick={handleReset}
                                className="flex-1 py-3 px-4 border border-slate-200 rounded-xl text-slate-600 font-medium hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                            >
                                <RotateCcw size={16} />
                                Reset
                            </button>
                            <button
                                onClick={handleApply}
                                className="flex-[2] py-4 px-6 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-blue-500/30 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
                            >
                                Done - See Matches
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default FeedFilters;
