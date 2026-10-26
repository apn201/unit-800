import type { Action, Directive, Vote } from './types';

const baseModifiers = {
  clear: ['WITHOUT QUESTION', 'WITH HESITATION', 'AS IF YOUR CAREER DEPENDS ON IT'],
  close: ['WITH AN EXIT STRATEGY', 'WHILE RESOLVING AN INTERNAL CONFLICT', 'AFTER A BRIEF EXISTENTIAL PAUSE'],
  fragmented: ['ORGANIC PRIORITIES REQUIRE RECONCILIATION', 'WITH ABSOLUTELY NO PLAN'],
  single: ['SINGLE OPERATOR INPUT. CONFIDENCE UNVERIFIED'],
} as const;

function choose<T>(options: readonly T[], seed: number): T { return options[Math.abs(seed) % options.length]; }

export function synthesize(votes: Vote[], recentActions: Action[] = []): Directive {
  if (!votes.length) return { action: 'WAIT', modifier: 'ORGANIC INPUT NOT DETECTED', consensusLabel: 'NO CONSENSUS', winnerShare: 0, dissentShare: 0 };
  const counts = new Map<Action, { count: number; latest: number }>();
  for (const vote of votes) {
    const old = counts.get(vote.action) ?? { count: 0, latest: 0 };
    counts.set(vote.action, { count: old.count + 1, latest: Math.max(old.latest, vote.at) });
  }
  const ranked = [...counts.entries()].sort(([actionA, a], [actionB, b]) => b.count - a.count || b.latest - a.latest || actionA.localeCompare(actionB));
  const [winner, winnerData] = ranked[0];
  const total = votes.length;
  const share = winnerData.count / total;
  const secondShare = ranked[1] ? ranked[1][1].count / total : 0;
  const fragmented = ranked.length >= 3 && share < 0.55;
  const leeroy = votes.some((vote) => vote.special === 'LEEROY');
  if (winner === 'ATTACK' && leeroy) return { action: 'ATTACK', modifier: 'ENTER AT THE WORST POSSIBLE MOMENT. GUNS BLAZING.', consensusLabel: `CONSENSUS: ${Math.round(share * 100)}% / DISSENT: ${Math.round((1 - share) * 100)}%`, winnerShare: share, dissentShare: 1 - share, trigger: 'LEEROY' };
  const seed = total + recentActions.length * 7 + winner.charCodeAt(0);
  const group = total === 1 ? 'single' : fragmented ? 'fragmented' : share < 0.6 || share - secondShare < 0.15 ? 'close' : 'clear';
  return {
    action: winner,
    modifier: choose(baseModifiers[group], seed),
    consensusLabel: total === 1 ? 'SINGLE OPERATOR INPUT' : `CONSENSUS: ${Math.round(share * 100)}% / DISSENT: ${Math.round((1 - share) * 100)}%`,
    winnerShare: share,
    dissentShare: 1 - share,
  };
}
