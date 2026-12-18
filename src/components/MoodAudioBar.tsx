import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { MOOD_TRACKS, MoodTrack } from '../data/loveGuruData';

interface MoodAudioContextValue {
  selectedTrack: MoodTrack;
  activeSrc: string;
  isPlaying: boolean;
  isMuted: boolean;
  duration: number;
  currentTime: number;
  audioNotice: string | null;
  togglePlay: () => void;
  toggleMute: () => void;
  seekTo: (seconds: number) => void;
  selectTrack: (track: MoodTrack) => void;
  syncEpisodeAudio: (title?: string, audioSrc?: string) => void;
  stopPlayback: () => void;
}

const MoodAudioContext = createContext<MoodAudioContextValue | null>(null);

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const MoodAudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedTrack, setSelectedTrack] = useState<MoodTrack>(MOOD_TRACKS[0]);
  const [customSrc, setCustomSrc] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isPlayingRef = useRef(false);
  const activeSrc = customSrc ?? selectedTrack.audioSrc;

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.loop = true;
    audioRef.current = audio;

    const onLoaded = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
      setAudioNotice(null);
    };
    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onEnded = () => setIsPlaying(false);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onError = () => {
      setIsPlaying(false);
      setAudioNotice('Unable to load this track right now. Please try another mood or reload.');
    };

    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('error', onError);
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const currentAttr = audio.getAttribute('src');
    if (currentAttr !== activeSrc) {
      const shouldResume = isPlayingRef.current;
      audio.pause();
      audio.src = activeSrc;
      audio.load();
      setCurrentTime(0);
      setDuration(0);
      setAudioNotice(null);

      if (shouldResume) {
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            setAudioNotice(null);
          })
          .catch((err: unknown) => {
            setIsPlaying(false);
            if (err instanceof DOMException && err.name === 'NotAllowedError') {
              setAudioNotice('Tap Play to start this chapter’s soundtrack.');
            }
          });
      }
    }
  }, [activeSrc]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
  }, [isMuted]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    setAudioNotice(null);
    if (audio.getAttribute('src') !== activeSrc) {
      audio.src = activeSrc;
      audio.load();
    }

    audio
      .play()
      .then(() => {
        setIsPlaying(true);
        setAudioNotice(null);
      })
      .catch((err: unknown) => {
        setIsPlaying(false);
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          setAudioNotice('Tap Play again to enable browser audio playback.');
        } else {
          setAudioNotice('Unable to start playback for this track.');
        }
      });
  }, [activeSrc]);

  const toggleMute = useCallback(() => {
    setIsMuted((m) => !m);
  }, []);

  const seekTo = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(seconds)) return;
    const clamped = Math.max(0, Math.min(seconds, audio.duration || seconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const selectTrack = useCallback((track: MoodTrack) => {
    setAudioNotice(null);
    setCustomSrc(null);
    setSelectedTrack(track);

    const audio = audioRef.current;
    if (!audio) return;

    if (audio.getAttribute('src') !== track.audioSrc) {
      audio.pause();
      audio.src = track.audioSrc;
      audio.load();
      setCurrentTime(0);
      setDuration(0);
    }

    audio
      .play()
      .then(() => {
        setIsPlaying(true);
        setAudioNotice(null);
      })
      .catch(() => {
        setIsPlaying(false);
      });
  }, []);

  const syncEpisodeAudio = useCallback((title?: string, audioSrc?: string) => {
    const matched =
      MOOD_TRACKS.find((t) => (audioSrc && t.audioSrc === audioSrc) || (title && t.title === title));
    if (matched) {
      setSelectedTrack(matched);
      setCustomSrc(audioSrc && audioSrc !== matched.audioSrc ? audioSrc : null);
    } else if (audioSrc) {
      setCustomSrc(audioSrc);
    } else {
      setCustomSrc(null);
    }
    setAudioNotice(null);
  }, []);

  const stopPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  return (
    <MoodAudioContext.Provider
      value={{
        selectedTrack,
        activeSrc,
        isPlaying,
        isMuted,
        duration,
        currentTime,
        audioNotice,
        togglePlay,
        toggleMute,
        seekTo,
        selectTrack,
        syncEpisodeAudio,
        stopPlayback,
      }}
    >
      {children}
    </MoodAudioContext.Provider>
  );
};

export const useMoodAudio = () => {
  const ctx = useContext(MoodAudioContext);
  if (!ctx) throw new Error('useMoodAudio must be used inside MoodAudioProvider');
  return ctx;
};

interface MoodAudioBarProps {
  activeTrackTitle?: string;
  activeAudioSrc?: string;
}

export const MoodAudioBar: React.FC<MoodAudioBarProps> = ({
  activeTrackTitle,
  activeAudioSrc,
}) => {
  const ctx = useContext(MoodAudioContext);
  if (!ctx) {
    throw new Error('MoodAudioBar must be rendered inside MoodAudioProvider');
  }

  const {
    selectedTrack,
    isPlaying,
    isMuted,
    duration,
    currentTime,
    audioNotice,
    togglePlay,
    toggleMute,
    seekTo,
    selectTrack,
    syncEpisodeAudio,
  } = ctx;

  useEffect(() => {
    if (activeTrackTitle || activeAudioSrc) {
      syncEpisodeAudio(activeTrackTitle, activeAudioSrc);
    }
  }, [activeTrackTitle, activeAudioSrc, syncEpisodeAudio]);

  return (
    <div className="rounded-xl border border-[#DFCEA2] bg-[#FFFDF4] p-4 space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={togglePlay}
            className="min-h-[40px] min-w-[40px] rounded-lg bg-[#B4281E] text-[#FFFDF4] hover:bg-[#8F1E16] transition-colors inline-flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B4281E]"
            aria-label={
              isPlaying
                ? `Pause ${selectedTrack.title} mood audio`
                : `Play ${selectedTrack.title} mood audio`
            }
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#B4281E]">
              <Music className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Chapter Mood Audio · {selectedTrack.title}</span>
            </div>
            <p className="text-xs text-[#54473A] truncate mt-0.5 tabular-nums">
              {selectedTrack.subtitle}
              {duration > 0 ? ` · ${formatSeconds(currentTime)} / ${formatSeconds(duration)}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={toggleMute}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-md text-[#54473A] hover:text-[#1C1612] hover:bg-[#F5EAC6] shrink-0 cursor-pointer"
            aria-label={isMuted ? 'Unmute mood audio' : 'Mute mood audio'}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {MOOD_TRACKS.map((track) => {
            const active = track.id === selectedTrack.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => selectTrack(track)}
                className={`min-h-[38px] px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#F5B82E] text-[#1C1612] border border-[#D99B16]'
                    : 'text-[#54473A] hover:text-[#1C1612] hover:bg-[#F5EAC6]'
                }`}
              >
                {track.title}
              </button>
            );
          })}
        </div>
      </div>

      {duration > 0 && (
        <div className="flex items-center gap-2.5 pt-0.5">
          <span className="text-[11px] font-mono text-[#695A4B] tabular-nums w-9 text-right shrink-0">
            {formatSeconds(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration}
            step={1}
            value={Math.min(currentTime, duration)}
            onChange={(e) => seekTo(Number(e.target.value))}
            aria-label={`Seek ${selectedTrack.title}`}
            className="w-full h-1.5 rounded-full bg-[#EFE2BA] accent-[#B4281E] cursor-pointer"
          />
          <span className="text-[11px] font-mono text-[#695A4B] tabular-nums w-9 shrink-0">
            {formatSeconds(duration)}
          </span>
        </div>
      )}

      {audioNotice && (
        <div
          role="status"
          className="flex items-center gap-2 text-xs text-[#695A4B] bg-[#F5EAC6] border border-[#DFCEA2] rounded-lg px-3 py-2"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#B45309]" aria-hidden="true" />
          <span>{audioNotice}</span>
        </div>
      )}
    </div>
  );
};
