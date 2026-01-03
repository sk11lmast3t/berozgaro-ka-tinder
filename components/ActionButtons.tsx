// components/ActionButtons.tsx
// Action-based response buttons replacing simple swipe
// Skip / Save / Interest / Invite with visual feedback

import React from 'react';
import { motion } from 'framer-motion';
import { X, Bookmark, Heart, Sparkles, MessageSquare } from 'lucide-react';
import { FeedAction } from '../stores/feedStore';

interface ActionButtonsProps {
    onAction: (action: FeedAction) => void;
    matchScore?: number;
    isSaved?: boolean;
    disabled?: boolean;
}

interface ActionButtonProps {
    onClick: () => void;
    icon: React.ReactNode;
    label: string;
    variant: 'skip' | 'save' | 'interest' | 'invite';
    isActive?: boolean;
    disabled?: boolean;
}

const variantStyles = {
    skip: {
        bg: 'bg-white hover:bg-rose-50',
        border: 'border-rose-200 hover:border-rose-300',
        icon: 'text-rose-500',
        ring: 'focus:ring-rose-200',
    },
    save: {
        bg: 'bg-white hover:bg-amber-50',
        border: 'border-amber-200 hover:border-amber-300',
        icon: 'text-amber-500',
        ring: 'focus:ring-amber-200',
    },
    interest: {
        bg: 'bg-white hover:bg-emerald-50',
        border: 'border-emerald-200 hover:border-emerald-300',
        icon: 'text-emerald-500',
        ring: 'focus:ring-emerald-200',
    },
    invite: {
        bg: 'bg-gradient-to-br from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600',
        border: 'border-transparent',
        icon: 'text-white',
        ring: 'focus:ring-blue-300',
    },
};

const ActionButton: React.FC<ActionButtonProps> = ({
    onClick,
    icon,
    label,
    variant,
    isActive = false,
    disabled = false,
}) => {
    const styles = variantStyles[variant];
    const isInvite = variant === 'invite';

    return (
        <motion.button
            whileHover={{ scale: disabled ? 1 : 1.05 }}
            whileTap={{ scale: disabled ? 1 : 0.95 }}
            onClick={onClick}
            disabled={disabled}
            className={`
        relative flex flex-col items-center gap-1 p-3 rounded-2xl border-2 transition-all
        ${styles.bg} ${styles.border} ${styles.ring}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        ${isActive ? 'ring-2 ring-offset-2' : ''}
        focus:outline-none focus:ring-2 focus:ring-offset-2
      `}
        >
            <span
                className={`
          w-12 h-12 rounded-xl flex items-center justify-center
          ${isInvite ? 'bg-white/20' : 'bg-slate-50'}
        `}
            >
                <span className={styles.icon}>{icon}</span>
            </span>
            <span
                className={`text-xs font-semibold ${isInvite ? 'text-white' : 'text-slate-600'
                    }`}
            >
                {label}
            </span>

            {/* Sparkle effect for invite */}
            {isInvite && (
                <motion.div
                    className="absolute -top-1 -right-1"
                    animate={{
                        scale: [1, 1.2, 1],
                        opacity: [0.7, 1, 0.7],
                    }}
                    transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                    }}
                >
                    <Sparkles size={16} className="text-amber-300" />
                </motion.div>
            )}
        </motion.button>
    );
};

const ActionButtons: React.FC<ActionButtonsProps> = ({
    onAction,
    matchScore = 0,
    isSaved = false,
    disabled = false,
}) => {
    // Show invite suggestion for high scores
    const showInviteSuggestion = matchScore >= 75;

    return (
        <div className="w-full">
            {/* Suggestion hint for high matches */}
            {showInviteSuggestion && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-3"
                >
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-blue-500/10 to-purple-500/10 text-blue-600 rounded-full text-xs font-medium border border-blue-200/50">
                        <Sparkles size={12} />
                        Great match! Consider sending an invite
                    </span>
                </motion.div>
            )}

            {/* Action buttons */}
            <div className="flex items-center justify-center gap-3">
                <ActionButton
                    onClick={() => onAction('skip')}
                    icon={<X size={24} strokeWidth={2.5} />}
                    label="Skip"
                    variant="skip"
                    disabled={disabled}
                />

                <ActionButton
                    onClick={() => onAction('save')}
                    icon={
                        <Bookmark
                            size={22}
                            fill={isSaved ? 'currentColor' : 'none'}
                            strokeWidth={2}
                        />
                    }
                    label={isSaved ? 'Saved' : 'Save'}
                    variant="save"
                    isActive={isSaved}
                    disabled={disabled}
                />

                <ActionButton
                    onClick={() => onAction('interest')}
                    icon={<Heart size={24} strokeWidth={2} />}
                    label="Interest"
                    variant="interest"
                    disabled={disabled}
                />

                <ActionButton
                    onClick={() => onAction('invite')}
                    icon={
                        <div className="flex items-center gap-1">
                            <MessageSquare size={20} strokeWidth={2} />
                        </div>
                    }
                    label="Invite"
                    variant="invite"
                    disabled={disabled}
                />
            </div>

            {/* Action descriptions */}
            <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                <p className="text-[10px] text-slate-400">Not a fit right now</p>
                <p className="text-[10px] text-slate-400">Review later</p>
                <p className="text-[10px] text-slate-400">Show interest</p>
                <p className="text-[10px] text-slate-400">Send message</p>
            </div>
        </div>
    );
};

export default ActionButtons;
