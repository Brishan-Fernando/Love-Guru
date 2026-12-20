import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronLeft,
  Copy,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { Episode, EPISODES, SITE_CONFIG } from '../data/loveGuruData';
import { copyTextSafely } from '../utils/clipboard';
import { SwamijiMascot } from './SwamijiMascot';

interface GuruWidgetsProps {
  onOpenEpisode: (episode: Episode) => void;
}

type AxisKey = 'delulu' | 'boundaries' | 'swag' | 'ethics';

interface QuizOption {
  label: string;
  points: number;
  axis: AxisKey;
  guruNote: string;
}

interface QuizQuestion {
  id: string;
  prompt: string;
  context: string;
  episodeSlug: string;
  options: QuizOption[];
}

interface AnswerRecord {
  optionIdx: number;
  points: number;
  axis: AxisKey;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'active-status',
    prompt: 'It is 12:30 AM and you see their "Active Now" status after they smiled near the pantry.',
    context: 'Scene 1 · Midnight Overthinking',
    episodeSlug: 'one-side-lovers-idhayam-murali',
    options: [
      {
        label: 'Replay their 2-second smile 40 times and write a mental wedding script.',
        points: 3,
        axis: 'delulu',
        guruNote: 'Classic Idhayam Murali directorial overreach.',
      },
      {
        label: 'Type a playful hello, backspace three times, and over-edit the punctuation.',
        points: 2,
        axis: 'delulu',
        guruNote: 'Drafting a thesis for a one-word greeting.',
      },
      {
        label: 'Go to sleep. If it is real, we talk properly tomorrow morning.',
        points: 0,
        axis: 'swag',
        guruNote: 'Unbothered REM-cycle discipline.',
      },
    ],
  },
  {
    id: 'ex-boundary',
    prompt: 'Your ex texts "Hey buddy, hope we can still be best friends" two weeks after the breakup.',
    context: 'Scene 2 · Boundary Audit',
    episodeSlug: 'ep-xi-comeback-and-boundaries',
    options: [
      {
        label: 'Reply instantly at 2x speed hoping the friend lane turns back into romance.',
        points: 3,
        axis: 'boundaries',
        guruNote: 'Mixing the seating chart invites re-heartbreak.',
      },
      {
        label: 'Act casual and pretend nothing happened so I look unbothered.',
        points: 2,
        axis: 'boundaries',
        guruNote: 'Performative detachment still keeps you on standby.',
      },
      {
        label: 'Politely say I need clear space to heal—Lover-ah Friend-ah paakkadha.',
        points: 0,
        axis: 'boundaries',
        guruNote: 'Clean lane discipline.',
      },
    ],
  },
  {
    id: 'lyric-inflation',
    prompt: 'Someone who ignored your texts for 4 days suddenly sends poetic Kollywood-level compliments.',
    context: 'Scene 3 · Lyric Trap Check',
    episodeSlug: 'chinna-advice-lyric-trap',
    options: [
      {
        label: 'Forget the 4 days completely—clearly I am the main character now!',
        points: 3,
        axis: 'delulu',
        guruNote: 'Background violins do not replace consistency.',
      },
      {
        label: 'Melt slightly, then vent to three friends decoding what they meant.',
        points: 2,
        axis: 'delulu',
        guruNote: 'Auditing lyrics instead of attendance.',
      },
      {
        label: 'Ignore the violins and judge how consistent they actually show up.',
        points: 0,
        axis: 'swag',
        guruNote: 'Background-score immune.',
      },
    ],
  },
  {
    id: 'private-trust',
    prompt: 'A friend asks for private details or screenshots after your relationship or crush phase ends.',
    context: 'Scene 4 · Vault & Dignity Check',
    episodeSlug: 'the-art-of-letting-go',
    options: [
      {
        label: 'Share half the story for clout as long as I blur the names.',
        points: 3,
        axis: 'ethics',
        guruNote: 'Clout-chasing breaks trust even with censored names.',
      },
      {
        label: 'Drop a vague "if you only knew" hint on stories without naming them.',
        points: 2,
        axis: 'ethics',
        guruNote: 'Subtle shade still compromises dignity.',
      },
      {
        label: 'Shut it down immediately—private trust stays locked even after goodbye.',
        points: 0,
        axis: 'ethics',
        guruNote: 'Non-negotiable Swamiji code.',
      },
    ],
  },
  {
    id: 'rejection-dignity',
    prompt: 'You confess honestly, and they politely say "I do not feel the same way."',
    context: 'Scene 5 · Consent & Exit',
    episodeSlug: 'oru-thalai-raagam-validation',
    options: [
      {
        label: 'Post passive-aggressive sad reels on Close Friends for six weeks.',
        points: 3,
        axis: 'boundaries',
        guruNote: 'Turning a no into a public courtroom.',
      },
      {
        label: 'Avoid every corridor they walk through and make work super awkward.',
        points: 2,
        axis: 'delulu',
        guruNote: 'Over-indexing on one polite "Bye."',
      },
      {
        label: 'Respect their decision calmly—expressing was my right, deciding is theirs.',
        points: 0,
        axis: 'swag',
        guruNote: 'Graceful exit with zero ego tax.',
      },
    ],
  },
  {
    id: 'valentine-peace',
    prompt: 'February 14th arrives and you are single while your feed fills with overpriced bouquets.',
    context: 'Scene 6 · Selavu Micham Check',
    episodeSlug: 'valentines-day-special-selavu-micham',
    options: [
      {
        label: 'Spiral about why nobody matches my bio and rush into a situationship.',
        points: 3,
        axis: 'swag',
        guruNote: 'Panic-dating costs more than roses.',
      },
      {
        label: 'Roast couples on Instagram while secretly checking who liked my story.',
        points: 2,
        axis: 'swag',
        guruNote: 'Peak Swamiji hypocrisy—still watching the feed.',
      },
      {
        label: 'Order hot bajji, celebrate selavu micham, and enjoy uninterrupted sleep.',
        points: 0,
        axis: 'swag',
        guruNote: 'High-yield peace.',
      },
    ],
  },
];

