import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { parseChatMessage } from './domain/parser';
import { initialSession, reduceSession } from './domain/session';
import type { ChatMessage } from './domain/parser';

const scenarios: Record<string, Array<[string, string, string]>> = {
  'Clear consensus': [['u1', 'Ari', '!attack'], ['u2', 'Bea', '!attack'], ['u3', 'Cai', '!attack'], ['u4', 'Dee', '!attack'], ['u5', 'Eli', '!attack'], ['u6', 'Fox', '!attack'], ['u7', 'Gia', '!attack'], ['u8', 'Hal', '!attack'], ['u9', 'Ian', '!attack'], ['u10', 'Jax', '!wait']],
  'Near tie': [['u1', 'Ari', '!attack'], ['u2', 'Bea', '!attack'], ['u3', 'Cai', '!attack'], ['u4', 'Dee', '!evade'], ['u5', 'Eli', '!evade'], ['u6', 'Fox', '!evade']],
  'Leeroy': [['u1', 'Ari', '!leeroy'], ['u2', 'Bea', '!attack'], ['u3', 'Cai', '!attack'], ['u4', 'Dee', '!attack'], ['u5', 'Eli', '!wait']],
  'Performance': [['u1', 'Ari', '!sing'], ['u2', 'Bea', '!sing'], ['u3', 'Cai', '!sing'], ['u4', 'Dee', '!dance']],
};

interface TwitchStatus { configured: boolean; authenticated: boolean; status: 'connected' | 'connecting' | 'disconnected' | 'error'; user?: { login: string; id: string }; }
function loadInitialSession() {
  const session = initialSession();
  try {
    const saved = JSON.parse(localStorage.getItem('unit800-settings') ?? '{}');
    if (Number.isFinite(saved.commandWindowMs)) session.commandWindowMs = saved.commandWindowMs;
    if (Number.isFinite(saved.executionMs)) session.executionMs = saved.executionMs;
    if (Number.isFinite(saved.vetoRechargeMs)) session.vetoRechargeMs = saved.vetoRechargeMs;
    if (typeof saved.allowBroadcasterVotes === 'boolean') session.allowBroadcasterVotes = saved.allowBroadcasterVotes;
  } catch { /* Invalid local preferences are safely ignored. */ }
  return session;
}

function countdown(deadline?: number): string {
  if (!deadline) return '--';
  return `${Math.max(0, Math.ceil((deadline - Date.now()) / 1000)).toString().padStart(2, '0')}`;
}

