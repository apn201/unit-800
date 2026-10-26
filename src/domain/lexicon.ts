import { ACTIONS, type Action, type CommandCategory, type LexiconEntry } from './types';

type CatalogRow = { action: Action; category: CommandCategory; aliases: string[]; special?: LexiconEntry['special']; notes?: string };
const rows: CatalogRow[] = [
  { action: 'ATTACK', category: 'game', aliases: ['attack', 'fight', 'hit', 'shoot', 'smash', 'strike', 'charge', 'engage', 'destroy', 'fire', 'blast', 'swing', 'punch', 'kick', 'leeroy'], special: 'LEEROY', notes: 'Direct aggression or game combat.' },
  { action: 'MOVE', category: 'game', aliases: ['move', 'go', 'run', 'advance', 'push forward', 'proceed', 'walk', 'sprint', 'travel', 'head out', 'move out', 'go north', 'go south', 'go east', 'go west'] },
  { action: 'INSPECT', category: 'adventure', aliases: ['look', 'inspect', 'examine', 'check it', 'search', 'observe', 'investigate', 'scan', 'study', 'look closer', 'read it', 'open your eyes', 'xyzzy'], special: 'XYZZY' },
  { action: 'USE', category: 'game', aliases: ['use', 'interact', 'activate', 'equip', 'deploy', 'trigger', 'operate', 'press button', 'try it', 'apply', 'consume', 'sudo'], special: 'SUDO' },
  { action: 'EVADE', category: 'game', aliases: ['evade', 'dodge', 'retreat', 'escape', 'flee', 'back off', 'roll away', 'disengage', 'withdraw', 'avoid it', 'get out'] },
  { action: 'WAIT', category: 'adventure', aliases: ['wait', 'hold', 'stand still', 'pause', 'stop', 'do nothing', 'hold position', 'bide time', 'wait here', 'idle'] },
  { action: 'HIDE', category: 'game', aliases: ['hide', 'sneak', 'duck', 'crouch', 'stealth', 'lay low', 'take cover', 'conceal', 'blend in', 'hide now'] },
  { action: 'COMMUNICATE', category: 'social', aliases: ['talk', 'communicate', 'negotiate', 'speak', 'ask', 'explain', 'announce', 'say hello', 'reply', 'gg'], special: 'GG' },
  { action: 'SING', category: 'performance', aliases: ['sing', 'sing a song', 'hum', 'croon', 'serenade', 'vocalize', 'do a chorus', 'sing now'] },
  { action: 'DANCE', category: 'performance', aliases: ['dance', 'boogie', 'groove', 'shuffle', 'wiggle', 'celebrate dance', 'move to music', 'dance now'] },
  { action: 'NARRATE', category: 'performance', aliases: ['narrate', 'commentate', 'describe', 'documentary voice', 'tell the story', 'voice over', 'recap', 'explain scene'] },
  { action: 'ACT', category: 'performance', aliases: ['act', 'perform', 'roleplay', 'be dramatic', 'monologue', 'commit to bit', 'do a scene', 'emote'] },
  { action: 'COMPLIMENT', category: 'social', aliases: ['compliment', 'praise', 'say nice thing', 'be kind', 'admire', 'flatter', 'give props', 'respect'] },
  { action: 'THANK', category: 'social', aliases: ['thank', 'thanks', 'thank chat', 'show gratitude', 'appreciate', 'say thank you', 'give thanks'] },
  { action: 'APOLOGIZE', category: 'social', aliases: ['apologize', 'sorry', 'say sorry', 'make amends', 'own it', 'ask forgiveness', 'my bad'] },
  { action: 'CONFESS', category: 'comedy', aliases: ['confess', 'admit it', 'tell truth', 'come clean', 'reveal secret', 'be honest', 'admit defeat'] },
  { action: 'PANIC', category: 'comedy', aliases: ['panic', 'freak out', 'scream', 'meltdown', 'lose it', 'alarm', 'skillissue'], special: 'SKILL_ISSUE' },
  { action: 'BOAST', category: 'comedy', aliases: ['boast', 'flex', 'brag', 'declare victory', 'talk big', 'claim greatness', 'victory speech'] },
  { action: 'REVIEW', category: 'meta', aliases: ['review', 'rate it', 'critique', 'assess', 'give verdict', 'analyze', 'score it', 'judge it'] },
  { action: 'IMPROVISE', category: 'comedy', aliases: ['improvise', 'wing it', 'make it up', 'freestyle', 'surprise us', 'adapt', 'do something weird'] },
];

export const lexicon: LexiconEntry[] = rows.flatMap((row) => row.aliases.map((alias) => ({ alias, action: row.action, category: row.category, priority: 0, enabled: true, special: row.special && alias === row.aliases.at(-1) ? row.special : undefined, notes: row.notes })));
export const lexiconByAlias = new Map(lexicon.filter((entry) => entry.enabled).map((entry) => [entry.alias, entry]));

export function validateLexicon(entries = lexicon): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  const specials = new Set<string>();
  for (const entry of entries) {
    const alias = entry.alias.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
    if (alias !== entry.alias || !alias || alias.length > 64) errors.push(`Invalid alias: ${entry.alias}`);
    if (seen.has(alias)) errors.push(`Duplicate alias: ${alias}`);
    seen.add(alias);
    if (!ACTIONS.includes(entry.action)) errors.push(`Unknown action: ${entry.action}`);
    if (entry.special) specials.add(entry.special);
  }
  for (const required of ['LEEROY', 'XYZZY', 'SUDO', 'GG', 'SKILL_ISSUE']) if (!specials.has(required)) errors.push(`Unreachable special trigger: ${required}`);
  return errors;
}
