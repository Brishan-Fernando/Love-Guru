import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronLeft,
  Copy,
  RotateCcw,
} from 'lucide-react';
import { Episode, EPISODES, SITE_CONFIG } from '../data/loveGuruData';
import { copyTextSafely } from '../utils/clipboard';
import { SwamijiMascot } from './SwamijiMascot';

interface GuruWidgetsProps {
  onOpenEpisode: (episode: Episode) => void;
}

interface QuizQuestion {
  id: string;
  prompt: string;
  context: string;
  options: {
    label: string;
    points: number;
  }[];
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'active-status',
    prompt: 'It is 12:30 AM and you see their "Active Now" status after they smiled near the pantry.',
    context: 'Scene 1 · Midnight Overthinking',
    options: [
      { label: 'Replay their 2-second smile 40 times and write a mental wedding script.', points: 3 },
      { label: 'Type a playful hello, backspace three times, and over-edit the punctuation.', points: 2 },
      { label: 'Go to sleep. If it is real, we talk properly tomorrow morning.', points: 0 },
    ],
  },
  {
    id: 'ex-boundary',
    prompt: 'Your ex texts "Hey buddy, hope we can still be best friends" two weeks after the breakup.',
    context: 'Scene 2 · Boundary Audit',
    options: [
      { label: 'Reply instantly at 2x speed hoping the friend lane turns back into romance.', points: 3 },
      { label: 'Act casual and pretend nothing happened so I look unbothered.', points: 2 },
      { label: 'Politely say I need clear space to heal—Lover-ah Friend-ah paakkadha.', points: 0 },
    ],
  },
  {
    id: 'lyric-inflation',
    prompt: 'Someone who ignored your texts for 4 days suddenly sends poetic Kollywood-level compliments.',
    context: 'Scene 3 · Lyric Trap Check',
    options: [
      { label: 'Forget the 4 days completely—clearly I am the main character now!', points: 3 },
      { label: 'Melt slightly, then vent to three friends decoding what they meant.', points: 2 },
      { label: 'Ignore the violins and judge how consistent they actually show up.', points: 0 },
    ],
  },
  {
    id: 'rejection-dignity',
    prompt: 'You confess honestly, and they politely say "I do not feel the same way."',
    context: 'Scene 4 · Consent & Exit',
    options: [
      { label: 'Post passive-aggressive sad reels on Close Friends for six weeks.', points: 3 },
      { label: 'Avoid every corridor they walk through and make work super awkward.', points: 2 },
      { label: 'Respect their decision calmly—expressing was my right, deciding is theirs.', points: 0 },
    ],
  },
  {
    id: 'valentine-peace',
    prompt: 'February 14th arrives and you are single while your feed fills with overpriced bouquets.',
    context: 'Scene 5 · Single Swag Check',
    options: [
      { label: 'Spiral about why nobody matches my bio and rush into a situationship.', points: 3 },
      { label: 'Roast couples on Instagram while secretly checking who liked my story.', points: 2 },
      { label: 'Order hot bajji, celebrate selavu micham, and enjoy uninterrupted sleep.', points: 0 },
    ],
  },
];

function getQuizResult(totalScore: number) {
  if (totalScore >= 11) {
    return {
      mood: 'romantic' as const,
      archetype: 'Peak Idhayam Murali',
      subtitle: 'High Delulu Screenplay Alert',
      diagnosis:
        'You are directing five-season Kollywood dramas inside your skull over tiny elevator smiles. Step out of the mental montage, talk plainly with respect, and stop losing sleep over dry texts.',
      recommendedSlug: 'one-side-lovers-idhayam-murali',
    };
  }
  if (totalScore >= 6) {
    return {
      mood: 'protective' as const,
      archetype: 'Corridor Overthinker',
      subtitle: 'Good Heart, Shaky Boundaries',
      diagnosis:
        'Your intentions are clean, but you hesitate too long between "just friends" and saying what you mean. Clarify your lane and trust calm reality over mixed signals.',
      recommendedSlug: 'ep-xi-comeback-and-boundaries',
    };
  }
  if (totalScore >= 3) {
    return {
      mood: 'bittersweet' as const,
      archetype: '21G Bus Philosopher',
      subtitle: 'Recovering Hopeless Romantic',
      diagnosis:
        'You still notice the small "Bye" at the office door, yet you know better than to chase clout or ruin anyone’s peace. Respectful, self-aware, and learning fast.',
      recommendedSlug: 'oru-thalai-raagam-validation',
    };
  }
  return {
    mood: 'swag' as const,
    archetype: 'Dei HERO THAN DA',
    subtitle: 'Swamiji Certified Boundary Boss',
    diagnosis:
      'Zero ego, total consent clarity, and peak selavu micham energy. Whether someone says yes or politely passes, your dignity stays 100% intact.',
    recommendedSlug: 'valentines-day-special-selavu-micham',
  };
}