export default function App() {
  const [session, dispatch] = useReducer(reduceSession, undefined, loadInitialSession);
  const [now, setNow] = useState(Date.now());
  const [manual, setManual] = useState('!attack');
  const [twitch, setTwitch] = useState<TwitchStatus>({ configured: false, authenticated: false, status: 'disconnected' });

  useEffect(() => { const timer = window.setInterval(() => { const tick = Date.now(); setNow(tick); dispatch({ type: 'TICK', now: tick }); }, 100); return () => window.clearInterval(timer); }, []);
  useEffect(() => { localStorage.setItem('unit800-settings', JSON.stringify({ commandWindowMs: session.commandWindowMs, executionMs: session.executionMs, vetoRechargeMs: session.vetoRechargeMs, allowBroadcasterVotes: session.allowBroadcasterVotes })); }, [session.commandWindowMs, session.executionMs, session.vetoRechargeMs, session.allowBroadcasterVotes]);
  useEffect(() => { localStorage.setItem('unit800-session-summary', JSON.stringify({ score: session.score, history: session.history })); }, [session.score, session.history]);
  const submit = useCallback((message: ChatMessage) => { const vote = parseChatMessage(message, session.allowBroadcasterVotes); if (vote) dispatch({ type: 'VOTE', vote }); }, [session.allowBroadcasterVotes]);
  useEffect(() => { fetch('/api/twitch/status').then((response) => response.json()).then(setTwitch).catch(() => setTwitch({ configured: false, authenticated: false, status: 'disconnected' })); }, []);
  useEffect(() => {
    if (!twitch.authenticated) return;
    const events = new EventSource('/api/twitch/events');
    events.addEventListener('status', (event) => setTwitch(JSON.parse(event.data) as TwitchStatus));
    events.addEventListener('chat', (event) => submit(JSON.parse(event.data) as ChatMessage));
    return () => events.close();
  }, [submit, twitch.authenticated]);
  const seconds = useMemo(() => countdown(session.deadline), [session.deadline, now]);
  const votes = Object.values(session.votes);
  const rate = session.score.attempted ? Math.round((session.score.executed / session.score.attempted) * 100) : 0;
  const runScenario = (name: string) => {
    const now = Date.now();
    if (session.phase === 'READY') dispatch({ type: 'START', now });
    scenarios[name].forEach(([userId, displayName, text], index) => submit({ id: `${name}-${index}`, userId, displayName, text, at: now + index }));
  };
  const phaseText = session.phase.replace('_', ' ');
  const directive = session.directive;
  const isOperator = new URLSearchParams(window.location.search).get('view') !== 'hud';
  const transparentOverlay = !isOperator && new URLSearchParams(window.location.search).get('transparent') === '1';
  const liveLabel = twitch.status === 'connected' ? `TWITCH LIVE // ${twitch.user?.login?.toUpperCase()}` : twitch.authenticated ? `TWITCH ${twitch.status.toUpperCase()}` : 'DEMO LINK ACTIVE';

  return <main className={`${isOperator ? 'app operator-app' : 'app hud-only'}${transparentOverlay ? ' overlay-transparent' : ''}`}>
    <section className="hud" aria-label="UNIT 800 stream overlay">
      <header><span>UNIT 800 // REMOTE COMMAND INTERFACE</span><span className="status"><i /> {liveLabel}</span></header>
      <div className="hud-grid"><div className="rail">ROUND {String(session.round).padStart(2, '0')}<br />MODE: {twitch.status === 'connected' ? 'TWITCH' : 'DEMO'}<br />INPUT: {votes.length} UNIQUE</div>
        <div className="directive-area">
          {session.phase === 'READY' && <><p className="eyebrow">AWAITING ORGANIC INPUT</p><h1>STANDBY</h1><p>CHAT COMMANDS THE OPERATOR.</p></>}
          {session.phase === 'COMMAND_WINDOW' && <><p className="eyebrow">COMMAND WINDOW OPEN</p><h1>{seconds}</h1><p>CONSENSUS ACQUISITION IN PROGRESS</p><div className="progress"><b style={{ width: `${Math.min(100, ((session.commandWindowMs - Math.max(0, (session.deadline ?? now) - now)) / session.commandWindowMs) * 100)}%` }} /></div></>}
          {session.phase === 'SYNTHESIS' && <><p className="eyebrow">VOTES FROZEN</p><h1 className="scan">ANALYSING</h1><p>DISSENT PROFILE COMPUTING</p></>}
          {['EXECUTION', 'RESULT', 'PAUSED'].includes(session.phase) && directive && <><p className="eyebrow">{session.phase === 'RESULT' ? session.result?.outcome.replace('_', ' ') : 'DIRECTIVE ISSUED'}</p><h1>{directive.action}</h1><p className="modifier">{directive.modifier}</p><p className="consensus">{directive.consensusLabel}</p>{session.phase === 'EXECUTION' && <div className="execution-time">{seconds}s TO COMPLY</div>}{session.phase === 'RESULT' && <p className="comment">{session.result?.comment}</p>}{session.phase === 'PAUSED' && <p className="warning">SYSTEM PAUSED</p>}</>}
        </div>
        <div className="rail right">SELF-REPORTED<br />COMPLIANCE {rate}%<br />STREAK {session.score.streak}<br />VETO {session.vetoes}/1</div>
      </div>
      <footer><span>NO RUNTIME AI // DETERMINISTIC CONSENSUS ENGINE</span><span>OBS SOURCE: /?view=hud</span></footer>
    </section>
    {isOperator && <aside className="operator">
      <div className="operator-title"><span>OPERATOR CONSOLE</span><strong>{phaseText}</strong></div>
      <div className="metrics"><div><b>{session.score.executed}</b><span>COMPLIANCE</span></div><div><b>{session.score.bestStreak}</b><span>BEST STREAK</span></div><div><b>{votes.length}</b><span>UNIQUE VOTERS</span></div></div>
      <section><h2>REPEATABLE DEMO SCENARIOS</h2><div className="button-grid">{Object.keys(scenarios).map((name) => <button key={name} onClick={() => runScenario(name)} disabled={!['READY', 'COMMAND_WINDOW'].includes(session.phase)}>{name}</button>)}</div></section>
      <section><h2>SIMULATED CHAT INTAKE</h2><form onSubmit={(event) => { event.preventDefault(); submit({ id: crypto.randomUUID(), userId: `manual-${Math.floor(Math.random() * 5)}`, displayName: 'TestOperator', text: manual, at: Date.now() }); }}><input value={manual} onChange={(e) => setManual(e.target.value)} aria-label="Simulated command" /><button disabled={session.phase !== 'COMMAND_WINDOW'}>Inject</button></form><div className="activity">{session.recentActivity.map((vote) => <p key={vote.userId}><span>{vote.displayName}</span> !{vote.alias} → {vote.action}</p>)}{!session.recentActivity.length && <p>NO ACCEPTED COMMANDS</p>}</div></section>
      <section><h2>LIVE TWITCH</h2><p className="connection-copy">{twitch.configured ? twitch.authenticated ? `${twitch.status.toUpperCase()}${twitch.user ? ` // @${twitch.user.login}` : ''}` : 'NOT CONNECTED' : 'SERVER CONFIGURATION REQUIRED'}</p>{!twitch.authenticated && <button className="primary" disabled={!twitch.configured} onClick={() => { window.location.assign('/auth/twitch'); }}>Connect Twitch</button>}{twitch.authenticated && <div className="button-grid"><button onClick={() => fetch('/api/twitch/reconnect', { method: 'POST' })}>Reconnect</button><button onClick={async () => { await fetch('/api/twitch/logout', { method: 'POST' }); setTwitch({ configured: true, authenticated: false, status: 'disconnected' }); }}>Disconnect</button></div>}</section>
      <section><h2>OPERATOR SETTINGS</h2><div className="settings"><label>Command window <input type="number" min="5" max="120" value={session.commandWindowMs / 1000} onChange={(e) => dispatch({ type: 'CONFIGURE', commandWindowMs: Number(e.target.value) * 1000 })} /> sec</label><label>Execution window <input type="number" min="5" max="120" value={session.executionMs / 1000} onChange={(e) => dispatch({ type: 'CONFIGURE', executionMs: Number(e.target.value) * 1000 })} /> sec</label><label>Veto recharge <input type="number" min="1" max="240" value={session.vetoRechargeMs / 60000} onChange={(e) => dispatch({ type: 'CONFIGURE', vetoRechargeMs: Number(e.target.value) * 60000 })} /> min</label><label className="checkbox"><input type="checkbox" checked={session.allowBroadcasterVotes} onChange={(e) => dispatch({ type: 'CONFIGURE', allowBroadcasterVotes: e.target.checked })} /> Allow broadcaster votes</label></div></section>
      <section><h2>SESSION RECORD // AGGREGATE ONLY</h2><div className="activity">{session.history.slice(-3).reverse().map((round) => <p key={`${round.round}-${round.at}`}><span>R{String(round.round).padStart(2, '0')}</span> {round.action} // {round.outcome}</p>)}{!session.history.length && <p>NO COMPLETED DIRECTIVES</p>}</div></section>
      <section className="controls"><h2>SESSION CONTROL</h2>{session.phase === 'READY' ? <button className="primary" onClick={() => dispatch({ type: 'START', now: Date.now() })}>Start command window</button> : <><button onClick={() => dispatch({ type: session.phase === 'PAUSED' ? 'RESUME' : 'PAUSE', now: Date.now() })}>{session.phase === 'PAUSED' ? 'Resume' : 'Pause'}</button><button onClick={() => dispatch({ type: 'CLOSE_WINDOW', now: Date.now() })} disabled={session.phase !== 'COMMAND_WINDOW'}>Close voting</button><button onClick={() => dispatch({ type: 'REPORT', outcome: 'EXECUTED', now: Date.now() })} disabled={session.phase !== 'EXECUTION'}>Executed</button><button onClick={() => dispatch({ type: 'REPORT', outcome: 'FAILED', now: Date.now() })} disabled={session.phase !== 'EXECUTION'}>Failed</button><button className="danger" onClick={() => dispatch({ type: 'VETO', now: Date.now() })} disabled={session.phase !== 'EXECUTION' || !session.vetoes}>Veto</button><button className="quiet" onClick={() => dispatch({ type: 'RESET' })}>Reset session</button></>}</section>
    </aside>}
  </main>;
}
