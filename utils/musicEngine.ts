/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { DayPhase } from '../types';

import { EXTRA_MOODS, EXTRA_OPTIONS, type ExtraMood } from './extraTracks';

export type MusicMood =
  | ExtraMood
  | 'auto'
  | 'dawn'
  | 'day'
  | 'sunset'
  | 'night'
  | 'espresso'
  | 'kyoto'
  | 'rainy'
  | 'harbor'
  | 'funk'
  | 'alpine'
  | 'noir'
  | 'waltz'
  | 'autumn'
  | 'neon'
  | 'bakery'
  | 'cathedral';
export type ResolvedMusicMood = Exclude<MusicMood, 'auto'>;

export interface JazzChord {
  symbol: string;
  rootMidi: number;
  intervals: number[];
  bassMidi: number;
}

export interface MusicMoodConfig {
  id: ResolvedMusicMood;
  title: string;
  subtitle: string;
  bpm: number;
  filterCutoff: number;
  padLevel: number;
  rhodesLevel: number;
  bassLevel: number;
  brushLevel: number;
  melodyProb: number;
  swing: number; // 0..0.4 delay on offbeats
  scaleIntervals: number[]; // relative to root key MIDI for gentle improv
  scaleRoot: number;
  progressions: JazzChord[][];
}

export interface MusicStateSnapshot {
  isPlaying: boolean;
  mood: MusicMood;
  activeMood: ResolvedMusicMood;
  trackTitle: string;
  subtitle: string;
  currentChord: string;
  bpm: number;
  beatIndex: number;
  volume: number;
  vinylCrackle: boolean;
}

