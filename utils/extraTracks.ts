/** Eight original tracks for the built-in synth. No recordings, so no licences to track. */
const SHAPES: Record<string, number[]> = { maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], '13': [0, 4, 10, 14, 21], sus: [0, 5, 10, 14], add9: [0, 4, 7, 14] };
const NOTES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const chords = (line: string) => line.split(' ').map(symbol => {
  const [note, shape] = symbol.split(':');
  const root = 48 + NOTES.indexOf(note);
  return { symbol, rootMidi: root, bassMidi: root - 12, intervals: SHAPES[shape] };
});

// id, title, vibe, bpm, brightness, brush, melody, swing, scale root, progression A, progression B
const LIST = [
  ['lantern', 'Lantern Street', 'Night Market', 78, 2600, 0.08, 0.7, 0.2, 62, 'D:m9 G:13 C:maj9 A:m9', 'F:maj9 E:m9 D:m9 G:sus'],
  ['monsoon', 'Monsoon Window', 'Rain Lo-Fi', 66, 1800, 0.05, 0.5, 0.18, 65, 'F:maj9 D:m9 G:m9 C:13', 'Bb:maj9 A:m9 G:m9 C:sus'],
  ['ferry', 'Sunrise Ferry', 'Bright Harbor', 92, 3400, 0.09, 0.75, 0.12, 67, 'G:add9 D:add9 E:m9 C:maj9', 'C:maj9 D:13 G:maj9 E:m9'],
  ['rooftop', 'Rooftop Garden', 'Soft Waltz', 72, 3000, 0.04, 0.65, 0.1, 64, 'E:maj9 Db:m9 A:maj9 B:sus', 'A:maj9 Ab:m9 Gb:m9 B:13'],
  ['subway', 'Last Subway', 'Deep Night', 58, 1500, 0.03, 0.4, 0.22, 60, 'C:m9 Ab:maj9 F:m9 G:sus', 'Eb:maj9 D:m9 C:m9 Bb:13'],
  ['festival', 'Festival Lights', 'Upbeat Funk', 104, 3800, 0.12, 0.8, 0.14, 69, 'A:m9 D:13 A:m9 E:sus', 'F:maj9 G:13 A:m9 D:13'],
  ['snowfall', 'First Snow', 'Quiet Piano', 54, 2000, 0.01, 0.55, 0.05, 63, 'Eb:maj9 C:m9 Ab:maj9 Bb:sus', 'Ab:maj9 G:m9 F:m9 Bb:13'],
  ['skyport', 'Skyport Glide', 'Airy Electronic', 96, 4200, 0.07, 0.6, 0.08, 71, 'B:m9 G:maj9 D:add9 A:sus', 'E:m9 Gb:m9 G:maj9 A:13'],
] as const;

export type ExtraMood = typeof LIST[number][0];

export const EXTRA_MOODS = Object.fromEntries(LIST.map(([id, title, vibe, bpm, cutoff, brush, melody, swing, root, a, b]) => [id, {
  id, title, subtitle: `${vibe} · Original`, bpm, filterCutoff: cutoff, padLevel: 0.09, rhodesLevel: 0.23, bassLevel: 0.19,
  brushLevel: brush, melodyProb: melody, swing, scaleRoot: root, scaleIntervals: [0, 2, 4, 7, 9, 12, 14, 16],
  progressions: [chords(a), chords(b)],
}]));

export const EXTRA_OPTIONS = LIST.map(([id, label, vibe, bpm]) => ({ id, label, vibe, bpm }));
