// src/stores/feedStore.ts
// Zustand store for managing the ranked candidate feed
// Handles filtering, pagination, and swipe actions

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import {
    fetchRankedCandidates,
    recordSwipeAction,
    saveCard,
    unsaveCard,
    loadUserPreferences,
    saveUserPreferences,
    FeedFilters,
    RankedCandidate,
    DEFAULT_FILTERS,
} from '../services/matchingService';

// ============================================
// TYPES
// ============================================

export type FeedAction = 'skip' | 'save' | 'interest' | 'invite';

interface FeedState {
    // Data
    candidates: RankedCandidate[];
    savedCardIds: Set<string>;

    // Loading states
    isLoading: boolean;
    isLoadingMore: boolean;
    hasMore: boolean;

    // Filters
    filters: FeedFilters;
    isFiltersOpen: boolean;

    // Current card tracking
    currentIndex: number;
    viewStartTime: number | null;

    // Error handling
    error: string | null;

    // Actions
    initializeFeed: (userId: string) => Promise<void>;
    fetchCandidates: (userId: string, reset?: boolean) => Promise<void>;
    loadMoreCandidates: (userId: string) => Promise<void>;
    updateFilters: (userId: string, filters: Partial<FeedFilters>) => Promise<void>;
    resetFilters: (userId: string) => Promise<void>;
    toggleFilters: () => void;

    // Card actions
    recordAction: (userId: string, action: FeedAction) => Promise<void>;
    startViewingCard: () => void;
    toggleSaveCard: (userId: string, cardId: string) => Promise<void>;

    // Getters
    getCurrentCandidate: () => RankedCandidate | null;
    getNextCandidate: () => RankedCandidate | null;
}

// ============================================
// STORE
// ============================================