const MAX_SCORE = QUIZ_QUESTIONS.length * 3;

function evaluateGuruQuiz(answers: Record<string, AnswerRecord>) {
  const values = Object.values(answers);
  const totalScore = values.reduce((sum, item) => sum + item.points, 0);

  const axisTotals: Record<AxisKey, number> = {
    delulu: 0,
    boundaries: 0,
    swag: 0,
    ethics: 0,
  };
  for (const item of values) {
    axisTotals[item.axis] += item.points;
  }

  // Detect the Guru's signature contradiction: clean ethics/swag on paper, high delulu/boundary leak
  const hasContradiction =
    axisTotals.ethics === 0 && (axisTotals.delulu >= 4 || axisTotals.boundaries >= 4);

  const dominantAxis = (Object.entries(axisTotals) as [AxisKey, number][]).sort(
    (a, b) => b[1] - a[1]
  )[0]?.[0] ?? 'swag';

  let archetype = 'Dei HERO THAN DA';
  let subtitle = 'Swamiji Certified Boundary Boss';
  let mood: 'romantic' | 'protective' | 'bittersweet' | 'swag' = 'swag';
  let recommendedSlug = 'valentines-day-special-selavu-micham';
  let diagnosis =
    'Zero ego, total consent clarity, and peak selavu micham energy. Whether someone says yes or politely passes, your dignity stays 100% intact.';
  let blindSpot =
    'Watch out for over-detachment: protecting your peace is healthy, as long as you do not confuse walls with maturity.';

  if (axisTotals.ethics >= 4) {
    mood = 'protective';
    archetype = 'Vault Leak Risk';
    subtitle = 'Needs EP:5 Elder-Brother Intervention';
    recommendedSlug = 'the-art-of-letting-go';
    diagnosis =
      'Before worrying about who texts back, audit how you handle private trust and post-breakup narratives. Real maturity protects someone’s name even when feelings fade.';
    blindSpot =
      'Rationalizing shade or "censored" stories as honesty still erodes character.';
  } else if (totalScore >= 12 || (dominantAxis === 'delulu' && axisTotals.delulu >= 5)) {
    mood = 'romantic';
    archetype = 'Peak Idhayam Murali';
    subtitle = hasContradiction
      ? 'Clean Intentions, High Delulu Screenplay'
      : 'Five-Season Kollywood Projection Alert';
    recommendedSlug = 'one-side-lovers-idhayam-murali';
    diagnosis =
      'You are directing cinema inside your skull over tiny elevator smiles and poetic captions. Express plainly with respect, and stop letting a 2-second "Bye" rewrite reality.';
    blindSpot =
      'Mistaking emotional intensity or a polite greeting for mutual commitment.';
  } else if (totalScore >= 7 || dominantAxis === 'boundaries') {
    mood = 'protective';
    archetype = 'Corridor Overthinker';
    subtitle = 'Good Heart, Shaky Seating Chart';
    recommendedSlug = 'ep-xi-comeback-and-boundaries';
    diagnosis =
      'Your instincts are mostly decent, but you blur lanes between friends, exes, and crushes. Name the boundary early so you do not audition for unpaid emotional labor.';
    blindSpot =
      'Staying available in the "friend lane" hoping the script flips later.';
  } else if (totalScore >= 3) {
    mood = 'bittersweet';
    archetype = '21G Bus Philosopher';
    subtitle = 'Recovering Hopeless Romantic';
    recommendedSlug = 'oru-thalai-raagam-validation';
    diagnosis =
      'You still catch the quiet office moments and feel the nostalgia, yet you mostly avoid public drama. Keep your standards grounded in actions, not BGM.';
    blindSpot =
      hasContradiction
        ? 'Preaching calm detachment while still secretly grading every read receipt.'
        : 'Romanticizing bittersweet endings a little faster than necessary.';
  }

  return {
    totalScore,
    axisTotals,
    hasContradiction,
    mood,
    archetype,
    subtitle,
    diagnosis,
    blindSpot,
    recommendedSlug,
  };
}

