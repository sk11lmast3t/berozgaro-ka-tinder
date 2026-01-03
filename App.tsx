import React, { useState, useEffect, useRef } from 'react';
import { useUser, useAuth, SignInButton, SignUpButton, UserButton } from '@clerk/clerk-react';
import { UserRole, Match, NewsArticle, User } from './types';
import { fetchAINews } from './services/newsService';
import Navigation from './components/Navigation';
import MatchModal from './components/MatchModal';
import CandidateCard from './components/CandidateCard';
import FeedFilters from './components/FeedFilters';
import ActionButtons from './components/ActionButtons';
import { useFeedStore } from './stores/feedStore';
import { Check, X, Search, ExternalLink, Send, Star, RotateCcw, Briefcase, ChevronRight, Bell, Edit2, Save, Filter } from 'lucide-react';
import * as db from './lib/database';
import { supabase } from './lib/supabase';

const MOCK_RESPONSES = [
  "That sounds interesting! Tell me more about the project scope.",
  "I'm available starting next week. Does that work for you?",
  "I have extensive experience with that tech stack.",
  "Great! Let's schedule a call to discuss details.",
  "Thanks for connecting! I love your work/company.",
  "What is the budget range you are considering?"
];

const App: React.FC = () => {
  // -- Clerk Auth --
  const { isSignedIn, userId } = useAuth();
  const { user: clerkUser } = useUser();

  // -- Global State --
  const [view, setView] = useState<'auth' | 'onboarding' | 'app'>('auth');
  const [currentTab, setCurrentTab] = useState('swipe');

  // -- Auth State --
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // -- Feed Store --
  const {
    candidates,
    initializeFeed,
    recordAction,
    currentIndex,
    isFiltersOpen,
    filters,
    updateFilters,
    resetFilters,
    toggleFilters,
    isLoading: feedLoading,
    savedCardIds
  } = useFeedStore();

  // -- Data State --
  const [matches, setMatches] = useState<Match[]>([]);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [matchedProfile, setMatchedProfile] = useState<any | null>(null);

  // -- Chat State --
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, { text: string, isMe: boolean }[]>>({});
  const [messageInput, setMessageInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // -- Profile Edit State --
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', bio: '' });

  // 1. Initialize user profile from Clerk
  useEffect(() => {
    const initializeUser = async () => {
      if (!isSignedIn || !userId || !clerkUser) {
        setLoading(false);
        setView('auth');
        return;
      }

      try {
        // Check if user profile exists in Supabase
        let userProfile = await db.getUserProfile(userId);

        if (!userProfile) {
          // Create new user profile
          const newProfile = {
            user_id: userId,
            name: clerkUser.fullName || clerkUser.firstName || clerkUser.emailAddresses[0]?.emailAddress || 'User',
            email: clerkUser.emailAddresses[0]?.emailAddress || '',
            role: UserRole.FREELANCER,
            avatar: clerkUser.imageUrl || `https://picsum.photos/seed/${userId}/200`,
            bio: ''
          };

          const { data, error } = await supabase
            .from('user_profiles')
            .insert(newProfile)
            .select()
            .single();

          if (error) throw error;

          userProfile = {
            id: data.user_id,
            name: data.name,
            email: data.email,
            role: data.role as UserRole,
            avatar: data.avatar || `https://picsum.photos/seed/${userId}/200`
          } as User;
        }

        setUser(userProfile);
        setEditForm({
          name: userProfile.name,
          bio: (await supabase.from('user_profiles').select('bio').eq('user_id', userId).single()).data?.bio || ''
        });
        setView('app');

        // Initialize Feed
        initializeFeed(userId);
      } catch (error) {
        console.error('Error initializing user:', error);
      } finally {
        setLoading(false);
      }
    };

    initializeUser();
  }, [isSignedIn, userId, clerkUser]);

  // 2. Load matches
  useEffect(() => {
    const loadMatches = async () => {
      if (!userId) return;
      try {
        const userMatches = await db.getMatches(userId);
        setMatches(userMatches);

        const messagesMap: Record<string, { text: string, isMe: boolean }[]> = {};
        for (const match of userMatches) {
          const matchMessages = await db.getMessages(match.id, userId);
          messagesMap[match.id] = matchMessages.map(msg => ({
            text: msg.text,
            isMe: msg.isMe
          }));
        }
        setMessages(messagesMap);
      } catch (error) {
        console.error('Error loading matches:', error);
      }
    };
    if (userId) loadMatches();
  }, [userId]);

  // 3. Chat Auto-Reply
  useEffect(() => {
    if (!activeChat || !userId) return;
    const chatMsgs = messages[activeChat] || [];
    if (chatMsgs.length > 0) {
      const lastMsg = chatMsgs[chatMsgs.length - 1];
      if (lastMsg.isMe) {
        const randomDelay = Math.floor(Math.random() * 2000) + 1000;
        const timeout = setTimeout(async () => {
          const randomResponse = MOCK_RESPONSES[Math.floor(Math.random() * MOCK_RESPONSES.length)];
          if (activeChat) await db.sendMessage(activeChat, userId, randomResponse);

          setMessages(prev => {
            const updatedChat = [...(prev[activeChat] || []), { text: randomResponse, isMe: false }];
            setMatches(prevMatches =>
              prevMatches.map(m => m.id === activeChat ? { ...m, lastMessage: randomResponse } : m)
            );
            return { ...prev, [activeChat]: updatedChat };
          });
        }, randomDelay);
        return () => clearTimeout(timeout);
      }
    }
  }, [messages, activeChat, userId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeChat]);

  // Load News
  useEffect(() => {
    if (currentTab === 'news' && news.length === 0) {
      setNewsLoading(true);
      fetchAINews().then(data => {
        setNews(data);
        setNewsLoading(false);
      });
    }
  }, [currentTab]);

  // -- Handlers --
  const handleAction = async (action: 'skip' | 'save' | 'interest' | 'invite') => {
    if (!userId) return;

    // Optimistic UI update handled by store/component via recordAction
    // We add a slight delay for visual transition before calling store
    // Actually store handles logical transition, animation is handled by card

    // We will pass this to ActionButtons to trigger store
    await recordAction(userId, action);

    // If it's a match-creating action
    if (action === 'invite') {
      // Simulate immediate match for demo
      const currentCard = candidates[currentIndex];
      if (currentCard) {
        setMatchedProfile(currentCard.card);
        // Create real match
        await db.createMatch(userId, currentCard.cardId);
      }
    }
  };

  const sendMessage = async () => {
    if (!activeChat || !messageInput.trim() || !userId) return;
    await db.sendMessage(activeChat, userId, messageInput);
    const newMsg = { text: messageInput, isMe: true };
    setMessages(prev => ({ ...prev, [activeChat]: [...(prev[activeChat] || []), newMsg] }));
    setMatches(prev => prev.map(m => m.id === activeChat ? { ...m, lastMessage: messageInput } : m));
    setMessageInput("");
  };

  const saveProfile = async () => {
    if (!userId || !user) return;
    try {
      await db.updateUserProfile(userId, { name: editForm.name, bio: editForm.bio });
      setUser({ ...user, name: editForm.name });
      setIsEditingProfile(false);
    } catch (error) {
      console.error('Error saving profile:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (view === 'auth' || !isSignedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-gradient-to-tr from-primary to-secondary rounded-3xl flex items-center justify-center mb-8 shadow-glow shadow-primary/30 transform -rotate-3">
          <Briefcase className="text-white w-10 h-10" strokeWidth={2.5} />
        </div>
        <h1 className="text-5xl font-black text-slate-900 mb-3 tracking-tight">FreelanceMatch</h1>
        <p className="text-slate-500 max-w-xs mb-12 text-lg font-medium leading-relaxed">Swipe. Match. Work. <br />The new way to freelance.</p>
        <div className="space-y-4 w-full max-w-sm">
          <div className="relative mb-8">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-200"></span></div>
            <div className="relative flex justify-center text-xs font-bold uppercase tracking-widest"><span className="bg-slate-50/50 backdrop-blur px-3 text-slate-400">Get Started</span></div>
          </div>
          <SignUpButton mode="modal">
            <button className="w-full py-4 bg-gradient-to-r from-primary to-primary-hover rounded-2xl text-white font-bold transition-all shadow-lg shadow-primary/30 hover:shadow-primary/50 hover:-translate-y-0.5">
              Sign Up
            </button>
          </SignUpButton>
          <SignInButton mode="modal">
            <button className="w-full py-4 bg-white hover:bg-slate-50 border-2 border-slate-100 rounded-2xl text-slate-900 font-bold transition-all flex items-center justify-center gap-3 shadow-sm hover:shadow-md group">
              Sign In
            </button>
          </SignInButton>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 overflow-hidden relative font-sans text-slate-900 selection:bg-primary/20">

      {/* Top Bar */}
      <header className="h-16 px-6 flex items-center justify-between sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-100/50">
        {activeChat ? (
          <button onClick={() => setActiveChat(null)} className="text-primary hover:text-primary-hover font-semibold flex items-center gap-1 -ml-2 p-2 rounded-lg hover:bg-slate-50 transition-colors">
            <ChevronRight className="rotate-180" size={20} /> Back
          </button>
        ) : (
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-tr from-primary to-secondary rounded-xl flex items-center justify-center shadow-sm">
              <Briefcase size={18} className="text-white" strokeWidth={3} />
            </div>
            <h1 className="font-bold text-xl tracking-tight text-slate-900">FreelanceMatch</h1>
          </div>
        )}
        <div className="flex items-center gap-2">
          {currentTab === 'swipe' && (
            <button
              onClick={toggleFilters}
              className={`p-2.5 rounded-full transition-colors relative ${isFiltersOpen ? 'bg-blue-100 text-blue-600' : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100'}`}
            >
              <Filter size={20} />
            </button>
          )}
          <button className="p-2.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-full transition-colors relative">
            <Bell size={20} />
          </button>
          <UserButton afterSignOutUrl="/" />
        </div>
      </header>

      <main className="h-[calc(100vh-8rem)] relative">

        {/* SWIPE TAB */}
        {currentTab === 'swipe' && (
          <div className="h-full w-full flex flex-col items-center justify-center p-4 relative bg-gradient-to-b from-slate-50 to-white">
            <FeedFilters
              isOpen={isFiltersOpen}
              onClose={toggleFilters}
              filters={filters}
              onApply={(f) => userId && updateFilters(userId, f)}
              onReset={() => userId && resetFilters(userId)}
            />

            {candidates.length > currentIndex ? (
              <div className="relative w-full h-full max-w-md flex items-center justify-center flex-col">
                <div className="relative flex-1 w-full flex items-center justify-center mb-6">
                  {candidates.slice(currentIndex, currentIndex + 2).reverse().map((candidate, index) => (
                    <CandidateCard
                      key={candidate.cardId}
                      candidate={candidate}
                      onAction={(action) => handleAction(action)}
                      isFront={index === 1} // since we sliced 2 and reversed, the last one is front
                      isSaved={savedCardIds.has(candidate.cardId)}
                    />
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="z-20 w-full px-4 mb-2">
                  <ActionButtons
                    onAction={handleAction}
                    matchScore={candidates[currentIndex].matchScore}
                    isSaved={savedCardIds.has(candidates[currentIndex].cardId)}
                  />
                </div>
              </div>
            ) : feedLoading ? (
              <div className="text-center">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-slate-500">Finding best matches...</p>
              </div>
            ) : (
              <div className="text-center p-10 bg-white rounded-3xl shadow-soft border border-slate-100 max-w-xs mx-auto">
                <div className="w-20 h-20 bg-slate-50 rounded-full mx-auto flex items-center justify-center mb-6">
                  <Search className="text-slate-300" size={32} />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-2">That's everyone!</h3>
                <p className="text-slate-500 mb-8 leading-relaxed">Modify your filters or come back later for more.</p>
                <button onClick={toggleFilters} className="px-6 py-3 bg-primary text-white rounded-xl font-bold">Adjust Filters</button>
              </div>
            )}
          </div>
        )}

        {/* MATCHES/NEWS/PROFILE TABS (Kept as is mostly, just rendering) */}
        {currentTab === 'matches' && (
          <div className="h-full overflow-y-auto px-5 py-2 bg-slate-50/50">
            {!activeChat ? (
              <>
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 mt-4 px-1">Recent Matches</h2>
                <div className="flex gap-4 overflow-x-auto pb-6 -mx-5 px-5 no-scrollbar">
                  {matches.map(match => (
                    <div key={match.id} className="flex flex-col items-center flex-shrink-0 cursor-pointer group" onClick={() => setActiveChat(match.id)}>
                      <div className="w-20 h-20 rounded-full border-2 border-primary/20 p-1 mb-2 relative group-hover:border-primary transition-colors bg-white">
                        <img src={match.matchedWith.avatar} className="w-full h-full rounded-full object-cover" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 group-hover:text-primary transition-colors">{match.matchedWith.name.split(' ')[0]}</span>
                    </div>
                  ))}
                </div>
                {/* ... Conversations List ... */}
                <div className="space-y-3 pb-20">
                  {matches.map(match => (
                    <div key={match.id} onClick={() => setActiveChat(match.id)} className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md cursor-pointer">
                      <img src={match.matchedWith.avatar} className="w-14 h-14 rounded-full object-cover" />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-slate-900 truncate">{match.matchedWith.name}</h3>
                        <p className="text-slate-500 text-sm truncate">{match.lastMessage}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col bg-white">
                <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50">
                  {(messages[activeChat] || []).map((msg, i) => (
                    <div key={i} className={`flex ${msg.isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className={`rounded-2xl px-5 py-3 max-w-[85%] text-[15px] ${msg.isMe ? 'bg-primary text-white' : 'bg-white border border-slate-100'}`}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
                <div className="p-4 bg-white border-t border-slate-100">
                  <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-full border border-slate-200">
                    <input
                      type="text"
                      className="flex-1 bg-transparent border-none focus:outline-none px-4 py-2"
                      placeholder="Type a message..."
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                    />
                    <button onClick={sendMessage} className="p-2.5 bg-primary rounded-full text-white"><Send size={18} /></button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* NEWS TAB (Text Only) */}
        {currentTab === 'news' && (
          <div className="h-full overflow-y-auto px-5 py-6 space-y-4 bg-slate-50/50">
            <h2 className="text-2xl font-black text-slate-900 mb-4">Industry News</h2>
            {news.map((article, i) => (
              <div key={i} className="bg-white rounded-2xl p-5 shadow-soft border border-slate-100">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <span className="text-xs font-semibold text-blue-500 uppercase tracking-wide">{article.source?.name || 'News'}</span>
                    <h3 className="font-bold text-lg text-slate-900 mt-1 mb-2 leading-tight">{article.title}</h3>
                    <p className="text-slate-600 text-sm leading-relaxed mb-3">{article.description}</p>
                    <a href={article.url} target="_blank" rel="noopener noreferrer" className="text-primary text-sm font-bold inline-flex items-center hover:underline">
                      Read more <ExternalLink size={14} className="ml-1" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* PROFILE TAB (Simplified) */}
        {currentTab === 'profile' && user && (
          <div className="h-full overflow-y-auto px-6 py-8 text-center bg-slate-50/50">
            <img src={user.avatar} className="w-32 h-32 rounded-full mx-auto mb-4 border-4 border-white shadow-lg" />
            <h2 className="text-2xl font-black">{user.name}</h2>
            <div className="mt-8 bg-white p-6 rounded-3xl shadow-sm text-left">
              <label className="text-xs font-bold text-slate-400 uppercase">Bio</label>
              <p className="mt-2 text-slate-700">{user.bio || "No bio yet."}</p>
            </div>
          </div>
        )}

      </main>

      <Navigation currentTab={currentTab} onTabChange={setCurrentTab} />

      <MatchModal
        isOpen={!!matchedProfile}
        match={matchedProfile}
        onClose={() => setMatchedProfile(null)}
        onChat={() => {
          if (matchedProfile) {
            setActiveChat('new');
            setMatchedProfile(null);
            setCurrentTab('matches');
          }
        }}
      />
    </div>
  );
};

export default App;