export const useFeedStore = create<FeedState>()(
    devtools(
        persist(
            (set, get) => ({
                // Initial state
                candidates: [],
                savedCardIds: new Set(),
                isLoading: false,
                isLoadingMore: false,
                hasMore: true,
                filters: DEFAULT_FILTERS,
                isFiltersOpen: false,
                currentIndex: 0,
                viewStartTime: null,
                error: null,

                // Initialize feed with user preferences
                initializeFeed: async (userId: string) => {
                    set({ isLoading: true, error: null });

                    try {
                        // Load user preferences
                        const preferences = await loadUserPreferences(userId);
                        set({ filters: preferences });

                        // Fetch initial candidates
                        await get().fetchCandidates(userId, true);
                    } catch (error) {
                        console.error('Error initializing feed:', error);
                        set({ error: 'Failed to initialize feed' });
                    } finally {
                        set({ isLoading: false });
                    }
                },

                // Fetch candidates with current filters
                fetchCandidates: async (userId: string, reset = false) => {
                    const { filters, candidates } = get();

                    if (reset) {
                        set({ isLoading: true, currentIndex: 0 });
                    }

                    try {
                        const offset = reset ? 0 : candidates.length;
                        const newCandidates = await fetchRankedCandidates(
                            userId,
                            filters,
                            20,
                            offset
                        );

                        set({
                            candidates: reset ? newCandidates : [...candidates, ...newCandidates],
                            hasMore: newCandidates.length === 20,
                            error: null,
                        });
                    } catch (error) {
                        console.error('Error fetching candidates:', error);
                        set({ error: 'Failed to load candidates' });
                    } finally {
                        set({ isLoading: false, isLoadingMore: false });
                    }
                },

                // Load more candidates (infinite scroll)
                loadMoreCandidates: async (userId: string) => {
                    const { hasMore, isLoadingMore, candidates, currentIndex } = get();

                    // Preload when 5 cards away from end
                    if (!hasMore || isLoadingMore || (candidates.length - currentIndex) > 5) {
                        return;
                    }

                    set({ isLoadingMore: true });
                    await get().fetchCandidates(userId, false);
                },

                // Update filters and refetch
                updateFilters: async (userId: string, newFilters: Partial<FeedFilters>) => {
                    const updatedFilters = { ...get().filters, ...newFilters };
                    set({ filters: updatedFilters });

                    // Save to database
                    await saveUserPreferences(userId, updatedFilters);

                    // Refetch with new filters
                    await get().fetchCandidates(userId, true);
                },

                // Reset filters to defaults
                resetFilters: async (userId: string) => {
                    set({ filters: DEFAULT_FILTERS });
                    await saveUserPreferences(userId, DEFAULT_FILTERS);
                    await get().fetchCandidates(userId, true);
                },

                // Toggle filter panel
                toggleFilters: () => {
                    set((state) => ({ isFiltersOpen: !state.isFiltersOpen }));
                },

                // Record swipe/action on current card
                recordAction: async (userId: string, action: FeedAction) => {
                    const { candidates, currentIndex, viewStartTime } = get();
                    const candidate = candidates[currentIndex];

                    if (!candidate) return;

                    // Calculate time spent viewing
                    const timeSpentMs = viewStartTime ? Date.now() - viewStartTime : undefined;

                    // Map action to swipe direction
                    const directionMap: Record<FeedAction, 'left' | 'right' | 'super'> = {
                        skip: 'left',
                        save: 'left', // Save doesn't count as a right swipe
                        interest: 'right',
                        invite: 'super',
                    };

                    const direction = directionMap[action];

                    // Record in database
                    await recordSwipeAction(
                        userId,
                        candidate.cardId,
                        direction,
                        candidate.matchScore,
                        timeSpentMs
                    );

                    // Handle save action
                    if (action === 'save') {
                        await saveCard(userId, candidate.cardId);
                        set((state) => ({
                            savedCardIds: new Set([...state.savedCardIds, candidate.cardId]),
                        }));
                    }

                    // Move to next card
                    set((state) => ({
                        currentIndex: state.currentIndex + 1,
                        viewStartTime: Date.now(), // Start timing for next card
                    }));

                    // Preload more if needed
                    get().loadMoreCandidates(userId);
                },

                // Start timing when viewing a card
                startViewingCard: () => {
                    set({ viewStartTime: Date.now() });
                },

                // Toggle save status for a card
                toggleSaveCard: async (userId: string, cardId: string) => {
                    const { savedCardIds } = get();
                    const isSaved = savedCardIds.has(cardId);

                    if (isSaved) {
                        await unsaveCard(userId, cardId);
                        const newSet = new Set(savedCardIds);
                        newSet.delete(cardId);
                        set({ savedCardIds: newSet });
                    } else {
                        await saveCard(userId, cardId);
                        set({ savedCardIds: new Set([...savedCardIds, cardId]) });
                    }
                },

                // Get current candidate
                getCurrentCandidate: () => {
                    const { candidates, currentIndex } = get();
                    return candidates[currentIndex] || null;
                },

                // Get next candidate (for peek)
                getNextCandidate: () => {
                    const { candidates, currentIndex } = get();
                    return candidates[currentIndex + 1] || null;
                },
            }),
            {
                name: 'feed-store',
                partialize: (state) => ({
                    filters: state.filters,
                    savedCardIds: Array.from(state.savedCardIds),
                }),
                onRehydrateStorage: () => (state) => {
                    // Convert savedCardIds array back to Set
                    if (state && Array.isArray(state.savedCardIds)) {
                        state.savedCardIds = new Set(state.savedCardIds as unknown as string[]);
                    }
                },
            }
        ),
        { name: 'FeedStore' }
    )
);

// ============================================
// SELECTORS (for performance optimization)
// ============================================

export const selectCurrentCandidate = (state: FeedState) =>
    state.candidates[state.currentIndex] || null;

export const selectNextCandidate = (state: FeedState) =>
    state.candidates[state.currentIndex + 1] || null;

export const selectIsCardSaved = (cardId: string) => (state: FeedState) =>
    state.savedCardIds.has(cardId);

export const selectRemainingCount = (state: FeedState) =>
    state.candidates.length - state.currentIndex;

export const selectHasActiveFilters = (state: FeedState) => {
    const { filters } = state;
    return (
        filters.budgetMin !== undefined ||
        filters.budgetMax !== undefined ||
        filters.minExperience !== undefined ||
        filters.maxExperience !== undefined ||
        filters.verifiedOnly ||
        (filters.workTypes && filters.workTypes.length > 0) ||
        (filters.skillIds && filters.skillIds.length > 0) ||
        filters.minScore > 40
    );
};
