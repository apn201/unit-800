import { describe, expect, it } from 'vitest';
import { videoShowcase } from './videoDirector';
import { parseChatMessage } from '../domain/parser';

describe('video director', () => {
  it('uses original mixed traffic and produces a deterministic Leeroy ATTACK majority', () => {
    expect(videoShowcase.some(({ message }) => !message.text.startsWith('!'))).toBe(true);
    const votes = new Map<string, string>();
    for (const { message } of videoShowcase) {
      const vote = parseChatMessage(message);
      if (vote) votes.set(vote.userId, vote.action);
    }
    expect([...votes.values()].filter((action) => action === 'ATTACK')).toHaveLength(5);
    expect(votes.get('sol')).toBe('INSPECT');
  });
});
