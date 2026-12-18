import React, { useState } from 'react';
import { SwamijiMood } from '../data/loveGuruData';

export const LOVE_GURU_PHOTO_URL = `${import.meta.env.BASE_URL}assets/aistudio/Media__9__076d6825.jpg`;

interface SwamijiMascotProps {
  mood: SwamijiMood;
  size?: 'sm' | 'md' | 'lg';
  showCaption?: boolean;
}

const MOOD_META: Record<
  SwamijiMood,
  { label: string; border: string; ringBg: string }
> = {
  swag: {
    label: 'Mass Swag Mode',
    border: '#B4281E',
    ringBg: '#F5EAC6',
  },
  protective: {
    label: 'Elder-Brother Real Talk',
    border: '#B45309',
    ringBg: '#F5EAC6',
  },
  romantic: {
    label: 'Hopeless Romantic',
    border: '#C2410C',
    ringBg: '#F5EAC6',
  },
  bittersweet: {
    label: 'Quiet Closure',
    border: '#695A4B',
    ringBg: '#F5EAC6',
  },
};

export const SwamijiMascot: React.FC<SwamijiMascotProps> = ({
  mood,
  size = 'md',
  showCaption = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = MOOD_META[mood];
  const dim = size === 'sm' ? 'w-11 h-11' : size === 'lg' ? 'w-20 h-20' : 'w-14 h-14';

  return (
    <div className="inline-flex items-center gap-3">
      <div
        className={`${dim} rounded-xl border-2 shrink-0 overflow-hidden flex items-center justify-center`}
        style={{
          borderColor: meta.border,
          backgroundColor: meta.ringBg,
        }}
        title={`Love Guru · ${meta.label}`}
      >
        {!imgFailed ? (
          <img
            src={LOVE_GURU_PHOTO_URL}
            alt="Sri Sai'yaanandhaa Swamiji Avargal — Love Guru"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-[50%_24%] scale-[1.26]"
          />
        ) : (
          <span className="font-display font-bold text-sm text-[#B4281E]" aria-hidden="true">
            LG
          </span>
        )}
      </div>

      {showCaption && (
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#695A4B]">
            Love Guru Mood
          </p>
          <p className="text-xs font-semibold text-[#1C1612] truncate">{meta.label}</p>
        </div>
      )}
    </div>
  );
};
