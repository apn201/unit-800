import type { Action, Directive, Modifier, ModifierGroup, Vote } from './types';

export const modifiers: Modifier[] = [
  { id: 'without-question', text: 'WITHOUT QUESTION', groups: ['clear'], tone: 'procedural', cooldown: 3 },
  { id: 'hesitation', text: 'WITH HESITATION', groups: ['clear', 'close'], tone: 'reluctant', cooldown: 3 },
  { id: 'career', text: 'AS IF YOUR CAREER DEPENDS ON IT', groups: ['clear'], tone: 'heroic', cooldown: 4 },
  { id: 'exit-strategy', text: 'WITH AN EXIT STRATEGY', groups: ['close'], tone: 'dry', cooldown: 3 },
  { id: 'internal-conflict', text: 'WHILE RESOLVING AN INTERNAL CONFLICT', groups: ['close', 'fragmented'], tone: 'absurd', cooldown: 3 },
  { id: 'existential-pause', text: 'AFTER A BRIEF EXISTENTIAL PAUSE', groups: ['close'], tone: 'dry', cooldown: 3 },
  { id: 'organic-priorities', text: 'ORGANIC PRIORITIES REQUIRE RECONCILIATION', groups: ['fragmented'], tone: 'procedural', cooldown: 3 },
  { id: 'no-plan', text: 'WITH ABSOLUTELY NO PLAN', groups: ['fragmented'], tone: 'absurd', cooldown: 3 },
  { id: 'single-input', text: 'SINGLE OPERATOR INPUT. CONFIDENCE UNVERIFIED', groups: ['single'], tone: 'procedural', cooldown: 1 },
];

function choose<T>(options: readonly T[], seed: number): T { return options[Math.abs(seed) % options.length]; }
function specialDirective(winner: Action, votes: Vote[]): Pick<Directive, 'modifier' | 'modifierId' | 'trigger'> | undefined {
  const specials = new Set(votes.map((vote) => vote.special));
  if (winner === 'ATTACK' && specials.has('LEEROY')) return { modifier: 'ENTER AT THE WORST POSSIBLE MOMENT. GUNS BLAZING.', modifierId: 'leeroy', trigger: 'LEEROY' };
  if (winner === 'INSPECT' && specials.has('XYZZY')) return { modifier: 'SEARCH FOR A DOOR THE MACHINE DOES NOT ACKNOWLEDGE.', modifierId: 'xyzzy', trigger: 'XYZZY' };
  if (winner === 'USE' && specials.has('SUDO')) return { modifier: 'WITH UNWARRANTED ADMINISTRATIVE CONFIDENCE.', modifierId: 'sudo', trigger: 'SUDO' };
  if (winner === 'COMMUNICATE' && specials.has('GG')) return { modifier: 'WITH SPORTSMANSHIP OF UNCERTAIN SINCERITY.', modifierId: 'gg', trigger: 'GG' };
  if (winner === 'PANIC' && specials.has('SKILL_ISSUE')) return { modifier: 'THE SYSTEM HAS IDENTIFIED A TRAINING OPPORTUNITY.', modifierId: 'skill-issue', trigger: 'SKILL_ISSUE' };
}

export function synthesize(votes: Vote[], recentActions: Action[] = [], recentModifiers: string[] = []): Directive {
  if (!votes.length) return { action: 'WAIT', modifier: 'ORGANIC INPUT NOT DETECTED', modifierId: 'no-consensus', consensusLabel: 'NO CONSENSUS', winnerShare: 0, dissentShare: 0 };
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
  const special = specialDirective(winner, votes);
  const label = total === 1 ? 'SINGLE OPERATOR INPUT' : `CONSENSUS: ${Math.round(share * 100)}% / DISSENT: ${Math.round((1 - share) * 100)}%`;
  if (special) return { action: winner, ...special, consensusLabel: label, winnerShare: share, dissentShare: 1 - share };
  const seed = total + recentActions.length * 7 + winner.charCodeAt(0);
  const group: ModifierGroup = total === 1 ? 'single' : fragmented ? 'fragmented' : share < 0.6 || share - secondShare < 0.15 ? 'close' : 'clear';
  const eligible = modifiers.filter((modifier) => modifier.groups.includes(group) && !recentModifiers.slice(-modifier.cooldown).includes(modifier.id));
  const selected = choose(eligible.length ? eligible : modifiers.filter((modifier) => modifier.groups.includes(group)), seed);
  return {
    action: winner,
    modifier: selected.text,
    modifierId: selected.id,
    consensusLabel: label,
    winnerShare: share,
    dissentShare: 1 - share,
  };
}
