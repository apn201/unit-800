export const ACTIONS = [
  'ATTACK', 'MOVE', 'INSPECT', 'USE', 'EVADE', 'WAIT', 'HIDE', 'COMMUNICATE',
  'SING', 'DANCE', 'NARRATE', 'ACT', 'COMPLIMENT', 'THANK', 'APOLOGIZE',
  'CONFESS', 'PANIC', 'BOAST', 'REVIEW', 'IMPROVISE',
] as const;

export type Action = (typeof ACTIONS)[number];
export type Phase = 'READY' | 'COMMAND_WINDOW' | 'SYNTHESIS' | 'EXECUTION' | 'RESULT' | 'PAUSED';
export type Outcome = 'EXECUTED' | 'FAILED' | 'UNCONFIRMED' | 'VETOED' | 'NO_CONSENSUS';
export type CommandCategory = 'game' | 'performance' | 'social' | 'comedy' | 'adventure' | 'meta';
export type ModifierGroup = 'clear' | 'close' | 'fragmented' | 'single';

export interface LexiconEntry { alias: string; action: Action; category: CommandCategory; priority: number; enabled: boolean; special?: 'LEEROY' | 'XYZZY' | 'SUDO' | 'GG' | 'SKILL_ISSUE'; notes?: string; }
export interface Modifier { id: string; text: string; groups: ModifierGroup[]; tone: 'dry' | 'procedural' | 'absurd' | 'heroic' | 'reluctant'; cooldown: number; }
export interface Vote { userId: string; displayName: string; action: Action; alias: string; at: number; special?: LexiconEntry['special']; }
export interface Directive { action: string; modifier: string; modifierId: string; consensusLabel: string; winnerShare: number; dissentShare: number; trigger?: string; }
export interface Score { executed: number; attempted: number; streak: number; bestStreak: number; }
export interface RoundResult { outcome: Outcome; comment: string; }
export interface RoundHistory { round: number; action: string; modifier: string; voteCount: number; outcome: Outcome; at: number; }
export interface Session {
  phase: Phase;
  resumePhase?: Exclude<Phase, 'PAUSED'>;
  deadline?: number;
  remainingMs?: number;
  round: number;
  votes: Record<string, Vote>;
  directive?: Directive;
  result?: RoundResult;
  score: Score;
  vetoes: number;
  commandWindowMs: number;
  executionMs: number;
  vetoRechargeMs: number;
  vetoRechargeProgressMs: number;
  lastActiveAt?: number;
  allowBroadcasterVotes: boolean;
  recentActions: Action[];
  recentModifierIds: string[];
  recentActivity: Vote[];
  history: RoundHistory[];
}
