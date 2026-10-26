import { describe, expect, it } from 'vitest';
import { synthesize } from './consensus';
import { parseChatMessage } from './parser';
import { initialSession, reduceSession } from './session';
import { validateLexicon } from './lexicon';

const chat = (userId: string, text: string, at = 1) => parseChatMessage({ id: `${userId}-${at}`, userId, displayName: userId, text, at })!;

describe('command parser', () => {
  it('normalizes case and whitespace but rejects a separated prefix', () => {
    expect(chat('a', '!AtTaCk  ').action).toBe('ATTACK');
    expect(parseChatMessage({ id: 'x', userId: 'x', displayName: 'x', text: '! attack', at: 1 })).toBeUndefined();
  });
});

describe('consensus synthesis', () => {
  it('validates the version-controlled lexicon and its named triggers', () => expect(validateLexicon()).toEqual([]));
  it('uses unique final votes and exposes dissent', () => {
    const result = synthesize([chat('a', '!attack'), chat('b', '!attack'), chat('c', '!wait')]);
    expect(result.action).toBe('ATTACK');
    expect(result.consensusLabel).toContain('67%');
  });
  it('activates leeroy only when attack wins', () => {
    const result = synthesize([chat('a', '!leeroy'), chat('b', '!attack'), chat('c', '!wait')]);
    expect(result.trigger).toBe('LEEROY');
    expect(result.modifier).toContain('GUNS BLAZING');
  });
  it('returns an honest empty round', () => expect(synthesize([]).consensusLabel).toBe('NO CONSENSUS'));
});

describe('round session', () => {
  it('replaces a viewer vote and reports unconfirmed after execution timeout', () => {
    let state = reduceSession(initialSession(), { type: 'START', now: 0 });
    state = reduceSession(state, { type: 'VOTE', vote: chat('a', '!attack', 1) });
    state = reduceSession(state, { type: 'VOTE', vote: chat('a', '!sing', 2) });
    state = reduceSession(state, { type: 'CLOSE_WINDOW', now: 3 });
    expect(Object.keys(state.votes)).toHaveLength(1);
    state = reduceSession(state, { type: 'TICK', now: 1000 });
    state = reduceSession(state, { type: 'TICK', now: 16001 });
    expect(state.result?.outcome).toBe('UNCONFIRMED');
  });
  it('preserves a streak on veto', () => {
    const start = { ...initialSession(), phase: 'EXECUTION' as const, directive: { action: 'SING', modifier: 'X', modifierId: 'test', consensusLabel: 'X', winnerShare: 1, dissentShare: 0 }, deadline: 10, score: { executed: 3, attempted: 3, streak: 3, bestStreak: 3 } };
    const ended = reduceSession(start, { type: 'VETO', now: 2 });
    expect(ended.score.streak).toBe(3);
    expect(ended.vetoes).toBe(0);
  });
  it('preserves time through pause and only replenishes vetoes during active time', () => {
    let state = reduceSession(initialSession(), { type: 'START', now: 0 });
    state = reduceSession({ ...state, vetoes: 0, lastActiveAt: 0 }, { type: 'PAUSE', now: 1000 });
    const paused = reduceSession(state, { type: 'TICK', now: 3_700_000 });
    expect(paused.vetoes).toBe(0);
    const resumed = reduceSession(paused, { type: 'RESUME', now: 3_700_000 });
    const charged = reduceSession(resumed, { type: 'TICK', now: 7_300_000 });
    expect(charged.vetoes).toBe(1);
    expect(resumed.deadline).toBe(3_719_000);
  });
});