export function resolveMusicMood(mood: MusicMood, dayPhase: DayPhase): ResolvedMusicMood {
  if (mood !== 'auto') return mood;
  if (dayPhase === 'dawn') return 'dawn';
  if (dayPhase === 'day') return 'day';
  if (dayPhase === 'sunset') return 'sunset';
  return 'night';
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Jazz harmony voicings inspired by open-source lo-fi Rhodes & modal jazz theory (100% Web Audio API, CC0/original).
export const MUSIC_MOODS: Record<ResolvedMusicMood, MusicMoodConfig> = {
  dawn: {
    id: 'dawn',
    title: 'Morning Mist',
    subtitle: 'Lydian Rhodes · Dawn',
    bpm: 68,
    filterCutoff: 2400,
    padLevel: 0.14,
    rhodesLevel: 0.22,
    bassLevel: 0.16,
    brushLevel: 0.04,
    melodyProb: 0.65,
    swing: 0.12,
    scaleRoot: 60, // C4
    scaleIntervals: [0, 2, 4, 6, 7, 9, 11, 12, 14, 16], // C Lydian dreamy shimmer
    progressions: [
      [
        { symbol: 'Fmaj9', rootMidi: 53, bassMidi: 41, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'G6/9', rootMidi: 55, bassMidi: 43, intervals: [0, 4, 9, 14] },
        { symbol: 'Em9', rootMidi: 52, bassMidi: 40, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Am9', rootMidi: 57, bassMidi: 45, intervals: [0, 3, 7, 10, 14] },
      ],
      [
        { symbol: 'Cmaj9', rootMidi: 48, bassMidi: 36, intervals: [0, 7, 11, 14, 16] },
        { symbol: 'Dadd9/C', rootMidi: 50, bassMidi: 36, intervals: [0, 4, 7, 14] },
        { symbol: 'Fmaj7#11', rootMidi: 53, bassMidi: 41, intervals: [0, 4, 11, 14, 18] },
        { symbol: 'Gsus9', rootMidi: 55, bassMidi: 43, intervals: [0, 5, 10, 14] },
      ],
    ],
  },
  day: {
    id: 'day',
    title: 'Bossa Skyway',
    subtitle: 'Sunny Bossa Jazz · Day',
    bpm: 88,
    filterCutoff: 3200,
    padLevel: 0.09,
    rhodesLevel: 0.24,
    bassLevel: 0.2,
    brushLevel: 0.09,
    melodyProb: 0.72,
    swing: 0.16,
    scaleRoot: 67, // G4
    scaleIntervals: [0, 2, 4, 7, 9, 11, 12, 14, 16], // G Major pentatonic + 7th
    progressions: [
      [
        { symbol: 'Gmaj9', rootMidi: 55, bassMidi: 43, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'E7#9', rootMidi: 52, bassMidi: 40, intervals: [0, 4, 10, 15] },
        { symbol: 'Am9', rootMidi: 57, bassMidi: 45, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'D13', rootMidi: 50, bassMidi: 38, intervals: [0, 4, 10, 14, 21] },
      ],
      [
        { symbol: 'Cmaj9', rootMidi: 48, bassMidi: 36, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'Bm7', rootMidi: 59, bassMidi: 47, intervals: [0, 3, 7, 10] },
        { symbol: 'Am9', rootMidi: 57, bassMidi: 45, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'D9sus4', rootMidi: 50, bassMidi: 38, intervals: [0, 5, 7, 10, 14] },
      ],
    ],
  },
  sunset: {
    id: 'sunset',
    title: 'Amber Lounge',
    subtitle: 'Neo-Soul Jazz · Sunset',
    bpm: 74,
    filterCutoff: 1950,
    padLevel: 0.15,
    rhodesLevel: 0.23,
    bassLevel: 0.19,
    brushLevel: 0.065,
    melodyProb: 0.58,
    swing: 0.22,
    scaleRoot: 62, // D4
    scaleIntervals: [0, 2, 3, 5, 7, 9, 10, 12, 14], // D Dorian warm amber
    progressions: [
      [
        { symbol: 'Dm9', rootMidi: 50, bassMidi: 38, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'G13', rootMidi: 55, bassMidi: 43, intervals: [0, 4, 10, 14, 21] },
        { symbol: 'Cmaj9', rootMidi: 48, bassMidi: 36, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'A7b13', rootMidi: 57, bassMidi: 45, intervals: [0, 4, 10, 15, 20] },
      ],
      [
        { symbol: 'Bbmaj9', rootMidi: 58, bassMidi: 46, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'Am7', rootMidi: 57, bassMidi: 45, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Gm9', rootMidi: 55, bassMidi: 43, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'C9', rootMidi: 48, bassMidi: 36, intervals: [0, 4, 7, 10, 14] },
      ],
    ],
  },
  night: {
    id: 'night',
    title: 'Midnight Velvet',
    subtitle: 'Nocturnal Lo-Fi · Night',
    bpm: 60,
    filterCutoff: 1450,
    padLevel: 0.17,
    rhodesLevel: 0.2,
    bassLevel: 0.18,
    brushLevel: 0.05,
    melodyProb: 0.45,
    swing: 0.26,
    scaleRoot: 63, // Eb4
    scaleIntervals: [0, 2, 3, 5, 7, 10, 12, 14, 15], // Eb minor / C Dorian nocturnal
    progressions: [
      [
        { symbol: 'Fm9', rootMidi: 53, bassMidi: 41, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Bb13', rootMidi: 58, bassMidi: 46, intervals: [0, 4, 10, 14, 21] },
        { symbol: 'Ebmaj9', rootMidi: 51, bassMidi: 39, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'C7alt', rootMidi: 48, bassMidi: 36, intervals: [0, 4, 10, 13, 18] },
      ],
      [
        { symbol: 'Cm9', rootMidi: 48, bassMidi: 36, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Fm11', rootMidi: 53, bassMidi: 41, intervals: [0, 3, 7, 10, 17] },
        { symbol: 'Dm7b5', rootMidi: 50, bassMidi: 38, intervals: [0, 3, 6, 10] },
        { symbol: 'G7#9', rootMidi: 55, bassMidi: 43, intervals: [0, 4, 10, 15] },
      ],
    ],
  },
  espresso: {
    id: 'espresso',
    title: 'Morning Espresso',
    subtitle: 'Café Jazz Trio · Swing',
    bpm: 84,
    filterCutoff: 2850,
    padLevel: 0.08,
    rhodesLevel: 0.25,
    bassLevel: 0.22,
    brushLevel: 0.1,
    melodyProb: 0.74,
    swing: 0.24,
    scaleRoot: 65,
    scaleIntervals: [0, 2, 4, 5, 7, 9, 10, 12, 14],
    progressions: [
      [
        { symbol: 'Fmaj9', rootMidi: 53, bassMidi: 41, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'Dm9', rootMidi: 50, bassMidi: 38, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Gm9', rootMidi: 55, bassMidi: 43, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'C13', rootMidi: 48, bassMidi: 36, intervals: [0, 4, 10, 14, 21] },
      ],
      [
        { symbol: 'Am7', rootMidi: 57, bassMidi: 45, intervals: [0, 3, 7, 10] },
        { symbol: 'D9', rootMidi: 50, bassMidi: 38, intervals: [0, 4, 10, 14] },
        { symbol: 'Gm11', rootMidi: 55, bassMidi: 43, intervals: [0, 3, 7, 10, 17] },
        { symbol: 'C7b9', rootMidi: 48, bassMidi: 36, intervals: [0, 4, 10, 13] },
      ],
    ],
  },
  kyoto: {
    id: 'kyoto',
    title: 'Kyoto Garden',
    subtitle: 'Sakura Pentatonic · Zen',
    bpm: 64,
    filterCutoff: 2100,
    padLevel: 0.18,
    rhodesLevel: 0.19,
    bassLevel: 0.14,
    brushLevel: 0.025,
    melodyProb: 0.62,
    swing: 0.08,
    scaleRoot: 62,
    scaleIntervals: [0, 2, 5, 7, 9, 12, 14, 17, 19],
    progressions: [
      [
        { symbol: 'Dsus2', rootMidi: 50, bassMidi: 38, intervals: [0, 2, 7, 12] },
        { symbol: 'Bbmaj7', rootMidi: 58, bassMidi: 46, intervals: [0, 4, 7, 11] },
        { symbol: 'Gm9', rootMidi: 55, bassMidi: 43, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Asus4', rootMidi: 57, bassMidi: 45, intervals: [0, 5, 7, 14] },
      ],
      [
        { symbol: 'Em9', rootMidi: 52, bassMidi: 40, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Cmaj9', rootMidi: 48, bassMidi: 36, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'G6/9', rootMidi: 55, bassMidi: 43, intervals: [0, 4, 9, 14] },
        { symbol: 'Dsus4', rootMidi: 50, bassMidi: 38, intervals: [0, 5, 7, 12] },
      ],
    ],
  },
  rainy: {
    id: 'rainy',
    title: 'Rainy Window',
    subtitle: 'Lo-Fi Tape Beats · Calm',
    bpm: 66,
    filterCutoff: 1580,
    padLevel: 0.16,
    rhodesLevel: 0.22,
    bassLevel: 0.19,
    brushLevel: 0.075,
    melodyProb: 0.5,
    swing: 0.28,
    scaleRoot: 60,
    scaleIntervals: [0, 3, 5, 7, 10, 12, 15, 17],
    progressions: [
      [
        { symbol: 'Abmaj9', rootMidi: 56, bassMidi: 44, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'Gm7', rootMidi: 55, bassMidi: 43, intervals: [0, 3, 7, 10] },
        { symbol: 'Fm9', rootMidi: 53, bassMidi: 41, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Ebmaj9', rootMidi: 51, bassMidi: 39, intervals: [0, 4, 7, 11, 14] },
      ],
      [
        { symbol: 'Dbmaj9', rootMidi: 49, bassMidi: 37, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'Cm7', rootMidi: 48, bassMidi: 36, intervals: [0, 3, 7, 10] },
        { symbol: 'Bbm9', rootMidi: 58, bassMidi: 46, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Eb9', rootMidi: 51, bassMidi: 39, intervals: [0, 4, 10, 14] },
      ],
    ],
  },
  harbor: {
    id: 'harbor',
    title: 'Harbor Breeze',
    subtitle: 'Coastal Smooth Jazz',
    bpm: 92,
    filterCutoff: 3400,
    padLevel: 0.11,
    rhodesLevel: 0.24,
    bassLevel: 0.2,
    brushLevel: 0.085,
    melodyProb: 0.78,
    swing: 0.15,
    scaleRoot: 64,
    scaleIntervals: [0, 2, 4, 7, 9, 11, 12, 14, 16],
    progressions: [
      [
        { symbol: 'Emaj9', rootMidi: 52, bassMidi: 40, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'C#m9', rootMidi: 49, bassMidi: 37, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'F#m9', rootMidi: 54, bassMidi: 42, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'B13', rootMidi: 47, bassMidi: 35, intervals: [0, 4, 10, 14, 21] },
      ],
      [
        { symbol: 'Amaj9', rootMidi: 57, bassMidi: 45, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'G#m7', rootMidi: 56, bassMidi: 44, intervals: [0, 3, 7, 10] },
        { symbol: 'F#m11', rootMidi: 54, bassMidi: 42, intervals: [0, 3, 7, 10, 17] },
        { symbol: 'B9sus4', rootMidi: 47, bassMidi: 35, intervals: [0, 5, 7, 10, 14] },
      ],
    ],
  },
  funk: {
    id: 'funk',
    title: 'Rooftop Groove',
    subtitle: 'Neo-Soul City Funk',
    bpm: 98,
    filterCutoff: 3600,
    padLevel: 0.08,
    rhodesLevel: 0.26,
    bassLevel: 0.24,
    brushLevel: 0.11,
    melodyProb: 0.8,
    swing: 0.18,
    scaleRoot: 61,
    scaleIntervals: [0, 3, 5, 6, 7, 10, 12, 15],
    progressions: [
      [
        { symbol: 'Bm9', rootMidi: 59, bassMidi: 47, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'E13', rootMidi: 52, bassMidi: 40, intervals: [0, 4, 10, 14, 21] },
        { symbol: 'Gmaj9', rootMidi: 55, bassMidi: 43, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'F#7#9', rootMidi: 54, bassMidi: 42, intervals: [0, 4, 10, 15] },
      ],
      [
        { symbol: 'Em9', rootMidi: 52, bassMidi: 40, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'A13', rootMidi: 57, bassMidi: 45, intervals: [0, 4, 10, 14, 21] },
        { symbol: 'Dmaj9', rootMidi: 50, bassMidi: 38, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'B7alt', rootMidi: 47, bassMidi: 35, intervals: [0, 4, 10, 13, 18] },
      ],
    ],
  },
  alpine: {
    id: 'alpine',
    title: 'Alpine Echo',
    subtitle: 'Crisp Mountain Rhodes',
    bpm: 70,
    filterCutoff: 2700,
    padLevel: 0.16,
    rhodesLevel: 0.21,
    bassLevel: 0.15,
    brushLevel: 0.035,
    melodyProb: 0.68,
    swing: 0.1,
    scaleRoot: 69,
    scaleIntervals: [0, 2, 4, 6, 7, 9, 11, 12, 14],
    progressions: [
      [
        { symbol: 'Amaj9', rootMidi: 57, bassMidi: 45, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'Dmaj7#11', rootMidi: 50, bassMidi: 38, intervals: [0, 4, 11, 14, 18] },
        { symbol: 'F#m9', rootMidi: 54, bassMidi: 42, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Esus9', rootMidi: 52, bassMidi: 40, intervals: [0, 5, 10, 14] },
      ],
      [
        { symbol: 'C#m9', rootMidi: 49, bassMidi: 37, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Dadd9', rootMidi: 50, bassMidi: 38, intervals: [0, 4, 7, 14] },
        { symbol: 'Bm11', rootMidi: 59, bassMidi: 47, intervals: [0, 3, 7, 10, 17] },
        { symbol: 'E13', rootMidi: 52, bassMidi: 40, intervals: [0, 4, 10, 14, 21] },
      ],
    ],
  },
  noir: {
    id: 'noir',
    title: 'Velvet Noir',
    subtitle: 'Midnight Detective Jazz',
    bpm: 58,
    filterCutoff: 1320,
    padLevel: 0.18,
    rhodesLevel: 0.19,
    bassLevel: 0.21,
    brushLevel: 0.055,
    melodyProb: 0.42,
    swing: 0.3,
    scaleRoot: 60,
    scaleIntervals: [0, 2, 3, 6, 7, 8, 11, 12, 15],
    progressions: [
      [
        { symbol: 'Cm(maj9)', rootMidi: 48, bassMidi: 36, intervals: [0, 3, 7, 11, 14] },
        { symbol: 'Fm9', rootMidi: 53, bassMidi: 41, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'G7b13', rootMidi: 55, bassMidi: 43, intervals: [0, 4, 10, 15, 20] },
        { symbol: 'Cm6/9', rootMidi: 48, bassMidi: 36, intervals: [0, 3, 9, 14] },
      ],
      [
        { symbol: 'Ab7#11', rootMidi: 56, bassMidi: 44, intervals: [0, 4, 10, 18] },
        { symbol: 'G7alt', rootMidi: 55, bassMidi: 43, intervals: [0, 4, 10, 13, 18] },
        { symbol: 'Cm9', rootMidi: 48, bassMidi: 36, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Dm7b5', rootMidi: 50, bassMidi: 38, intervals: [0, 3, 6, 10] },
      ],
    ],
  },
  waltz: {
    id: 'waltz',
    title: 'Starlight Waltz',
    subtitle: 'Dreamy Floating Ballad',
    bpm: 76,
    filterCutoff: 2250,
    padLevel: 0.17,
    rhodesLevel: 0.22,
    bassLevel: 0.16,
    brushLevel: 0.04,
    melodyProb: 0.7,
    swing: 0.14,
    scaleRoot: 67,
    scaleIntervals: [0, 2, 4, 5, 7, 9, 11, 12, 14],
    progressions: [
      [
        { symbol: 'Gmaj7', rootMidi: 55, bassMidi: 43, intervals: [0, 4, 7, 11] },
        { symbol: 'Cmaj9', rootMidi: 48, bassMidi: 36, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'Am9', rootMidi: 57, bassMidi: 45, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'D7sus4', rootMidi: 50, bassMidi: 38, intervals: [0, 5, 7, 10] },
      ],
      [
        { symbol: 'Bm7', rootMidi: 59, bassMidi: 47, intervals: [0, 3, 7, 10] },
        { symbol: 'Em9', rootMidi: 52, bassMidi: 40, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Cmaj7#11', rootMidi: 48, bassMidi: 36, intervals: [0, 4, 11, 14, 18] },
        { symbol: 'D9', rootMidi: 50, bassMidi: 38, intervals: [0, 4, 10, 14] },
      ],
    ],
  },
  autumn: {
    id: 'autumn',
    title: 'Autumn Boulevard',
    subtitle: 'Warm Tape Lo-Fi',
    bpm: 72,
    filterCutoff: 1850,
    padLevel: 0.15,
    rhodesLevel: 0.23,
    bassLevel: 0.18,
    brushLevel: 0.06,
    melodyProb: 0.56,
    swing: 0.2,
    scaleRoot: 65,
    scaleIntervals: [0, 2, 3, 5, 7, 9, 10, 12, 14],
    progressions: [
      [
        { symbol: 'Gm9', rootMidi: 55, bassMidi: 43, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'C13', rootMidi: 48, bassMidi: 36, intervals: [0, 4, 10, 14, 21] },
        { symbol: 'Fmaj9', rootMidi: 53, bassMidi: 41, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'Bbmaj9', rootMidi: 58, bassMidi: 46, intervals: [0, 4, 7, 11, 14] },
      ],
      [
        { symbol: 'Em7b5', rootMidi: 52, bassMidi: 40, intervals: [0, 3, 6, 10] },
        { symbol: 'A7b9', rootMidi: 57, bassMidi: 45, intervals: [0, 4, 10, 13] },
        { symbol: 'Dm9', rootMidi: 50, bassMidi: 38, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'D7#9', rootMidi: 50, bassMidi: 38, intervals: [0, 4, 10, 15] },
      ],
    ],
  },
  neon: {
    id: 'neon',
    title: 'Neon Skyline',
    subtitle: 'Midnight Synth-Jazz',
    bpm: 96,
    filterCutoff: 3100,
    padLevel: 0.15,
    rhodesLevel: 0.24,
    bassLevel: 0.22,
    brushLevel: 0.095,
    melodyProb: 0.72,
    swing: 0.08,
    scaleRoot: 66,
    scaleIntervals: [0, 2, 3, 5, 7, 10, 12, 14, 15],
    progressions: [
      [
        { symbol: 'F#m9', rootMidi: 54, bassMidi: 42, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Dmaj9', rootMidi: 50, bassMidi: 38, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'Amaj9', rootMidi: 57, bassMidi: 45, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'E6/9', rootMidi: 52, bassMidi: 40, intervals: [0, 4, 9, 14] },
      ],
      [
        { symbol: 'Bm9', rootMidi: 59, bassMidi: 47, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'C#m7', rootMidi: 49, bassMidi: 37, intervals: [0, 3, 7, 10] },
        { symbol: 'Dmaj9', rootMidi: 50, bassMidi: 38, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'E13', rootMidi: 52, bassMidi: 40, intervals: [0, 4, 10, 14, 21] },
      ],
    ],
  },
  bakery: {
    id: 'bakery',
    title: 'Sunday Bakery',
    subtitle: 'Sunny Acoustic Swing',
    bpm: 86,
    filterCutoff: 3000,
    padLevel: 0.1,
    rhodesLevel: 0.24,
    bassLevel: 0.19,
    brushLevel: 0.08,
    melodyProb: 0.76,
    swing: 0.2,
    scaleRoot: 60,
    scaleIntervals: [0, 2, 4, 7, 9, 11, 12, 14, 16],
    progressions: [
      [
        { symbol: 'Cmaj9', rootMidi: 48, bassMidi: 36, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'A7', rootMidi: 57, bassMidi: 45, intervals: [0, 4, 7, 10] },
        { symbol: 'Dm9', rootMidi: 50, bassMidi: 38, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'G13', rootMidi: 55, bassMidi: 43, intervals: [0, 4, 10, 14, 21] },
      ],
      [
        { symbol: 'Em7', rootMidi: 52, bassMidi: 40, intervals: [0, 3, 7, 10] },
        { symbol: 'Am9', rootMidi: 57, bassMidi: 45, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Fmaj9', rootMidi: 53, bassMidi: 41, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'G9sus4', rootMidi: 55, bassMidi: 43, intervals: [0, 5, 7, 10, 14] },
      ],
    ],
  },
  cathedral: {
    id: 'cathedral',
    title: 'Cloud Cathedral',
    subtitle: 'Deep Ambient Pads',
    bpm: 56,
    filterCutoff: 1700,
    padLevel: 0.24,
    rhodesLevel: 0.14,
    bassLevel: 0.15,
    brushLevel: 0.015,
    melodyProb: 0.38,
    swing: 0.05,
    scaleRoot: 62,
    scaleIntervals: [0, 2, 4, 7, 9, 11, 12, 14, 19],
    progressions: [
      [
        { symbol: 'Dmaj9', rootMidi: 50, bassMidi: 38, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'Bm11', rootMidi: 59, bassMidi: 47, intervals: [0, 3, 7, 10, 17] },
        { symbol: 'Gmaj7#11', rootMidi: 55, bassMidi: 43, intervals: [0, 4, 11, 14, 18] },
        { symbol: 'A6/9', rootMidi: 57, bassMidi: 45, intervals: [0, 4, 9, 14] },
      ],
      [
        { symbol: 'F#m11', rootMidi: 54, bassMidi: 42, intervals: [0, 3, 7, 10, 17] },
        { symbol: 'Gmaj9', rootMidi: 55, bassMidi: 43, intervals: [0, 4, 7, 11, 14] },
        { symbol: 'Em9', rootMidi: 52, bassMidi: 40, intervals: [0, 3, 7, 10, 14] },
        { symbol: 'Dsus2', rootMidi: 50, bassMidi: 38, intervals: [0, 2, 7, 14] },
      ],
    ],
  },
  ...(EXTRA_MOODS as Record<ExtraMood, MusicMoodConfig>),
};

export const MUSIC_MOOD_OPTIONS: { id: MusicMood; label: string; bpm?: number; vibe?: string }[] = [
  { id: 'auto', label: 'Auto', vibe: 'Follows time of day' },
  { id: 'dawn', label: 'Morning Mist', bpm: 68, vibe: 'Dawn Rhodes' },
  { id: 'day', label: 'Bossa Skyway', bpm: 88, vibe: 'Sunny Bossa' },
  { id: 'sunset', label: 'Amber Lounge', bpm: 74, vibe: 'Neo-Soul' },
  { id: 'night', label: 'Midnight Velvet', bpm: 60, vibe: 'Nocturnal Lo-Fi' },
  { id: 'espresso', label: 'Morning Espresso', bpm: 84, vibe: 'Café Trio' },
  { id: 'kyoto', label: 'Kyoto Garden', bpm: 64, vibe: 'Sakura Zen' },
  { id: 'rainy', label: 'Rainy Window', bpm: 66, vibe: 'Tape Lo-Fi' },
  { id: 'harbor', label: 'Harbor Breeze', bpm: 92, vibe: 'Coastal Jazz' },
  { id: 'funk', label: 'Rooftop Groove', bpm: 98, vibe: 'City Funk' },
  { id: 'alpine', label: 'Alpine Echo', bpm: 70, vibe: 'Mountain Piano' },
  { id: 'noir', label: 'Velvet Noir', bpm: 58, vibe: 'Detective Jazz' },
  { id: 'waltz', label: 'Starlight Waltz', bpm: 76, vibe: 'Dreamy Ballad' },
  { id: 'autumn', label: 'Autumn Blvd', bpm: 72, vibe: 'Warm Lo-Fi' },
  { id: 'neon', label: 'Neon Skyline', bpm: 96, vibe: 'Synth-Jazz' },
  { id: 'bakery', label: 'Sunday Bakery', bpm: 86, vibe: 'Acoustic Swing' },
  { id: 'cathedral', label: 'Cloud Cathedral', bpm: 56, vibe: 'Ambient Pads' },
  ...EXTRA_OPTIONS,
];

type MusicListener = (snapshot: MusicStateSnapshot) => void;

class AdaptiveJazzEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delayWet: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbWet: GainNode | null = null;

  private crackleNode: AudioBufferSourceNode | null = null;
  private crackleGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private mood: MusicMood = 'auto';
  private dayPhase: DayPhase = 'dawn';
  private snowAmount = 0;
  private volume = 0.65;
  private vinylCrackle = true;

  private timerId: number | null = null;
  private progIndex = 0;
  private chordIndex = 0;
  private beatInBar = 0;
  private currentChordSymbol = 'Fmaj9';

  private listeners = new Set<MusicListener>();

  public subscribe(listener: MusicListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public getSnapshot(): MusicStateSnapshot {
    const activeMood = resolveMusicMood(this.mood, this.dayPhase);
    const cfg = MUSIC_MOODS[activeMood];
    return {
      isPlaying: this.isPlaying,
      mood: this.mood,
      activeMood,
      trackTitle: cfg.title,
      subtitle: cfg.subtitle,
      currentChord: this.currentChordSymbol,
      bpm: cfg.bpm,
      beatIndex: this.beatInBar,
      volume: this.volume,
      vinylCrackle: this.vinylCrackle,
    };
  }

  private initGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2200;
      filter.Q.value = 0.6;

      const master = ctx.createGain();
      master.gain.value = this.volume * 0.6;

      // Subtle stereo-style tape echo
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.36;
      const fb = ctx.createGain();
      fb.gain.value = 0.28;
      const dWet = ctx.createGain();
      dWet.gain.value = 0.22;

      // Soft club room impulse response (generated procedurally)
      const irLen = Math.floor(ctx.sampleRate * 2.2);
      const irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = irBuf.getChannelData(ch);
        for (let i = 0; i < irLen; i++) {
          const decay = Math.pow(1 - i / irLen, 2.7);
          data[i] = (Math.random() * 2 - 1) * decay * 0.45;
        }
      }
      const reverb = ctx.createConvolver();
      reverb.buffer = irBuf;
      const rWet = ctx.createGain();
      rWet.gain.value = 0.32;

      // Reusable noise buffer for brushed drums & vinyl crackle
      const nLen = ctx.sampleRate * 3;
      const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const nData = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) {
        nData[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = nBuf;

      // Routing: instruments -> filter -> dry master + delay + reverb -> destination
      filter.connect(master);
      filter.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(dWet);
      dWet.connect(master);

      filter.connect(reverb);
      reverb.connect(rWet);
      rWet.connect(master);

      master.connect(ctx.destination);

      this.masterFilter = filter;
      this.masterGain = master;
      this.delayNode = delay;
      this.delayFeedback = fb;
      this.delayWet = dWet;
      this.reverbNode = reverb;
      this.reverbWet = rWet;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private updateCrackle() {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const shouldPlay = this.isPlaying && this.vinylCrackle;
    if (shouldPlay && !this.crackleNode) {
      const len = this.ctx.sampleRate * 4;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        // Sparse warm dust pops + faint tape hiss
        const hiss = (Math.random() * 2 - 1) * 0.008;
        const pop = Math.random() < 0.00055 ? (Math.random() * 2 - 1) * 0.42 : 0;
        data[i] = hiss + pop;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.09;

      src.connect(hp);
      hp.connect(gain);
      gain.connect(this.masterGain);
      src.start();
      this.crackleNode = src;
      this.crackleGain = gain;
    } else if (this.crackleGain && this.ctx) {
      const target = shouldPlay ? 0.09 : 0;
      this.crackleGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
  }

  public setPlaying(playing: boolean) {
    if (playing === this.isPlaying) return;
    this.isPlaying = playing;
    if (playing) {
      const ctx = this.initGraph();
      if (!ctx) {
        this.isPlaying = false;
        this.emit();
        return;
      }
      this.applyMoodFilter();
      this.updateCrackle();
      this.scheduleNextBeat(true);
    } else {
      if (this.timerId !== null) {
        window.clearTimeout(this.timerId);
        this.timerId = null;
      }
      this.updateCrackle();
    }
    this.emit();
  }

  public togglePlaying() {
    this.setPlaying(!this.isPlaying);
  }

  public setMood(mood: MusicMood) {
    this.mood = mood;
    this.progIndex = 0;
    this.chordIndex = 0;
    this.applyMoodFilter();
    if (this.isPlaying) {
      this.scheduleNextBeat(true);
    }
    this.emit();
  }

  public setDayPhase(phase: DayPhase) {
    const prevResolved = resolveMusicMood(this.mood, this.dayPhase);
    this.dayPhase = phase;
    const nextResolved = resolveMusicMood(this.mood, phase);
    if (prevResolved !== nextResolved) {
      this.progIndex = 0;
      this.chordIndex = 0;
      this.applyMoodFilter();
      this.emit();
    }
  }

  public setSnowAmount(snow: number) {
    this.snowAmount = Math.max(0, Math.min(1, snow));
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.6, this.ctx.currentTime, 0.08);
    }
    this.emit();
  }

  public setVinylCrackle(enabled: boolean) {
    this.vinylCrackle = enabled;
    this.updateCrackle();
    this.emit();
  }

  public skipProgression() {
    const cfg = MUSIC_MOODS[resolveMusicMood(this.mood, this.dayPhase)];
    this.progIndex = (this.progIndex + 1) % cfg.progressions.length;
    this.chordIndex = 0;
    this.beatInBar = 0;
    if (this.isPlaying) {
      this.scheduleNextBeat(true);
    }
    this.emit();
  }

  public nextTrack() {
    const trackIds = Object.keys(MUSIC_MOODS) as ResolvedMusicMood[];
    const current = resolveMusicMood(this.mood, this.dayPhase);
    const idx = trackIds.indexOf(current);
    const next = trackIds[(idx + 1) % trackIds.length];
    this.setMood(next);
  }

  public prevTrack() {
    const trackIds = Object.keys(MUSIC_MOODS) as ResolvedMusicMood[];
    const current = resolveMusicMood(this.mood, this.dayPhase);
    const idx = trackIds.indexOf(current);
    const prev = trackIds[(idx - 1 + trackIds.length) % trackIds.length];
    this.setMood(prev);
  }

  private applyMoodFilter() {
    if (!this.ctx || !this.masterFilter) return;
    const cfg = MUSIC_MOODS[resolveMusicMood(this.mood, this.dayPhase)];
    this.masterFilter.frequency.setTargetAtTime(cfg.filterCutoff, this.ctx.currentTime, 0.8);
    if (this.delayNode) {
      const eighth = (60 / cfg.bpm) * 0.75;
      this.delayNode.delayTime.setTargetAtTime(Math.min(0.65, eighth), this.ctx.currentTime, 0.4);
    }
    if (this.delayFeedback && this.delayWet && this.reverbWet) {
      this.delayFeedback.gain.setTargetAtTime(cfg.id === 'night' ? 0.34 : 0.24, this.ctx.currentTime, 0.5);
      this.delayWet.gain.setTargetAtTime(cfg.id === 'night' ? 0.28 : 0.18, this.ctx.currentTime, 0.5);
      this.reverbWet.gain.setTargetAtTime(cfg.id === 'day' ? 0.24 : 0.38, this.ctx.currentTime, 0.5);
    }
  }

  private scheduleNextBeat(immediate = false) {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (!this.isPlaying) return;

    const run = () => {
      if (!this.isPlaying || !this.ctx || !this.masterFilter) return;
      const cfg = MUSIC_MOODS[resolveMusicMood(this.mood, this.dayPhase)];
      const prog = cfg.progressions[this.progIndex % cfg.progressions.length];
      const chord = prog[this.chordIndex % prog.length];
      this.currentChordSymbol = chord.symbol;

      const beatSec = 60 / cfg.bpm;
      const now = this.ctx.currentTime;

      // Beat 0: lush Rhodes chord + ambient pad + root upright bass
      if (this.beatInBar === 0) {
        this.playAmbientPad(chord, beatSec * 4.4, cfg.padLevel, now);
        this.playRhodesChord(chord, beatSec * 3.8, cfg.rhodesLevel, now);
        this.playUprightBass(chord.bassMidi, beatSec * 1.9, cfg.bassLevel, now);
        if (this.snowAmount > 0.35) {
          this.playCelestaSparkle(cfg, now + beatSec * 0.5);
        }
      }

      // Beat 2: gentle bossa/jazz re-comp + passing bass note
      if (this.beatInBar === 2) {
        const compTime = now + (cfg.id === 'day' ? beatSec * 0.5 : 0);
        this.playRhodesChord(chord, beatSec * 1.7, cfg.rhodesLevel * 0.55, compTime);
        const fifthMidi = chord.bassMidi + (Math.random() > 0.35 ? 7 : 5);
        this.playUprightBass(fifthMidi, beatSec * 1.6, cfg.bassLevel * 0.85, now);
      }

      // Gentle brushed percussion (quiet, cozy, never harsh)
      if (this.beatInBar === 1 || this.beatInBar === 3) {
        this.playBrushTick(cfg.brushLevel, now, this.beatInBar === 3);
      } else if (cfg.id === 'day') {
        this.playBrushTick(cfg.brushLevel * 0.55, now + beatSec * 0.5, false);
      }

      // Sparse melodic Rhodes / vibraphone improvisation
      if (Math.random() < cfg.melodyProb) {
        const swingOff = this.beatInBar % 2 === 1 ? beatSec * cfg.swing : 0;
        this.playMelodyNote(cfg, now + swingOff, beatSec * 1.4);
      }

      this.emit();

      // Advance beat & chord progression
      this.beatInBar = (this.beatInBar + 1) % 4;
      if (this.beatInBar === 0) {
        this.chordIndex++;
        if (this.chordIndex >= prog.length) {
          this.chordIndex = 0;
          if (Math.random() > 0.35) {
            this.progIndex = (this.progIndex + 1) % cfg.progressions.length;
          }
        }
      }

      const nextMs = Math.max(250, beatSec * 1000);
      this.timerId = window.setTimeout(run, nextMs);
    };

    if (immediate) {
      run();
    } else {
      const cfg = MUSIC_MOODS[resolveMusicMood(this.mood, this.dayPhase)];
      this.timerId = window.setTimeout(run, (60 / cfg.bpm) * 1000);
    }
  }

  private playAmbientPad(chord: JazzChord, duration: number, level: number, now: number) {
    if (!this.ctx || !this.masterFilter) return;
    const padGain = this.ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padGain.gain.linearRampToValueAtTime(level, now + 0.85);
    padGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.linearRampToValueAtTime(980, now + duration * 0.45);
    lp.Q.value = 1.4;

    padGain.connect(lp);
    lp.connect(this.masterFilter);

    chord.intervals.slice(0, 4).forEach((interval) => {
      const freq = midiToFrequency(chord.rootMidi + interval);
      [-3, 3].forEach((detune) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(detune, now);
        const og = this.ctx.createGain();
        og.gain.value = 0.24;
        osc.connect(og);
        og.connect(padGain);
        osc.start(now);
        osc.stop(now + duration + 0.15);
      });
    });
  }

  private playRhodesChord(chord: JazzChord, duration: number, level: number, now: number) {
    if (!this.ctx || !this.masterFilter) return;
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(level, now);
    bus.connect(this.masterFilter);

    chord.intervals.forEach((interval, i) => {
      if (!this.ctx) return;
      const delay = i * 0.032; // soft humanized finger-roll
      const freq = midiToFrequency(chord.rootMidi + interval + 12);

      const carrier = this.ctx.createOscillator();
      const tine = this.ctx.createOscillator();
      carrier.type = 'sine';
      tine.type = 'triangle';

      const drift = (Math.random() - 0.5) * 6; // subtle tape wow/flutter
      carrier.frequency.setValueAtTime(freq, now + delay);
      carrier.detune.setValueAtTime(drift, now + delay);
      tine.frequency.setValueAtTime(freq * 2, now + delay);
      tine.detune.setValueAtTime(drift * 0.5, now + delay);

      const noteGain = this.ctx.createGain();
      noteGain.gain.setValueAtTime(0.0001, now + delay);
      noteGain.gain.linearRampToValueAtTime(0.16, now + delay + 0.022);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);

      const tineGain = this.ctx.createGain();
      tineGain.gain.setValueAtTime(0.0001, now + delay);
      tineGain.gain.linearRampToValueAtTime(0.045, now + delay + 0.01);
      tineGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.55);

      carrier.connect(noteGain);
      tine.connect(tineGain);
      tineGain.connect(noteGain);
      noteGain.connect(bus);

      carrier.start(now + delay);
      tine.start(now + delay);
      carrier.stop(now + delay + duration + 0.1);
      tine.stop(now + delay + 0.65);
    });
  }

  private playUprightBass(midi: number, duration: number, level: number, now: number) {
    if (!this.ctx || !this.masterFilter) return;
    const freq = midiToFrequency(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const warmth = this.ctx.createOscillator();
    warmth.type = 'triangle';
    warmth.frequency.setValueAtTime(freq * 2, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(level, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const wg = this.ctx.createGain();
    wg.gain.value = 0.18;

    osc.connect(g);
    warmth.connect(wg);
    wg.connect(g);
    g.connect(this.masterFilter);

    osc.start(now);
    warmth.start(now);
    osc.stop(now + duration + 0.08);
    warmth.stop(now + duration + 0.08);
  }

  private playBrushTick(level: number, now: number, softAccent: boolean) {
    if (!this.ctx || !this.masterFilter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = softAccent ? 4600 : 3200;
    bp.Q.value = 2.2;

    const g = this.ctx.createGain();
    const len = softAccent ? 0.16 : 0.09;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(level, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + len);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterFilter);

    src.start(now, Math.random() * 1.5, len + 0.05);
  }

  private playMelodyNote(cfg: MusicMoodConfig, now: number, duration: number) {
    if (!this.ctx || !this.masterFilter) return;
    const idx = Math.floor(Math.random() * cfg.scaleIntervals.length);
    const octaveShift = Math.random() > 0.72 ? 12 : 0;
    const freq = midiToFrequency(cfg.scaleRoot + cfg.scaleIntervals[idx] + octaveShift);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(this.masterFilter);
    osc.start(now);
    osc.stop(now + duration + 0.08);
  }

  private playCelestaSparkle(cfg: MusicMoodConfig, now: number) {
    if (!this.ctx || !this.masterFilter) return;
    const idx = Math.floor(Math.random() * cfg.scaleIntervals.length);
    const freq = midiToFrequency(cfg.scaleRoot + cfg.scaleIntervals[idx] + 24);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.04, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    osc.connect(g);
    g.connect(this.masterFilter);
    osc.start(now);
    osc.stop(now + 1.3);
  }
}

export const musicEngine = new AdaptiveJazzEngine();