export const GuruWidgets: React.FC<GuruWidgetsProps> = ({ onOpenEpisode }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerRecord>>({});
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

  const result = useMemo(() => evaluateGuruQuiz(answers), [answers]);

  const recommendedEpisode = useMemo(
    () => EPISODES.find((ep) => ep.slug === result.recommendedSlug) ?? EPISODES[0],
    [result.recommendedSlug]
  );

  const handleSelectOption = (questionId: string, option: QuizOption, optionIdx: number) => {
    const updated: Record<string, AnswerRecord> = {
      ...answers,
      [questionId]: { optionIdx, points: option.points, axis: option.axis },
    };
    setAnswers(updated);
    setCopyState('idle');

    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }

    const currentStep = stepIdx;
    if (currentStep < QUIZ_QUESTIONS.length - 1) {
      advanceTimerRef.current = window.setTimeout(() => {
        setStepIdx(Math.min(QUIZ_QUESTIONS.length - 1, currentStep + 1));
        advanceTimerRef.current = null;
      }, 160);
    } else if (Object.keys(updated).length === QUIZ_QUESTIONS.length) {
      advanceTimerRef.current = window.setTimeout(() => {
        setShowResult(true);
        advanceTimerRef.current = null;
      }, 180);
    }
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
    const summary = `Love Guru Audit: ${result.archetype} (${result.totalScore}/${MAX_SCORE} delulu/leak pts) — Blind spot: ${result.blindSpot} | Read: ${recommendedEpisode.title} (@${SITE_CONFIG.handle})`;
    const ok = await copyTextSafely(summary);
    setCopyState(ok ? 'copied' : 'error');
    window.setTimeout(() => setCopyState('idle'), 2400);
  };

  const selectedRecord = answers[currentQuestion.id];

  return (
    <div className="rounded-xl border border-[#DFCEA2] bg-[#FFFDF4] p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-[#B4281E] font-semibold">
            Interactive Audit · {QUIZ_QUESTIONS.length} Love Guru Scenarios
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
          <span>Restart Audit</span>
        </button>
      </div>

      {!showResult ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4 text-xs text-[#695A4B] font-mono tabular-nums">
            <span>{currentQuestion.context}</span>
            <span>
              Scene {stepIdx + 1} of {QUIZ_QUESTIONS.length} · {answeredCount} logged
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
              const isSelected = selectedRecord?.optionIdx === idx;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => handleSelectOption(currentQuestion.id, opt, idx)}
                  aria-pressed={isSelected}
                  className={`text-left px-4 py-3.5 rounded-xl border text-sm transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#B4281E] bg-[#F5EAC6] text-[#1C1612] font-semibold'
                      : 'border-[#DFCEA2] bg-[#FBF4DC] text-[#3F342A] hover:bg-[#F5EAC6]/80 hover:text-[#1C1612]'
                  }`}
                >
                  <div>{opt.label}</div>
                  {isSelected && (
                    <div className="mt-1.5 font-mono text-[11px] text-[#8F1E16]">
                      Guru note: {opt.guruNote}
                    </div>
                  )}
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
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B4281E]">
                  {result.subtitle}
                </p>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#FFFDF4] border border-[#DFCEA2] text-[#3F342A] tabular-nums">
                  Leak Index: {result.totalScore}/{MAX_SCORE}
                </span>
              </div>
              <h4 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1612]">
                {result.archetype}
              </h4>
              <p className="text-sm text-[#3F342A] leading-relaxed">{result.diagnosis}</p>
            </div>
          </div>

          <div className="rounded-lg border border-[#DFCEA2] bg-[#FFFDF4] p-3.5 text-xs text-[#3F342A] flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[#B4281E] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-semibold text-[#1C1612]">Guru Blind Spot: </span>
              {result.blindSpot}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono text-xs">
            {(
              [
                ['Delulu', result.axisTotals.delulu],
                ['Boundaries', result.axisTotals.boundaries],
                ['Ethics', result.axisTotals.ethics],
                ['Swag Leak', result.axisTotals.swag],
              ] as const
            ).map(([label, val]) => (
              <div
                key={label}
                className="rounded-lg border border-[#DFCEA2] bg-[#FBF4DC] px-2.5 py-2 tabular-nums"
              >
                <div className="text-[10px] uppercase text-[#695A4B]">{label}</div>
                <div className="text-sm font-semibold text-[#1C1612]">{val}</div>
              </div>
            ))}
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