export const GuruWidgets: React.FC<GuruWidgetsProps> = ({ onOpenEpisode }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showResult, setShowResult] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const currentQuestion = QUIZ_QUESTIONS[stepIdx];
  const answeredCount = Object.keys(answers).length;

  const result = useMemo(() => {
    const score = Object.values(answers).reduce((sum, n) => sum + n, 0);
    return getQuizResult(score);
  }, [answers]);

  const recommendedEpisode = useMemo(
    () => EPISODES.find((ep) => ep.slug === result.recommendedSlug) ?? EPISODES[0],
    [result.recommendedSlug]
  );

  const handleSelectOption = (questionId: string, optionIdx: number, points: number) => {
    const updated = { ...answers, [questionId]: points };
    setAnswers(updated);
    setCopyState('idle');

    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }

    const currentStep = stepIdx;
    // Store option pick cleanly and auto-advance through the 5 scenes
    if (currentStep < QUIZ_QUESTIONS.length - 1) {
      advanceTimerRef.current = window.setTimeout(() => {
        setStepIdx(Math.min(QUIZ_QUESTIONS.length - 1, currentStep + 1));
        advanceTimerRef.current = null;
      }, 140);
    } else if (Object.keys(updated).length === QUIZ_QUESTIONS.length) {
      advanceTimerRef.current = window.setTimeout(() => {
        setShowResult(true);
        advanceTimerRef.current = null;
      }, 160);
    }
    void optionIdx;
  };

  const handleReset = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setAnswers({});
    setStepIdx(0);
    setShowResult(false);
    setCopyState('idle');
  };

  const handleCopyVerdict = async () => {
    const summary = `My Love Guru Quiz Verdict: ${result.archetype} (${result.subtitle}) — Recommended: ${recommendedEpisode.title} (@${SITE_CONFIG.handle})`;
    const ok = await copyTextSafely(summary);
    setCopyState(ok ? 'copied' : 'error');
    window.setTimeout(() => setCopyState('idle'), 2400);
  };

  return (
    <div className="rounded-xl border border-[#DFCEA2] bg-[#FFFDF4] p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-[#B4281E] font-semibold">
            Interactive Quiz · 5 Kollywood Scenarios
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1C1612] mt-1">
            Are You Idhayam Murali or Hero Material?
          </h3>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#DFCEA2] bg-[#F5EAC6] text-xs font-semibold text-[#54473A] hover:text-[#1C1612] hover:bg-[#EFE0B0] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Restart Quiz</span>
        </button>
      </div>

      {!showResult ? (
        <div className="space-y-5">
          {/* Clean progress track */}
          <div className="flex items-center justify-between gap-4 text-xs text-[#695A4B] font-mono tabular-nums">
            <span>{currentQuestion.context}</span>
            <span>
              Question {stepIdx + 1} of {QUIZ_QUESTIONS.length}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#F5EAC6] overflow-hidden">
            <div
              className="h-full bg-[#B4281E] transition-all duration-200"
              style={{ width: `${((stepIdx + 1) / QUIZ_QUESTIONS.length) * 100}%` }}
            />
          </div>

          <p className="font-display text-xl sm:text-2xl text-[#1C1612] leading-snug pt-1">
            {currentQuestion.prompt}
          </p>

          <div className="grid grid-cols-1 gap-2.5">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = answers[currentQuestion.id] === opt.points;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => handleSelectOption(currentQuestion.id, idx, opt.points)}
                  aria-pressed={isSelected}
                  className={`text-left px-4 py-3.5 rounded-xl border text-sm transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#B4281E] bg-[#F5EAC6] text-[#1C1612] font-semibold'
                      : 'border-[#DFCEA2] bg-[#FBF4DC] text-[#3F342A] hover:bg-[#F5EAC6]/80 hover:text-[#1C1612]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#DFCEA2] bg-[#FBF4DC] text-xs font-semibold text-[#54473A] hover:text-[#1C1612] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Previous</span>
            </button>

            {answeredCount === QUIZ_QUESTIONS.length && (
              <button
                type="button"
                onClick={() => setShowResult(true)}
                className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#B4281E] text-[#FFFDF4] text-xs font-semibold hover:bg-[#8F1E16] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>See My Verdict</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E3D1A0] bg-[#F5EAC6] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <SwamijiMascot mood={result.mood} size="lg" />
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B4281E]">
                {result.subtitle}
              </p>
              <h4 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1612] mt-0.5">
                {result.archetype}
              </h4>
              <p className="text-sm text-[#3F342A] leading-relaxed mt-2">
                {result.diagnosis}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 pt-4 border-t border-[#DFCEA2]">
            <button
              type="button"
              onClick={() => onOpenEpisode(recommendedEpisode)}
              className="w-full sm:w-auto max-w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#B4281E] text-[#FFFDF4] text-xs font-semibold hover:bg-[#8F1E16] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="truncate min-w-0">Read Match: {recommendedEpisode.title}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleCopyVerdict}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-lg border border-[#DFCEA2] bg-[#FFFDF4] text-xs font-semibold text-[#1C1612] hover:bg-[#FBF4DC] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              {copyState === 'copied' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                  <span>Result Copied</span>
                </>
              ) : copyState === 'error' ? (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-[#B4281E]" aria-hidden="true" />
                  <span>Clipboard Unavailable</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Verdict to Share</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
