import rawEpisodes from './episodes.json';

export type SwamijiMood = 'swag' | 'protective' | 'romantic' | 'bittersweet';

export interface EpisodeBlock {
  type: 'paragraph' | 'heading' | 'quote';
  text: string;
}

export interface Episode {
  id: string;
  number: number;
  season: 1 | 2;
  slug: string;
  title: string;
  subtitle: string;
  tamilTag?: string;
  excerpt: string;
  publishedAt: string;
  category:
    | 'Detached Wisdom'
    | 'Protective Real Talk'
    | 'Single Comedy'
    | 'Personal Arc';
  mood: SwamijiMood;
  bgmTitle: string;
  bgmVibe: string;
  audioSrc?: string;
  tags: string[];
  featured: boolean;
  tanglishNotes: { term: string; meaning: string }[];
  content: EpisodeBlock[];
}

export interface WisdomItem {
  id: string;
  quote: string;
  context: string;
  mood: 'Consent & Respect' | 'Single Swag' | 'Boundaries' | 'Hopeless Romantic';
  episodeRef?: string;
}

export interface MoodTrack {
  id: string;
  title: string;
  subtitle: string;
  mood: SwamijiMood;
  audioSrc: string;
}

const publicAsset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

export const SITE_CONFIG = {
  brandTitle: 'Love Guru',
  personaTitle: "Sri Sai'yaanandhaa Swamiji Avargal",
  handle: 'walter_vellachaamy',
  instagramUrl: 'https://www.instagram.com/walter_vellachaamy?knvt=Mjc3a2lxeXBnb2ow',
  era: '2020–2025 Archives',
  tagline:
    'The hopeless romantic disguised as a cynical Swamiji. Serialized Tanglish dispatches on consent, Kollywood delusions, office crushes, and leaving ego out of love.',
};

export const MOOD_TRACKS: MoodTrack[] = [
  {
    id: 'mudhal-nee',
    title: 'Mudhal Nee Mudivum Nee',
    subtitle: 'Office window reflection · Romantic arc',
    mood: 'romantic',
    audioSrc: publicAsset('/assets/aistudio/Mudhal-Nee-Mudivum-Nee-Title-Track-MassTamilan.io_d2c53b37.mp3'),
  },
  {
    id: 'thagadunna',
    title: 'Thagadunna',
    subtitle: 'Quiet burnout & late-night closure',
    mood: 'bittersweet',
    audioSrc: publicAsset('/assets/aistudio/Thagadunna_bbbe2612.mp3'),
  },
  {
    id: 'pennalla',
    title: 'Pennalla Pennalla',
    subtitle: 'Unapologetic 21G bus swag',
    mood: 'swag',
    audioSrc: publicAsset('/assets/aistudio/Pennala-Pennala-Oothapoo-MassTamilan.com_a977d111.mp3'),
  },
  {
    id: 'kadhal-kasukuthaiyya',
    title: 'Kadhal Kasukuthaiyya',
    subtitle: 'Protective elder-brother real talk',
    mood: 'protective',
    audioSrc: publicAsset('/assets/aistudio/Kadhal-Kasukuthaiya-MassTamilan.io_2907d1ca.mp3'),
  },
];

export const EPISODES: Episode[] = (rawEpisodes as Episode[]).map((episode) => ({
  ...episode,
  audioSrc: episode.audioSrc ? publicAsset(episode.audioSrc) : undefined,
}));

export const WISDOM_ITEMS: WisdomItem[] = [
  {
    id: 'wis-01',
    quote:
      'Expressing your love is your right. Deciding is completely theirs—respect their answer and walk away with dignity.',
    context: 'EP:4 · One Side Lovers',
    mood: 'Consent & Respect',
    episodeRef: 'EP:4 — One Side Lovers',
  },
  {
    id: 'wis-02',
    quote:
      'Friend-ah Lover-ah paakkadha, Lover-ah Friend-ah paakkadha. Clear lanes save everybody six months of tears.',
    context: 'EP:XI · Comeback Rule',
    mood: 'Boundaries',
    episodeRef: 'EP:XI — The Comeback & Boundary Rule',
  },
  {
    id: 'wis-03',
    quote:
      'REAL MEN will never leak private trust or destroy someone’s name after a breakup. Leave gracefully without curses.',
    context: 'EP:5 · The Art of Letting Go',
    mood: 'Consent & Respect',
    episodeRef: 'EP:5 — The Art of Letting Go',
  },
  {
    id: 'wis-04',
    quote:
      'Advice kudukura Guruve single thaan—and honestly, selavu micham plus uninterrupted sleep is underrated.',
    context: 'EP:6 · Valentine’s Day Special',
    mood: 'Single Swag',
    episodeRef: 'EP:6 — Valentine’s Day Special',
  },
  {
    id: 'wis-05',
    quote:
      'ID thaan fake-uh, aalu pakka original-uh. Protect your peace when a digital crowd forgets you are human.',
    context: 'EP:10 · Yes, I Quit',
    mood: 'Boundaries',
    episodeRef: 'EP:10 — Yes, I Quit',
  },
  {
    id: 'wis-06',
    quote:
      'Sometimes one quiet "Bye" at the office door turns weeks of self-doubt into pure "Dei HERO THAN DA" energy.',
    context: 'EP:13 · Oru Thalai Raagam',
    mood: 'Hopeless Romantic',
    episodeRef: 'EP:13 — Oru Thalai Raagam',
  },
];

export function estimateReadMinutes(blocks: EpisodeBlock[]): number {
  const words = blocks.reduce((sum, block) => sum + block.text.trim().split(/\s+/).length, 0);
  return Math.max(1, Math.ceil(words / 170));
}

export function formatDisplayDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
