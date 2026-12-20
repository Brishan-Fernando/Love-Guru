import React from 'react';
import { SwamijiMood } from '../data/loveGuruData';

interface EpisodeArtworkProps {
  mood: SwamijiMood;
  season: 1 | 2;
  number: number;
  title: string;
  tamilTag?: string;
  bgmVibe?: string;
  compact?: boolean;
  showTitle?: boolean;
}

const MOOD_PALETTES: Record<
  SwamijiMood,
  { bg: string; surface: string; accent: string; secondary: string; tagColor: string }
> = {
  swag: {
    bg: '#FAF0CE',
    surface: '#F0DFAB',
    accent: '#B4281E',
    secondary: '#D97706',
    tagColor: '#9E211A',
  },
  protective: {
    bg: '#FCF5DC',
    surface: '#F2E4B5',
    accent: '#B45309',
    secondary: '#B4281E',
    tagColor: '#92400E',
  },
  romantic: {
    bg: '#F8ECD0',
    surface: '#F0D3BA',
    accent: '#B4281E',
    secondary: '#C2410C',
    tagColor: '#9E211A',
  },
  bittersweet: {
    bg: '#FFFDF4',
    surface: '#F3E7C4',
    accent: '#695A4B',
    secondary: '#B4281E',
    tagColor: '#54473A',
  },
};

export const EpisodeArtwork: React.FC<EpisodeArtworkProps> = ({
  mood,
  season,
  number,
  title,
  tamilTag,
  bgmVibe,
  compact = false,
  showTitle = true,
}) => {
  const palette = MOOD_PALETTES[mood];
  const epCode = number === 11 ? 'XI' : number.toString().padStart(2, '0');
  const epLabel = `Season ${season} · EP:${epCode}`;

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none flex flex-col justify-between"
      style={{ backgroundColor: palette.bg }}
      aria-label={`Cover artwork for ${title}`}
    >
      <svg
        viewBox="0 0 480 320"
        className="absolute inset-0 w-full h-full object-cover"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <rect width="480" height="320" fill={palette.bg} />

        {/* Mood-distinct editorial geometric composition */}
        {mood === 'romantic' && (
          <>
            <circle cx="380" cy="96" r="88" fill={palette.surface} />
            <circle cx="380" cy="96" r="56" fill={palette.accent} opacity="0.14" />
            <path
              d="M-10 248 Q 160 198 310 240 T 490 210"
              fill="none"
              stroke={palette.accent}
              strokeWidth="1.5"
              opacity="0.4"
            />
          </>
        )}

        {mood === 'swag' && (
          <>
            <rect x="330" y="34" width="118" height="118" rx="16" fill={palette.surface} />
            <line
              x1="28"
              y1="62"
              x2="260"
              y2="62"
              stroke={palette.accent}
              strokeWidth="1.5"
              opacity="0.45"
            />
            <line
              x1="28"
              y1="69"
              x2="195"
              y2="69"
              stroke={palette.secondary}
              strokeWidth="1.5"
              opacity="0.55"
            />
          </>
        )}

        {mood === 'protective' && (
          <>
            <polygon points="390,34 452,142 328,142" fill={palette.surface} />
            <circle
              cx="390"
              cy="104"
              r="34"
              fill="none"
              stroke={palette.accent}
              strokeWidth="1.5"
              strokeDasharray="4 4"
              opacity="0.6"
            />
          </>
        )}

        {mood === 'bittersweet' && (
          <>
            <rect x="28" y="34" width="424" height="92" rx="10" fill={palette.surface} opacity="0.65" />
            <line
              x1="28"
              y1="146"
              x2="452"
              y2="146"
              stroke={palette.accent}
              strokeWidth="1.25"
              opacity="0.4"
            />
          </>
        )}

        <rect
          x="18"
          y="18"
          width="444"
          height="284"
          rx="10"
          fill="none"
          stroke="#DFCEA2"
          strokeWidth="1"
        />
      </svg>

      <div
        className={`relative z-10 flex items-center justify-between gap-3 ${
          compact ? 'p-4' : 'p-6 sm:p-7'
        }`}
      >
        <span className="font-mono text-xs font-semibold tracking-wider uppercase text-[#54473A] tabular-nums">
          {epLabel}
        </span>
        {tamilTag && (
          <span
            className="text-xs font-semibold tracking-wide truncate max-w-[180px]"
            style={{ color: palette.tagColor }}
          >
            {tamilTag}
          </span>
        )}
      </div>

      {showTitle && <div
        className={`relative z-10 flex items-end justify-between gap-4 ${
          compact ? 'p-4 pt-0' : 'p-6 sm:p-7 pt-0'
        }`}
      >
        <div className="min-w-0">
          {bgmVibe && (
            <p className="font-mono text-[11px] text-[#695A4B] truncate mb-1">
              {bgmVibe}
            </p>
          )}
          <p
            className={`font-display font-semibold tracking-tight text-[#1C1612] leading-tight ${
              compact ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl'
            }`}
            style={{ textWrap: 'balance' }}
          >
            {title}
          </p>
        </div>

        <span
          className={`font-mono font-bold tracking-tight tabular-nums shrink-0 ${
            compact ? 'text-2xl' : 'text-3xl sm:text-4xl'
          }`}
          style={{ color: palette.accent }}
          aria-hidden="true"
        >
          #{epCode}
        </span>
      </div>}
    </div>
  );
};
