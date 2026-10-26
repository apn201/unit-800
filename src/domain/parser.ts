import { lexiconByAlias } from './lexicon';
import type { Vote } from './types';

export interface ChatMessage { id: string; userId: string; displayName: string; text: string; at: number; isBot?: boolean; isBroadcaster?: boolean; }

export function normalizeCommand(input: string): string | undefined {
  const normalized = input.normalize('NFKC').trim();
  if (!normalized.startsWith('!') || normalized.startsWith('! ')) return undefined;
  const phrase = normalized.slice(1).trim().replace(/\s+/g, ' ').toLowerCase();
  if (!phrase || phrase.length > 64 || /[\u0000-\u001F\u007F]/.test(phrase)) return undefined;
  return phrase;
}

export function parseChatMessage(message: ChatMessage, allowBroadcasterVotes = false): Vote | undefined {
  if (message.isBot || (message.isBroadcaster && !allowBroadcasterVotes)) return undefined;
  const alias = normalizeCommand(message.text);
  if (!alias) return undefined;
  const entry = lexiconByAlias.get(alias);
  if (!entry) return undefined;
  return { userId: message.userId, displayName: message.displayName, alias, action: entry.action, special: entry.special, at: message.at };
}
