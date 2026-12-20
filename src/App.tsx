import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Menu,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  EPISODES,
  Episode,
  estimateReadMinutes,
  formatDisplayDate,
  SITE_CONFIG,
  WISDOM_ITEMS,
  WisdomItem,
} from './data/loveGuruData';
import { EpisodeArtwork } from './components/EpisodeArtwork';
import { EpisodeReaderModal } from './components/EpisodeReaderModal';
import { GuruWidgets } from './components/GuruWidgets';
import { MoodAudioBar, MoodAudioProvider } from './components/MoodAudioBar';
import { LOVE_GURU_PHOTO_URL } from './components/SwamijiMascot';
import { copyTextSafely } from './utils/clipboard';

const STORAGE_KEYS = {
  bookmarks: 'love-guru:ashram-bookmarks:v2',
  completed: 'love-guru:ashram-completed:v2',
  progress: 'love-guru:ashram-progress:v2',
  savedWisdom: 'love-guru:ashram-wisdom:v2',
};

type EpisodeFilter = 'season-2' | 'season-1' | 'all' | 'saved';
type WisdomMood = 'All' | WisdomItem['mood'];

const PERSONA_PILLARS = [
  {
    num: '01',
    title: 'ID Fake-uh, Aalu Original-uh',
    body: 'Anonymous behind Vijay and Rajini cutouts, yet completely honest about insecurities, office crushes, and social media burnout.',
  },
  {
    num: '02',
    title: 'Elder-Brother Moral Compass',
    body: 'Strict consent and anti-slut-shaming ethics: expressing love is your right, deciding is theirs, and private trust is never gossip.',
  },
  {
    num: '03',
    title: 'Self-Deprecating Single Swag',
    body: 'Mocks his own single status and Valentine’s budgets (selavu micham) while debating CSK vs. RCB at midnight.',
  },
  {
    num: '04',
    title: 'Kollywood-Coded Storytelling',
    body: 'Every emotion carries a film frame and soundtrack—from Kandukondain lyric audits to Thagadunna farewells.',
  },
  {
    num: '05',
    title: 'Hopeless Romantic in Denial',
    body: 'Roasts cringe couple nicknames by day, yet remembers an office intern’s window reflection for six whole months.',
  },
  {
    num: '06',
    title: 'Zishya-Guru Brotherhood',
    body: 'Treats followers as Chellangala and Special Darlings—celebrating respectful confidence and clean closures together.',
  },
];

function readStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

function readProgressMap(key: string): Record<string, number> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        clean[k] = Math.min(100, Math.max(0, Math.round(v)));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function findEpisodeByRef(ref?: string): Episode | null {
  if (!ref) return null;
  const match = ref.match(/EP:(XI|\d+)/i);
  if (match) {
    const token = match[1].toUpperCase();
    const num = token === 'XI' ? 11 : Number(token);
    const byNumber = EPISODES.find((ep) => ep.number === num);
    if (byNumber) return byNumber;
  }
  const titlePart = ref.split('—')[1]?.trim().toLowerCase();
  if (titlePart) {
    return EPISODES.find((ep) => ep.title.toLowerCase().includes(titlePart)) ?? null;
  }
  return null;
}

function readEpisodeFromUrl(): Episode | null {
  if (typeof window === 'undefined') return null;
  const epParam = new URLSearchParams(window.location.search).get('ep');
  if (!epParam) return null;
  return (
    EPISODES.find((ep) => ep.slug === epParam || ep.id === epParam) ?? null
  );
}

