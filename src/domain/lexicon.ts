import type { LexiconEntry } from './types';

export const lexicon: LexiconEntry[] = [
  ['attack', 'ATTACK'], ['fight', 'ATTACK'], ['hit', 'ATTACK'], ['shoot', 'ATTACK'], ['smash', 'ATTACK'], ['leeroy', 'ATTACK', 'LEEROY'],
  ['move', 'MOVE'], ['go', 'MOVE'], ['run', 'MOVE'], ['advance', 'MOVE'], ['push forward', 'MOVE'],
  ['look', 'INSPECT'], ['inspect', 'INSPECT'], ['examine', 'INSPECT'], ['check it', 'INSPECT'],
  ['use', 'USE'], ['interact', 'USE'], ['activate', 'USE'], ['equip', 'USE'],
  ['evade', 'EVADE'], ['dodge', 'EVADE'], ['retreat', 'EVADE'], ['escape', 'EVADE'],
  ['wait', 'WAIT'], ['hold', 'WAIT'], ['stand still', 'WAIT'],
  ['hide', 'HIDE'], ['sneak', 'HIDE'], ['duck', 'HIDE'],
  ['talk', 'COMMUNICATE'], ['communicate', 'COMMUNICATE'], ['negotiate', 'COMMUNICATE'],
  ['sing', 'SING'], ['sing a song', 'SING'], ['dance', 'DANCE'], ['boogie', 'DANCE'],
  ['narrate', 'NARRATE'], ['commentate', 'NARRATE'], ['act', 'ACT'], ['perform', 'ACT'],
  ['compliment', 'COMPLIMENT'], ['praise', 'COMPLIMENT'], ['thank', 'THANK'], ['thanks', 'THANK'],
  ['apologize', 'APOLOGIZE'], ['sorry', 'APOLOGIZE'], ['confess', 'CONFESS'], ['admit it', 'CONFESS'],
  ['panic', 'PANIC'], ['freak out', 'PANIC'], ['boast', 'BOAST'], ['flex', 'BOAST'],
  ['review', 'REVIEW'], ['rate it', 'REVIEW'], ['improvise', 'IMPROVISE'], ['wing it', 'IMPROVISE'],
  ['xyzzy', 'INSPECT', 'XYZZY'], ['sudo', 'USE', 'SUDO'], ['gg', 'COMMUNICATE', 'GG'], ['skillissue', 'PANIC', 'SKILL_ISSUE'],
].map(([alias, action, special]) => ({ alias, action, special })) as LexiconEntry[];

export const lexiconByAlias = new Map(lexicon.map((entry) => [entry.alias, entry]));
