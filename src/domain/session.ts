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
  vetoes: 1, commandWindowMs: 20_000, executionMs: 15_000, recentActions: [], recentActivity: [],
});

export type SessionEvent =
  | { type: 'START'; now: number }
  | { type: 'VOTE'; vote: Vote }
  | { type: 'CLOSE_WINDOW'; now: number }
  | { type: 'TICK'; now: number }
  | { type: 'REPORT'; outcome: Extract<Outcome, 'EXECUTED' | 'FAILED'>; now: number }
  | { type: 'VETO'; now: number }
  | { type: 'PAUSE'; now: number }
  | { type: 'RESUME'; now: number }
  | { type: 'RESET' };

function beginWindow(state: Session, now: number): Session {
  return { ...state, phase: 'COMMAND_WINDOW', round: state.round + 1, votes: {}, directive: undefined, result: undefined, recentActivity: [], deadline: now + state.commandWindowMs };
}

function beginSynthesis(state: Session, now: number): Session {
  const votes = Object.values(state.votes);
  return { ...state, phase: 'SYNTHESIS', deadline: now + 950, directive: synthesize(votes, state.recentActions) };
}

function endRound(state: Session, outcome: Outcome, now: number): Session {
  const result: RoundResult = { outcome, comment: commentFor[outcome] };
  const attempted = outcome === 'NO_CONSENSUS' ? state.score.attempted : state.score.attempted + 1;
  const executed = outcome === 'EXECUTED' ? state.score.executed + 1 : state.score.executed;
  const streak = outcome === 'EXECUTED' ? state.score.streak + 1 : outcome === 'VETOED' || outcome === 'NO_CONSENSUS' ? state.score.streak : 0;
  const action = state.directive?.action;
  return { ...state, phase: 'RESULT', deadline: now + 2200, result, score: { executed, attempted, streak, bestStreak: Math.max(state.score.bestStreak, streak) }, recentActions: action && action !== 'WAIT' ? [...state.recentActions.slice(-4), action as never] : state.recentActions };
}

export function reduceSession(state: Session, event: SessionEvent): Session {
  switch (event.type) {
    case 'START': return state.phase === 'READY' ? beginWindow(state, event.now) : state;
    case 'VOTE':
      if (state.phase !== 'COMMAND_WINDOW') return state;
      return { ...state, votes: { ...state.votes, [event.vote.userId]: event.vote }, recentActivity: [event.vote, ...state.recentActivity.filter((v) => v.userId !== event.vote.userId)].slice(0, 4) };
    case 'CLOSE_WINDOW': return state.phase === 'COMMAND_WINDOW' ? beginSynthesis(state, event.now) : state;
    case 'TICK':
      if (!state.deadline || event.now < state.deadline) return state;
      if (state.phase === 'COMMAND_WINDOW') return beginSynthesis(state, event.now);
      if (state.phase === 'SYNTHESIS') return { ...state, phase: 'EXECUTION', deadline: event.now + state.executionMs };
      if (state.phase === 'EXECUTION') return endRound(state, state.directive?.consensusLabel === 'NO CONSENSUS' ? 'NO_CONSENSUS' : 'UNCONFIRMED', event.now);
      if (state.phase === 'RESULT') return beginWindow(state, event.now);
      return state;
    case 'REPORT': return state.phase === 'EXECUTION' ? endRound(state, event.outcome, event.now) : state;
    case 'VETO': return state.phase === 'EXECUTION' && state.vetoes > 0 ? endRound({ ...state, vetoes: state.vetoes - 1 }, 'VETOED', event.now) : state;
    case 'PAUSE':
      return state.phase !== 'PAUSED' && state.deadline ? { ...state, resumePhase: state.phase, phase: 'PAUSED', remainingMs: Math.max(0, state.deadline - event.now), deadline: undefined } : state;
    case 'RESUME':
      return state.phase === 'PAUSED' && state.resumePhase ? { ...state, phase: state.resumePhase, deadline: event.now + (state.remainingMs ?? 0), resumePhase: undefined, remainingMs: undefined } : state;
    case 'RESET': return initialSession();
  }
}
