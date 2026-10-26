import type { ChatMessage } from '../domain/parser';

export interface DirectorLine { afterMs: number; message: ChatMessage; }

// Deliberately original, synthetic traffic for recordings. It drives the normal parser.
export const videoShowcase: DirectorLine[] = [
  { afterMs: 0, message: { id: 'video-01', userId: 'mira', displayName: 'Mira', text: 'what is this machine doing', at: 0 } },
  { afterMs: 700, message: { id: 'video-02', userId: 'niko', displayName: 'Niko', text: '!attack', at: 0 } },
  { afterMs: 1350, message: { id: 'video-03', userId: 'pax', displayName: 'Pax', text: 'this seems medically unwise', at: 0 } },
  { afterMs: 2050, message: { id: 'video-04', userId: 'rhea', displayName: 'Rhea', text: '!attack', at: 0 } },
  { afterMs: 2800, message: { id: 'video-05', userId: 'sol', displayName: 'Sol', text: '!flee', at: 0 } },
  { afterMs: 3500, message: { id: 'video-06', userId: 'tavi', displayName: 'Tavi', text: '!leeroy', at: 0 } },
  { afterMs: 4300, message: { id: 'video-07', userId: 'uma', displayName: 'Uma', text: '!attack', at: 0 } },
  { afterMs: 5200, message: { id: 'video-08', userId: 'sol', displayName: 'Sol', text: '!look', at: 0 } },
  { afterMs: 6100, message: { id: 'video-09', userId: 'voss', displayName: 'Voss', text: '!attack', at: 0 } },
  { afterMs: 7000, message: { id: 'video-10', userId: 'mira', displayName: 'Mira', text: 'the machine has made a choice', at: 0 } },
];
