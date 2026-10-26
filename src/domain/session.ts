import { synthesize } from './consensus';
import type { Outcome, RoundResult, Session, Vote } from './types';

const commentFor: Record<Outcome, string> = {
  EXECUTED: 'DIRECTIVE EXECUTED. NO FURTHER COMPETENCE INFERRED.',
  FAILED: 'DIRECTIVE FAILED. EXPECTED PERFORMANCE CONFIRMED.',
  UNCONFIRMED: 'OPERATOR REPORT NOT DETECTED.',
  VETOED: 'EXECUTIVE PRIVILEGE DETECTED. DEMOCRACY TEMPORARILY SUSPENDED.',
  NO_CONSENSUS: 'NO CONSENSUS. ORGANIC INPUT REMAINS INSUFFICIENT.',
};

export const initialSession = (): Session => ({
  phase: 'READY', round: 0, votes: {}, score: { executed: 0, attempted: 0, streak: 0, bestStreak: 0 },
  vetoes: 1, commandWindowMs: 20_000, executionMs: 15_000, vetoRechargeMs: 3_600_000, vetoRechargeProgressMs: 0,
  allowBroadcasterVotes: false, recentActions: [], recentModifierIds: [], recentActivity: [], history: [],
});

export type SessionEvent =
  | { type: 'START'; now: number }
  | { type: 'VOTE'; vote: Vote }
  | { type: 'CLOSE_WINDOW'; now: number }
  | { type: 'TICK'; now: number }
  | { type: 'REPORT'; outcome: Extract<Outcome, 'EXECUTED' | 'FAILED'>; now: number }
  | { type: 'VETO'; now: number }
  | { type: 'CONFIGURE'; commandWindowMs?: number; executionMs?: number; vetoRechargeMs?: number; allowBroadcasterVotes?: boolean }
  | { type: 'PAUSE'; now: number }
  | { type: 'RESUME'; now: number }
  | { type: 'RESET' };

function beginWindow(state: Session, now: number): Session {
  return { ...state, phase: 'COMMAND_WINDOW', round: state.round + 1, votes: {}, directive: undefined, result: undefined, recentActivity: [], deadline: now + state.commandWindowMs, lastActiveAt: now };
}

function beginSynthesis(state: Session, now: number): Session {
  const votes = Object.values(state.votes);
  return { ...state, phase: 'SYNTHESIS', deadline: now + 950, directive: synthesize(votes, state.recentActions, state.recentModifierIds) };
}

function endRound(state: Session, outcome: Outcome, now: number): Session {
  const result: RoundResult = { outcome, comment: commentFor[outcome] };
  const attempted = outcome === 'NO_CONSENSUS' ? state.score.attempted : state.score.attempted + 1;
  const executed = outcome === 'EXECUTED' ? state.score.executed + 1 : state.score.executed;
  const streak = outcome === 'EXECUTED' ? state.score.streak + 1 : outcome === 'VETOED' || outcome === 'NO_CONSENSUS' ? state.score.streak : 0;
  const action = state.directive?.action;
  return { ...state, phase: 'RESULT', deadline: now + 2200, result, score: { executed, attempted, streak, bestStreak: Math.max(state.score.bestStreak, streak) }, recentActions: action && action !== 'WAIT' ? [...state.recentActions.slice(-4), action as never] : state.recentActions, recentModifierIds: state.directive ? [...state.recentModifierIds.slice(-4), state.directive.modifierId] : state.recentModifierIds, history: [...state.history.slice(-11), { round: state.round, action: state.directive?.action ?? 'WAIT', modifier: state.directive?.modifier ?? '', voteCount: Object.keys(state.votes).length, outcome, at: now }] };
}

function accrueVeto(state: Session, now: number): Session {
  if (state.phase === 'READY' || state.phase === 'PAUSED' || state.vetoes > 0) return { ...state, lastActiveAt: now };
  const progress = state.vetoRechargeProgressMs + Math.max(0, now - (state.lastActiveAt ?? now));
  return progress >= state.vetoRechargeMs ? { ...state, vetoes: 1, vetoRechargeProgressMs: 0, lastActiveAt: now } : { ...state, vetoRechargeProgressMs: progress, lastActiveAt: now };
}

export function reduceSession(state: Session, event: SessionEvent): Session {
  switch (event.type) {
    case 'START': return state.phase === 'READY' ? beginWindow(state, event.now) : state;
    case 'VOTE':
      if (state.phase !== 'COMMAND_WINDOW') return state;
      return { ...state, votes: { ...state.votes, [event.vote.userId]: event.vote }, recentActivity: [event.vote, ...state.recentActivity.filter((v) => v.userId !== event.vote.userId)].slice(0, 4) };
    case 'CLOSE_WINDOW': return state.phase === 'COMMAND_WINDOW' ? beginSynthesis(state, event.now) : state;
    case 'TICK': {
      const advanced = accrueVeto(state, event.now);
      if (!advanced.deadline || event.now < advanced.deadline) return advanced;
      if (advanced.phase === 'COMMAND_WINDOW') return beginSynthesis(advanced, event.now);
      if (advanced.phase === 'SYNTHESIS') return { ...advanced, phase: 'EXECUTION', deadline: event.now + advanced.executionMs };
      if (advanced.phase === 'EXECUTION') return endRound(advanced, advanced.directive?.consensusLabel === 'NO CONSENSUS' ? 'NO_CONSENSUS' : 'UNCONFIRMED', event.now);
      if (advanced.phase === 'RESULT') return beginWindow(advanced, event.now);
      return advanced;
    }
    case 'REPORT': return state.phase === 'EXECUTION' ? endRound(state, event.outcome, event.now) : state;
    case 'VETO': return state.phase === 'EXECUTION' && state.vetoes > 0 ? endRound({ ...state, vetoes: state.vetoes - 1, vetoRechargeProgressMs: 0, lastActiveAt: event.now }, 'VETOED', event.now) : state;
    case 'PAUSE':
      return state.phase !== 'PAUSED' && state.deadline ? { ...accrueVeto(state, event.now), resumePhase: state.phase, phase: 'PAUSED', remainingMs: Math.max(0, state.deadline - event.now), deadline: undefined } : state;
    case 'RESUME':
      return state.phase === 'PAUSED' && state.resumePhase ? { ...state, phase: state.resumePhase, deadline: event.now + (state.remainingMs ?? 0), resumePhase: undefined, remainingMs: undefined, lastActiveAt: event.now } : state;
    case 'CONFIGURE': return { ...state, ...Object.fromEntries(Object.entries({ commandWindowMs: event.commandWindowMs, executionMs: event.executionMs, vetoRechargeMs: event.vetoRechargeMs, allowBroadcasterVotes: event.allowBroadcasterVotes }).filter(([, value]) => value !== undefined)) };
    case 'RESET': return { ...initialSession(), commandWindowMs: state.commandWindowMs, executionMs: state.executionMs, vetoRechargeMs: state.vetoRechargeMs, allowBroadcasterVotes: state.allowBroadcasterVotes };
  }
}
