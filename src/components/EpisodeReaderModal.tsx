import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Languages,
  Share2,
  Type,
  X,
} from 'lucide-react';
import {
  Episode,
  estimateReadMinutes,
  formatDisplayDate,
  SITE_CONFIG,
} from '../data/loveGuruData';
import { copyTextSafely } from '../utils/clipboard';
import { EpisodeArtwork } from './EpisodeArtwork';
import { MoodAudioBar, useMoodAudio } from './MoodAudioBar';
import { SwamijiMascot } from './SwamijiMascot';

interface EpisodeReaderModalProps {
  episode: Episode | null;
  prevEpisode: Episode | null;
  nextEpisode: Episode | null;
  isBookmarked: boolean;
  isCompleted: boolean;
  initialProgress?: number;
  onClose: () => void;
  onToggleBookmark: (id: string) => void;
  onMarkCompleted: (id: string) => void;
  onSelectEpisode: (episode: Episode) => void;
  onProgressChange: (id: string, progress: number) => void;
}

export const EpisodeReaderModal: React.FC<EpisodeReaderModalProps> = ({
  episode,
  prevEpisode,
  nextEpisode,
  isBookmarked,
  isCompleted,
  initialProgress = 0,
  onClose,
  onToggleBookmark,
  onMarkCompleted,
  onSelectEpisode,
  onProgressChange,
}) => {
  const { stopPlayback } = useMoodAudio();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [largeText, setLargeText] = useState(false);
  const [showTanglish, setShowTanglish] = useState(true);
  const [linkStatus, setLinkStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [quoteStatus, setQuoteStatus] = useState<{
    idx: number;
    state: 'copied' | 'error';
  } | null>(null);

  const handleClose = () => {
    stopPlayback();
    onClose();
  };

  useEffect(() => {
    if (!episode) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [episode !== null, onClose, stopPlayback]);

  useEffect(() => {
    if (!episode) return;
    setLinkStatus('idle');
    setQuoteStatus(null);

    const rafId = window.requestAnimationFrame(() => {
      const el = scrollContainerRef.current;
      if (!el) return;
      const maxScroll = el.scrollHeight - el.clientHeight;
      if (maxScroll <= 40) {
        // Short chapter fits comfortably in view; show full bar without auto-completing unread
        setScrollProgress(1);
        el.scrollTop = 0;
        return;
      }

      const clampedSaved = Math.min(99, Math.max(0, initialProgress));
      const targetScroll = clampedSaved > 5 ? (clampedSaved / 100) * maxScroll : 0;
      el.scrollTop = targetScroll;
      setScrollProgress(targetScroll / maxScroll);
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [episode?.id]);

  if (!episode) return null;

  const readMinutes = estimateReadMinutes(episode.content);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 40) {
      setScrollProgress(1);
      return;
    }
    const ratio = Math.min(1, Math.max(0, el.scrollTop / maxScroll));
    setScrollProgress(ratio);
    const percent = Math.round(ratio * 100);
    onProgressChange(episode.id, percent);
    if (percent >= 88 && !isCompleted) {
      onMarkCompleted(episode.id);
    }
  };

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?ep=${encodeURIComponent(episode.slug)}`;
    const ok = await copyTextSafely(shareUrl);
    setLinkStatus(ok ? 'copied' : 'error');
    window.setTimeout(() => setLinkStatus('idle'), 2400);
  };

  const handleCopyQuote = async (quoteText: string, idx: number) => {
    const formatted = `"${quoteText}" — Sri Sai'yaanandhaa Swamiji (${episode.title})`;
    const ok = await copyTextSafely(formatted);
    setQuoteStatus({ idx, state: ok ? 'copied' : 'error' });
    window.setTimeout(() => setQuoteStatus(null), 2400);
  };

  const handleAdvanceChapter = (target: Episode) => {
    if (!isCompleted) {
      onMarkCompleted(episode.id);
    }
    onSelectEpisode(target);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1612]/60 backdrop-blur-sm flex justify-center items-stretch sm:p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative w-full max-w-3xl bg-[#FBF4DC] text-[#1C1612] sm:rounded-2xl border border-[#DFCEA2] shadow-2xl flex flex-col overflow-hidden">
        {/* Top Utility Bar */}
        <div className="shrink-0 bg-[#FFFDF4] border-b border-[#DFCEA2] px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-[#54473A] min-w-0">
            <span className="font-mono tabular-nums font-semibold text-[#B4281E] whitespace-nowrap">
              S{episode.season} · EP:{episode.number}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="truncate hidden sm:inline">{episode.category}</span>
            <span aria-hidden="true" className="hidden md:inline">
              ·
            </span>
            <span className="hidden md:inline whitespace-nowrap tabular-nums">
              {readMinutes} min read
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                largeText
                  ? 'bg-[#1C1612] text-[#FBF4DC] border-[#1C1612]'
                  : 'bg-[#F5EAC6] text-[#1C1612] border-[#DFCEA2] hover:bg-[#EFE0B0]'
              }`}
              aria-pressed={largeText}
              aria-label="Toggle large text size"
            >
              <Type className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{largeText ? 'Large Text' : 'Text'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(episode.id)}
              className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                isBookmarked
                  ? 'bg-[#F5B82E] text-[#1C1612] border-[#D99B16]'
                  : 'bg-[#F5EAC6] text-[#1C1612] border-[#DFCEA2] hover:bg-[#EFE0B0]'
              }`}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? 'Remove episode bookmark' : 'Save episode'}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isBookmarked ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#DFCEA2] bg-[#F5EAC6] text-[#1C1612] hover:bg-[#EFE0B0] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              aria-label="Copy shareable episode link"
            >
              {linkStatus === 'copied' ? (
                <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
              ) : linkStatus === 'error' ? (
                <AlertCircle className="w-3.5 h-3.5 text-[#B4281E]" aria-hidden="true" />
              ) : (
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {linkStatus === 'copied'
                  ? 'Copied'
                  : linkStatus === 'error'
                  ? 'Copy failed'
                  : 'Share'}
              </span>
            </button>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={handleClose}
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#DFCEA2] bg-[#FFFDF4] text-[#1C1612] hover:bg-[#F5EAC6] transition-colors cursor-pointer"
              aria-label="Close episode reader"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Reading Progress Bar */}
        <div className="h-[3px] w-full bg-[#EFE0B0] shrink-0 overflow-hidden">
          <div
            className="h-full w-full bg-[#B4281E] origin-left transition-transform duration-150 ease-out"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>

        {/* Scrollable Story Body */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-5 sm:px-10 py-8 sm:py-10"
        >
          <article className="mx-auto max-w-[65ch]">
            <header className="mb-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#54473A]">
                  <span>{formatDisplayDate(episode.publishedAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{episode.tags.join(' · ')}</span>
                </div>
                <SwamijiMascot mood={episode.mood} size="sm" showCaption />
              </div>

              <h2
                id="reader-title"
                className="font-display font-semibold tracking-tight text-[#1C1612] text-3xl sm:text-4xl leading-[1.12] mb-2"
                style={{ textWrap: 'balance' }}
              >
                {episode.title}
              </h2>
              <p className="text-base sm:text-lg text-[#54473A] leading-relaxed">
                {episode.subtitle}
              </p>
            </header>

            <div className="h-24 sm:h-28 w-full rounded-xl overflow-hidden border border-[#DFCEA2] mb-6">
              <EpisodeArtwork
                mood={episode.mood}
                season={episode.season}
                number={episode.number}
                title={episode.title}
                tamilTag={episode.tamilTag}
                bgmVibe={episode.bgmVibe}
                compact
                showTitle={false}
              />
            </div>

            <div className="mb-6">
              <MoodAudioBar
                activeTrackTitle={episode.bgmTitle}
                activeAudioSrc={episode.audioSrc}
              />
            </div>

            {episode.tanglishNotes.length > 0 && (
              <div className="mb-8 rounded-xl border border-[#DFCEA2] bg-[#FFFDF4] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1612]">
                    <Languages className="w-4 h-4 text-[#B4281E]" aria-hidden="true" />
                    <span>Tanglish &amp; Kollywood Context</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTanglish((v) => !v)}
                    className="min-h-[32px] px-2.5 text-xs font-semibold text-[#B4281E] hover:text-[#8F1E16] cursor-pointer"
                  >
                    {showTanglish ? 'Hide' : 'Show'}
                  </button>
                </div>
                {showTanglish && (
                  <dl className="mt-3 space-y-2 border-t border-[#E6D7AF] pt-3">
                    {episode.tanglishNotes.map((note) => (
                      <div key={note.term} className="text-sm leading-relaxed">
                        <dt className="inline font-semibold text-[#B4281E]">{note.term}: </dt>
                        <dd className="inline text-[#3F342A]">{note.meaning}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            )}

            <div
              className={`space-y-5 text-[#2B221B] tracking-[0.005em] ${
                largeText ? 'text-[19px] leading-[1.85]' : 'text-[16px] leading-[1.74]'
              }`}
            >
              {episode.content.map((block, index) => {
                if (block.type === 'heading') {
                  return (
                    <h3
                      key={index}
                      className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#1C1612] pt-4"
                    >
                      {block.text}
                    </h3>
                  );
                }

                if (block.type === 'quote') {
                  const statusForThisQuote =
                    quoteStatus && quoteStatus.idx === index ? quoteStatus.state : null;

                  return (
                    <figure
                      key={index}
                      className="my-6 rounded-xl border border-[#DFCEA2] bg-[#FFFDF4] p-5 sm:p-6"
                    >
                      <blockquote className="font-display italic text-lg sm:text-xl text-[#1C1612] leading-snug">
                        “{block.text}”
                      </blockquote>
                      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-4 text-xs text-[#54473A]">
                        <span>Swamiji Gospel · {episode.bgmTitle}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyQuote(block.text, index)}
                          className="inline-flex items-center gap-1.5 font-semibold text-[#B4281E] hover:text-[#8F1E16] transition-colors cursor-pointer"
                        >
                          {statusForThisQuote === 'copied' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                              <span>Copied quote</span>
                            </>
                          ) : statusForThisQuote === 'error' ? (
                            <>
                              <AlertCircle className="w-3.5 h-3.5 text-[#B4281E]" aria-hidden="true" />
                              <span>Clipboard unavailable</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Copy quote</span>
                            </>
                          )}
                        </button>
                      </figcaption>
                    </figure>
                  );
                }

                return <p key={index}>{block.text}</p>;
              })}
            </div>

            {/* Chronological Binge Navigation & Instagram Connect */}
            <footer className="mt-10 pt-8 border-t border-[#DFCEA2] space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="text-sm text-[#54473A]">
                  {isCompleted ? (
                    <span className="font-semibold text-[#B4281E]">
                      Chapter marked as read in your local binge list
                    </span>
                  ) : (
                    <span>Finished this chapter?</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={SITE_CONFIG.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#DFCEA2] bg-[#FFFDF4] text-xs font-semibold text-[#1C1612] hover:bg-[#F5EAC6] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span>Message @{SITE_CONFIG.handle}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onMarkCompleted(episode.id)}
                    className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isCompleted
                        ? 'bg-[#F5B82E] text-[#1C1612] border border-[#D99B16]'
                        : 'bg-[#B4281E] text-[#FFFDF4] hover:bg-[#8F1E16]'
                    }`}
                  >
                    {isCompleted ? 'Completed' : 'Mark as Read'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {prevEpisode ? (
                  <button
                    type="button"
                    onClick={() => onSelectEpisode(prevEpisode)}
                    className="rounded-xl border border-[#DFCEA2] bg-[#FFFDF4] hover:border-[#B4281E] p-4 text-left transition-colors cursor-pointer flex items-center gap-3"
                  >
                    <ChevronLeft className="w-4 h-4 text-[#54473A] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-[#695A4B] uppercase tabular-nums">
                        Previous · EP:{prevEpisode.number}
                      </p>
                      <p className="font-display text-base font-semibold text-[#1C1612] truncate mt-0.5">
                        {prevEpisode.title}
                      </p>
                    </div>
                  </button>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {nextEpisode && (
                  <button
                    type="button"
                    onClick={() => handleAdvanceChapter(nextEpisode)}
                    className="rounded-xl border border-[#D99B16] bg-[#F5EAC6] hover:bg-[#EFE0B0] p-4 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-[#B4281E] uppercase font-semibold tabular-nums">
                        Next Chapter · EP:{nextEpisode.number}
                      </p>
                      <p className="font-display text-base font-semibold text-[#1C1612] truncate mt-0.5">
                        {nextEpisode.title}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#B4281E] shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
};