export function App() {
  const [bookmarks, setBookmarks] = useState<string[]>(() =>
    readStringArray(STORAGE_KEYS.bookmarks)
  );
  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    readStringArray(STORAGE_KEYS.completed)
  );
  const [progressMap, setProgressMap] = useState<Record<string, number>>(() =>
    readProgressMap(STORAGE_KEYS.progress)
  );
  const [savedWisdomIds, setSavedWisdomIds] = useState<string[]>(() =>
    readStringArray(STORAGE_KEYS.savedWisdom)
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [episodeFilter, setEpisodeFilter] = useState<EpisodeFilter>('season-2');
  const [wisdomMood, setWisdomMood] = useState<WisdomMood>('All');
  const [featuredWisdomIdx, setFeaturedWisdomIdx] = useState(0);
  const [wisdomCopyState, setWisdomCopyState] = useState<{
    id: string;
    status: 'copied' | 'error';
  } | null>(null);
  const [activeEpisode, setActiveEpisode] = useState<Episode | null>(() =>
    readEpisodeFromUrl()
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroPhotoFailed, setHeroPhotoFailed] = useState(false);

  const selectEpisode = useCallback((episode: Episode | null) => {
    setActiveEpisode(episode);
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (episode) {
      url.searchParams.set('ep', episode.slug);
    } else {
      url.searchParams.delete('ep');
    }
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setActiveEpisode(readEpisodeFromUrl());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {
      // ignore storage quota errors
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.completed, JSON.stringify(completedIds));
    } catch {
      // ignore storage quota errors
    }
  }, [completedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(progressMap));
    } catch {
      // ignore storage quota errors
    }
  }, [progressMap]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.savedWisdom, JSON.stringify(savedWisdomIds));
    } catch {
      // ignore storage quota errors
    }
  }, [savedWisdomIds]);

  const featuredEpisode = useMemo(
    () => EPISODES.find((ep) => ep.featured) ?? EPISODES[0],
    []
  );

  // Resume episode priority: latest in-progress unread chapter, otherwise EP:1
  const continueEpisode = useMemo(() => {
    const inProgress = EPISODES.find(
      (ep) => (progressMap[ep.id] ?? 0) > 5 && !completedIds.includes(ep.id)
    );
    return inProgress ?? EPISODES[0];
  }, [progressMap, completedIds]);

  const season1Count = useMemo(
    () => EPISODES.filter((ep) => ep.season === 1).length,
    []
  );
  const season2Count = useMemo(
    () => EPISODES.filter((ep) => ep.season === 2).length,
    []
  );

  const hasActiveSearch = searchQuery.trim().length > 0;

  const filteredEpisodes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return EPISODES.filter((ep) => {
      if (query) {
        return (
          ep.title.toLowerCase().includes(query) ||
          ep.subtitle.toLowerCase().includes(query) ||
          ep.excerpt.toLowerCase().includes(query) ||
          ep.category.toLowerCase().includes(query) ||
          ep.tags.some((t) => t.toLowerCase().includes(query))
        );
      }

      if (episodeFilter === 'season-1' && ep.season !== 1) return false;
      if (episodeFilter === 'season-2' && ep.season !== 2) return false;
      if (episodeFilter === 'saved' && !bookmarks.includes(ep.id)) return false;
      return true;
    });
  }, [searchQuery, episodeFilter, bookmarks]);

  const filteredWisdom = useMemo(() => {
    if (wisdomMood === 'All') return WISDOM_ITEMS;
    return WISDOM_ITEMS.filter((w) => w.mood === wisdomMood);
  }, [wisdomMood]);

  const readerNeighbors = useMemo(() => {
    if (!activeEpisode) return { prev: null, next: null };
    const idx = EPISODES.findIndex((e) => e.id === activeEpisode.id);
    if (idx === -1) return { prev: null, next: null };
    return {
      prev: idx > 0 ? EPISODES[idx - 1] : null,
      next: idx < EPISODES.length - 1 ? EPISODES[idx + 1] : null,
    };
  }, [activeEpisode]);

  const toggleBookmark = useCallback((id: string) => {
    setBookmarks((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const markCompleted = useCallback((id: string) => {
    setCompletedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const handleProgressChange = useCallback((id: string, progress: number) => {
    setProgressMap((prev) => {
      if ((prev[id] ?? 0) >= progress) return prev;
      return { ...prev, [id]: progress };
    });
  }, []);

  const toggleSaveWisdom = useCallback((id: string) => {
    setSavedWisdomIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const handleCopyWisdom = async (item: WisdomItem) => {
    const formatted = `"${item.quote}" — Sri Sai'yaanandhaa Swamiji`;
    const ok = await copyTextSafely(formatted);
    setWisdomCopyState({ id: item.id, status: ok ? 'copied' : 'error' });
    window.setTimeout(() => setWisdomCopyState(null), 2400);
  };

  const spotlightWisdom = WISDOM_ITEMS[featuredWisdomIdx % WISDOM_ITEMS.length];
  const spotlightEpisode = findEpisodeByRef(spotlightWisdom.episodeRef);
  const continueProgress = progressMap[continueEpisode.id] ?? 0;

  return (
    <MoodAudioProvider>
      <div className="min-h-screen bg-[#FBF4DC] text-[#1C1612]">
        {/* Strict 3-Zone Top Bar Contract */}
        <header className="sticky top-0 z-40 bg-[#FFFDF4]/95 backdrop-blur-sm border-b border-[#DFCEA2]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            <a
              href="#top"
              className="font-display text-xl font-bold tracking-tight text-[#1C1612] whitespace-nowrap shrink-0"
            >
              Love Guru
            </a>

            <nav
              className="hidden md:flex items-center gap-7 text-sm font-medium text-[#54473A]"
              aria-label="Primary navigation"
            >
              <a
                href="#chronicles"
                className="hover:text-[#B4281E] transition-colors whitespace-nowrap shrink-0"
              >
                Chronicles
              </a>
              <a
                href="#quiz"
                className="hover:text-[#B4281E] transition-colors whitespace-nowrap shrink-0"
              >
                Scenario Quiz
              </a>
              <a
                href="#wisdom"
                className="hover:text-[#B4281E] transition-colors whitespace-nowrap shrink-0"
              >
                Wisdom
              </a>
              <a
                href="#ashram-code"
                className="hover:text-[#B4281E] transition-colors whitespace-nowrap shrink-0"
              >
                Ashram Code
              </a>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <a
                href={SITE_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#B4281E] text-[#FFFDF4] text-xs font-semibold hover:bg-[#8F1E16] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B4281E]"
              >
                <span>Ask on Instagram</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="md:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[#DFCEA2] bg-[#F5EAC6] text-[#1C1612] cursor-pointer"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <nav
              className="md:hidden border-t border-[#DFCEA2] bg-[#FFFDF4] px-4 py-3 flex items-center gap-5 overflow-x-auto text-sm font-medium text-[#54473A]"
              aria-label="Mobile navigation"
            >
              <a
                href="#chronicles"
                onClick={() => setMobileMenuOpen(false)}
                className="whitespace-nowrap hover:text-[#B4281E]"
              >
                Chronicles
              </a>
              <a
                href="#quiz"
                onClick={() => setMobileMenuOpen(false)}
                className="whitespace-nowrap hover:text-[#B4281E]"
              >
                Scenario Quiz
              </a>
              <a
                href="#wisdom"
                onClick={() => setMobileMenuOpen(false)}
                className="whitespace-nowrap hover:text-[#B4281E]"
              >
                Wisdom
              </a>
              <a
                href="#ashram-code"
                onClick={() => setMobileMenuOpen(false)}
                className="whitespace-nowrap hover:text-[#B4281E]"
              >
                Ashram Code
              </a>
            </nav>
          )}
        </header>

        <main id="top" className="max-w-6xl mx-auto px-4 sm:px-6">
          {/* Focused Editorial Hero */}
          <section className="pt-10 sm:pt-14 pb-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between py-2">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#B4281E] tracking-wide mb-4 tabular-nums">
                    {SITE_CONFIG.personaTitle} · @{SITE_CONFIG.handle} · {SITE_CONFIG.era}
                  </p>

                  <h1
                    className="font-display font-semibold tracking-tight text-[#1C1612] text-[clamp(2.25rem,4.3vw,3.55rem)] leading-[1.08] mb-4"
                    style={{ textWrap: 'balance' }}
                  >
                    The Hopeless Romantic Disguised as a Cynical Swamiji
                  </h1>

                  <p className="text-base sm:text-lg text-[#54473A] leading-relaxed max-w-xl mb-6">
                    {SITE_CONFIG.tagline}
                  </p>

                  <p className="text-xs text-[#695A4B] mb-8 tabular-nums">
                    {EPISODES.length} serialized chapters across 2 seasons
                    {completedIds.length > 0 ? ` · ${completedIds.length} completed` : ''}
                    {bookmarks.length > 0 ? ` · ${bookmarks.length} saved` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => selectEpisode(continueEpisode)}
                    className="min-h-[44px] px-6 py-2.5 rounded-lg bg-[#B4281E] text-[#FFFDF4] text-sm font-semibold hover:bg-[#8F1E16] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <span>
                      {continueProgress > 5 && !completedIds.includes(continueEpisode.id)
                        ? `Resume EP:${continueEpisode.number} (${continueProgress}%)`
                        : 'Start Chronological Binge (EP:1)'}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => selectEpisode(featuredEpisode)}
                    className="min-h-[44px] px-5 py-2.5 rounded-lg border border-[#D99B16] bg-[#F5B82E] text-sm font-semibold text-[#1C1612] hover:bg-[#E5A71D] transition-colors inline-flex items-center whitespace-nowrap cursor-pointer"
                  >
                    Read Fan Favorite: EP:{featuredEpisode.number}
                  </button>
                </div>
              </div>

              {/* Unobstructed Love Guru Portrait */}
              <div className="lg:col-span-5">
                <div className="relative w-full h-full min-h-[320px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-[#DFCEA2] bg-[#F2E5C6]">
                  {!heroPhotoFailed ? (
                    <img
                      src={LOVE_GURU_PHOTO_URL}
                      alt="Sri Sai'yaanandhaa Swamiji Avargal — Love Guru"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroPhotoFailed(true)}
                      className="w-full h-full object-cover object-[50%_20%] scale-[1.08]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                      <p className="font-display text-2xl font-semibold text-[#1C1612]">
                        {SITE_CONFIG.personaTitle}
                      </p>
                      <p className="text-xs font-mono text-[#B4281E] mt-2">
                        @{SITE_CONFIG.handle}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* The Chronicles: Recommended Season 2 Default + Cross-Season Search */}
          <section id="chronicles" className="scroll-mt-20 py-14 sm:py-16 border-t border-[#DFCEA2]">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B4281E] mb-2">
                  The Chronicles · Serialized Reading
                </p>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1C1612]">
                  {hasActiveSearch
                    ? 'Search Results'
                    : episodeFilter === 'season-2'
                    ? 'Season 2: The Office Crush Arc'
                    : episodeFilter === 'season-1'
                    ? 'Season 1: The Detached Guru'
                    : episodeFilter === 'saved'
                    ? 'Your Saved Reading List'
                    : 'All Chapters (Seasons 1 & 2)'}
                </h2>
                <p className="text-sm text-[#54473A] mt-1">
                  {hasActiveSearch
                    ? `Searching across all ${EPISODES.length} chapters.`
                    : episodeFilter === 'season-2'
                    ? 'Latest personal chapters—or switch tabs to start from Season 1 (EP:1).'
                    : 'Read in sequence, bookmark favorites, and play chapter mood audio inside.'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-[#695A4B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search episode, Tanglish, mood..."
                    aria-label="Search episodes"
                    className="w-full sm:w-64 min-h-[40px] pl-9 pr-3 py-2 rounded-lg border border-[#DFCEA2] bg-[#FFFDF4] text-sm text-[#1C1612] placeholder:text-[#786B5D] focus:outline-none focus:border-[#B4281E]"
                  />
                </div>

                <div
                  className="inline-flex items-center gap-1 p-1 bg-[#F5EAC6] border border-[#DFCEA2] rounded-lg overflow-x-auto"
                  role="tablist"
                  aria-label="Filter chronicles by season"
                >
                  {(
                    [
                      { id: 'season-2', label: `S2: Latest (${season2Count})` },
                      { id: 'season-1', label: `S1: Early (${season1Count})` },
                      { id: 'all', label: `All (${EPISODES.length})` },
                      { id: 'saved', label: `Saved (${bookmarks.length})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={!hasActiveSearch && episodeFilter === tab.id}
                      onClick={() => {
                        setSearchQuery('');
                        setEpisodeFilter(tab.id);
                      }}
                      className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        !hasActiveSearch && episodeFilter === tab.id
                          ? 'bg-[#F5B82E] text-[#1C1612]'
                          : 'text-[#54473A] hover:text-[#1C1612]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredEpisodes.length === 0 ? (
              <div className="rounded-xl border border-[#DFCEA2] bg-[#FFFDF4] p-10 text-center">
                <p className="font-display text-xl font-semibold text-[#1C1612] mb-2">
                  No matching chapters found
                </p>
                <p className="text-sm text-[#54473A] mb-5">
                  {episodeFilter === 'saved' && !hasActiveSearch
                    ? 'Tap Save on any episode card or inside the reader to bookmark it here.'
                    : 'Try another search term or view all chapters.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setEpisodeFilter('all');
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#B4281E] text-[#FFFDF4] text-xs font-semibold hover:bg-[#8F1E16] cursor-pointer"
                >
                  Show All {EPISODES.length} Chapters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredEpisodes.map((ep) => {
                    const readMin = estimateReadMinutes(ep.content);
                    const isSaved = bookmarks.includes(ep.id);
                    const isDone = completedIds.includes(ep.id);
                    const progress = progressMap[ep.id] ?? 0;

                    return (
                      <article
                        key={ep.id}
                        className="rounded-xl border border-[#DFCEA2] bg-[#FFFDF4] overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div>
                          <button
                            type="button"
                            onClick={() => selectEpisode(ep)}
                            className="w-full aspect-[4/3] block text-left cursor-pointer border-b border-[#E6D7AF]"
                            aria-label={`Read ${ep.title}`}
                          >
                            <EpisodeArtwork
                              mood={ep.mood}
                              season={ep.season}
                              number={ep.number}
                              title={ep.title}
                              tamilTag={ep.tamilTag}
                              bgmVibe={ep.bgmVibe}
                              compact
                              showTitle={false}
                            />
                          </button>

                          <div className="p-5">
                            <div className="flex items-center gap-2 text-xs text-[#695A4B] mb-2 tabular-nums">
                              <span>{ep.category}</span>
                              <span aria-hidden="true">·</span>
                              <span>{readMin} min read</span>
                              <span aria-hidden="true">·</span>
                              <span>{formatDisplayDate(ep.publishedAt)}</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => selectEpisode(ep)}
                              className="text-left group cursor-pointer"
                            >
                              <h3 className="font-display text-xl font-semibold tracking-tight text-[#1C1612] group-hover:text-[#B4281E] transition-colors">
                                {ep.title}
                              </h3>
                            </button>
                            <p className="text-sm font-medium text-[#3F342A] mt-1 mb-2.5">
                              {ep.subtitle}
                            </p>
                            <p className="text-sm text-[#54473A] leading-relaxed line-clamp-3">
                              {ep.excerpt}
                            </p>
                          </div>
                        </div>

                        <div className="px-5 py-3.5 border-t border-[#E6D7AF] bg-[#F5EAC6]/45 flex items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => selectEpisode(ep)}
                            className="text-xs font-semibold text-[#B4281E] hover:text-[#8F1E16] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <span>
                              {isDone
                                ? 'Read Again'
                                : progress > 5
                                ? `Resume (${progress}%)`
                                : 'Read Chapter'}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleBookmark(ep.id)}
                            className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                              isSaved
                                ? 'text-[#1C1612] bg-[#F5B82E]'
                                : 'text-[#54473A] hover:text-[#1C1612] hover:bg-[#EFE0B0]'
                            }`}
                            aria-pressed={isSaved}
                          >
                            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isSaved ? 'Saved' : 'Save'}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {!hasActiveSearch && episodeFilter === 'season-2' && (
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DFCEA2] bg-[#FFFDF4] px-5 py-4">
                    <p className="text-sm text-[#54473A]">
                      Want the origin story first? Season 1 covers Arranged Marriage Satire, Idhayam Murali, and EP:5.
                    </p>
                    <button
                      type="button"
                      onClick={() => setEpisodeFilter('season-1')}
                      className="min-h-[38px] px-4 py-1.5 rounded-lg border border-[#D99B16] bg-[#F5B82E] text-xs font-semibold text-[#1C1612] hover:bg-[#E5A71D] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>Browse Season 1 ({season1Count} Chapters)</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Interactive Scenario Quiz */}
          <section id="quiz" className="scroll-mt-20 py-14 sm:py-16 border-t border-[#DFCEA2]">
            <GuruWidgets onOpenEpisode={selectEpisode} />
          </section>

          {/* Chapter Mood Audio & Swamiji Wisdom */}
          <section id="wisdom" className="scroll-mt-20 py-14 sm:py-16 border-t border-[#DFCEA2]">
            <div className="mb-8">
              <MoodAudioBar />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B45309] mb-2">
                  Swamiji Gospels · Daily Pull
                </p>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1C1612] mb-3">
                  Quick Clarity Checks
                </h2>
                <p className="text-sm sm:text-base text-[#54473A] leading-relaxed mb-6">
                  Short, copyable relationship reminders straight from Swamiji’s chapters—tap any chapter tag to read the full story.
                </p>

                <div className="rounded-xl border border-[#DFCEA2] bg-[#FFFDF4] p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <p className="font-mono text-xs font-semibold text-[#B4281E]">
                      {spotlightWisdom.mood} · {spotlightWisdom.context}
                    </p>
                    {spotlightEpisode && (
                      <button
                        type="button"
                        onClick={() => selectEpisode(spotlightEpisode)}
                        className="text-xs font-semibold text-[#1C1612] hover:text-[#B4281E] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Read EP:{spotlightEpisode.number}</span>
                      </button>
                    )}
                  </div>
                  <blockquote className="font-display text-xl sm:text-2xl text-[#1C1612] leading-snug mb-6">
                    “{spotlightWisdom.quote}”
                  </blockquote>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6D7AF]">
                    <button
                      type="button"
                      onClick={() => setFeaturedWisdomIdx((i) => i + 1)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#F5EAC6] border border-[#DFCEA2] hover:bg-[#EFE0B0] text-xs font-semibold text-[#1C1612] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Draw Another</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyWisdom(spotlightWisdom)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#B4281E] hover:bg-[#8F1E16] text-xs font-semibold text-[#FFFDF4] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {wisdomCopyState?.id === spotlightWisdom.id &&
                      wisdomCopyState.status === 'copied' ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copied Quote</span>
                        </>
                      ) : wisdomCopyState?.id === spotlightWisdom.id &&
                        wisdomCopyState.status === 'error' ? (
                        <>
                          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy Failed</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy Quote</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div
                  className="inline-flex items-center gap-1 p-1 bg-[#F5EAC6] border border-[#DFCEA2] rounded-lg mb-5 overflow-x-auto max-w-full"
                  role="tablist"
                  aria-label="Filter wisdom by mood"
                >
                  {(
                    [
                      'All',
                      'Consent & Respect',
                      'Single Swag',
                      'Boundaries',
                      'Hopeless Romantic',
                    ] as const
                  ).map((mood) => (
                    <button
                      key={mood}
                      type="button"
                      role="tab"
                      aria-selected={wisdomMood === mood}
                      onClick={() => setWisdomMood(mood)}
                      className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        wisdomMood === mood
                          ? 'bg-[#F5B82E] text-[#1C1612]'
                          : 'text-[#54473A] hover:text-[#1C1612]'
                      }`}
                    >
                      {mood}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredWisdom.map((item) => {
                    const isSaved = savedWisdomIds.includes(item.id);
                    const linkedEp = findEpisodeByRef(item.episodeRef);
                    const copyStateForCard =
                      wisdomCopyState?.id === item.id ? wisdomCopyState.status : null;

                    return (
                      <article
                        key={item.id}
                        className="rounded-xl border border-[#DFCEA2] bg-[#FFFDF4] p-5 flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-[#695A4B] mb-2">
                            <span className="truncate">
                              {item.mood} · {item.context}
                            </span>
                            {linkedEp && (
                              <button
                                type="button"
                                onClick={() => selectEpisode(linkedEp)}
                                className="font-mono font-semibold text-[#B4281E] hover:text-[#8F1E16] whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                EP:{linkedEp.number}
                              </button>
                            )}
                          </div>
                          <p className="font-display text-lg text-[#1C1612] leading-snug">
                            “{item.quote}”
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E6D7AF] text-xs">
                          <button
                            type="button"
                            onClick={() => toggleSaveWisdom(item.id)}
                            className={`font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              isSaved ? 'text-[#B4281E]' : 'text-[#54473A] hover:text-[#1C1612]'
                            }`}
                          >
                            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isSaved ? 'Saved' : 'Save'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyWisdom(item)}
                            className="font-semibold text-[#54473A] hover:text-[#1C1612] inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copyStateForCard === 'copied' ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                                <span>Copied</span>
                              </>
                            ) : copyStateForCard === 'error' ? (
                              <>
                                <AlertCircle className="w-3.5 h-3.5 text-[#B4281E]" aria-hidden="true" />
                                <span>Copy failed</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Ashram Code & Direct Instagram Connection */}
          <section id="ashram-code" className="scroll-mt-20 py-14 sm:py-16 border-t border-[#DFCEA2]">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div className="max-w-2xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B45309] mb-2">
                  The Digital Ashram · Six Pillars
                </p>
                <h2
                  className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1612]"
                  style={{ textWrap: 'balance' }}
                >
                  Leaving ego out of love
                </h2>
                <p className="text-sm sm:text-base text-[#54473A] mt-2 leading-relaxed">
                  A calm storytelling archive for bingeing every chapter in peace. Want to share a dilemma or connect directly with the Guru? Message on Instagram.
                </p>
              </div>

              <a
                href={SITE_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#B4281E] text-[#FFFDF4] text-xs font-semibold hover:bg-[#8F1E16] transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start cursor-pointer"
              >
                <span>Connect via @{SITE_CONFIG.handle}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {PERSONA_PILLARS.map((pillar) => (
                <div
                  key={pillar.num}
                  className="rounded-xl border border-[#DFCEA2] bg-[#FFFDF4] p-6"
                >
                  <p className="font-mono text-xs font-semibold text-[#B4281E] mb-2 tabular-nums">
                    {pillar.num}.
                  </p>
                  <h3 className="font-display text-lg font-semibold text-[#1C1612] mb-2">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#54473A] leading-relaxed">{pillar.body}</p>
                </div>
              ))}
            </div>
          </section>
        </main>

        <footer className="border-t border-[#DFCEA2] bg-[#F5EAC6] py-10 mt-6">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#54473A]">
            <div>
              <p className="font-display text-base font-semibold text-[#1C1612]">
                Love Guru · {SITE_CONFIG.personaTitle}
              </p>
              <p className="mt-1">
                @{SITE_CONFIG.handle} ({SITE_CONFIG.era}) — ID thaan fake-uh, aalu pakka original-uh.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 font-medium">
              <a href="#chronicles" className="hover:text-[#B4281E]">
                Chronicles
              </a>
              <a href="#quiz" className="hover:text-[#B4281E]">
                Scenario Quiz
              </a>
              <a href="#wisdom" className="hover:text-[#B4281E]">
                Wisdom
              </a>
              <a href="#ashram-code" className="hover:text-[#B4281E]">
                Ashram Code
              </a>
              <a
                href={SITE_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#B4281E] font-semibold hover:underline"
              >
                Instagram
              </a>
            </div>
          </div>
        </footer>

        <EpisodeReaderModal
          episode={activeEpisode}
          prevEpisode={readerNeighbors.prev}
          nextEpisode={readerNeighbors.next}
          isBookmarked={activeEpisode ? bookmarks.includes(activeEpisode.id) : false}
          isCompleted={activeEpisode ? completedIds.includes(activeEpisode.id) : false}
          initialProgress={activeEpisode ? progressMap[activeEpisode.id] ?? 0 : 0}
          onClose={() => selectEpisode(null)}
          onToggleBookmark={toggleBookmark}
          onMarkCompleted={markCompleted}
          onSelectEpisode={(ep) => selectEpisode(ep)}
          onProgressChange={handleProgressChange}
        />
      </div>
    </MoodAudioProvider>
  );
}

export default App;
