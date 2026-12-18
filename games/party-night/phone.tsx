import { useEffect, useRef, useState } from 'react';

import type { Player } from '@shared/party-types';

import { PlayerToken } from '@/app/components/player-token';

import { tokenColor } from '@/app/components/player-token';

import {
  GOAL_OPTIONS,
  MAX_BOTS,
  SLOW_MS,
  TAPS,
  TROPHY_OPTIONS,
  tapCost,
  type FinalReveal,
  type MiniView,
  type PartyAction,
  type PartyView,
  type Settings,
} from './definition';
import { Burst, CONFETTI, placeColor } from './celebrate';
import { LaneCells, Laurel } from './lanes';
import { MINI_INFO, miniTitle, placeLabel } from './minis';
import { humanIds, useHeldReveal, usePeople, type Person } from './people';
import { PartyBackdrop } from './tv';
import { PLUM, TEAL, WARM, glow } from './rome';
import { roman } from '@/lib/roman';

// Party night, phone side. Between minigames the phone shows Party night's
// stage (never Home's wood, so it's always clear you're in the game); during
// one it takes the minigame's window colour.

type Send = (a: PartyAction) => void;

const card = 'w-full max-w-xs rounded-3xl bg-[color-mix(in_srgb,var(--party-bg)_93%,transparent)] p-6 text-center';
const goldButton = 'home-gold-fill w-full max-w-xs rounded-2xl py-4 text-xl font-bold transition hover:brightness-110';

function Colour({ color }: { color: string }) {
  return <div
      className="pointer-events-none fixed inset-0 -z-10 bg-[var(--home-bg)]"
      style={{ background: `radial-gradient(ellipse 120% 70% at 50% 0%, ${color}66, #120b0d 75%)`, boxShadow: `inset 0 0 0 4px ${color}, inset 0 0 40px ${color}88` }}
      aria-hidden="true"
    />;
}


function QuickTap({ m, yourId, color, send }: { m: Extract<MiniView, { kind: 'quick-tap' }>; yourId: string; color: string; send: Send }) {
  const done = m.done[yourId] ?? 0;
  // ready: before the first circle. run: circles coming. over: all three in.
  const [phase, setPhase] = useState<'ready' | 'run' | 'over'>(done >= TAPS ? 'over' : 'ready');
  const [circle, setCircle] = useState<number | null>(null);
  const [pops, setPops] = useState<{ key: number; at: [number, number]; ms: number }[]>([]);
  const [mine, setMine] = useState<number[]>([]);
  const shownAt = useRef(0);
  const next = useRef(done);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Shows circle i after its wait; if nobody taps it in time it counts as missed.
  const queue = (i: number) => {
    later(() => {
      shownAt.current = performance.now();
      setCircle(i);
      later(() => hit(i, -1), SLOW_MS);
    }, m.delays[i]);
  };
  const hit = (i: number, ms: number) => {
    if (next.current !== i) return; // already handled (tap and timeout racing)
    next.current = i + 1;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setCircle(null);
    setMine((xs) => [...xs, ms]);
    setPops((ps) => [...ps, { key: i, at: m.spots[i], ms }]);
    send({ type: 'tap', attempt: i, ms });
    if (i + 1 < TAPS) queue(i + 1);
    else later(() => setPhase('over'), 900);
  };
  const start = () => {
    next.current = done;
    setPhase('run');
    queue(done);
  };

  if (phase === 'over') {
    const total = m.total[yourId] ?? (mine.length ? mine.reduce((s, t) => s + tapCost(t), 0) : null);
    return (
      <div className="text-center text-white">
        <p className="text-sm font-semibold tracking-[0.15em] uppercase opacity-85">Your time</p>
        <p className="animate-party-pop mt-2 text-6xl font-bold">{total !== null ? `${(total / 1000).toFixed(2)} s` : '—'}</p>
        <p className="mt-8 opacity-75">Waiting for the others…</p>
      </div>
    );
  }

  if (phase === 'ready') {
    return (
      <div className="flex flex-col items-center text-center text-white">
        <p className="max-w-xs text-2xl leading-snug font-bold">Three circles. Tap each one the moment it appears.</p>
        <button onClick={start} className="mt-10 h-40 w-40 rounded-full border-[8px] border-white bg-white/15 text-3xl font-bold">
          {done > 0 ? 'Go on' : 'Go'}
        </button>
      </div>
    );
  }

  // The whole screen is the play area, so a spot is the same place on every phone.
  const shown = Math.min(next.current + (circle === null ? 0 : 1), TAPS);
  return (
    <div
      className="fixed inset-0 z-30 touch-none select-none"
      style={{ background: 'radial-gradient(ellipse 90% 60% at 50% 35%, #24171d, #0f0a0c 75%)' }}
    >
      <div className="absolute inset-x-0 top-[max(2.5rem,env(safe-area-inset-top))] flex flex-col items-center gap-3 text-center">
        <p className="font-[family-name:var(--font-roman)] text-lg tracking-[0.5em] text-[var(--party-text-muted)] uppercase">
          {roman(Math.max(1, shown))} of {roman(TAPS)}
        </p>
        <p
          className="font-[family-name:var(--font-roman)] text-5xl font-bold tracking-[0.3em] text-[#fff3d0] transition-opacity"
          style={{ ...glow(WARM, 0.7), opacity: circle === null ? 0.35 : 1 }}
        >
          {circle === null ? 'WAIT' : 'TAP!'}
        </p>
      </div>
      {pops.map((p) => (
        <span
          key={p.key}
          className="animate-party-rise pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-xl font-bold text-white/90"
          style={{ left: `${p.at[0] * 100}%`, top: `${p.at[1] * 100}%` }}
        >
          {p.ms < 0 ? 'Missed' : `${(p.ms / 1000).toFixed(2)}`}
        </span>
      ))}
      {circle !== null && (
        <button
          key={circle}
          aria-label="Tap"
          onPointerDown={() => hit(circle, performance.now() - shownAt.current)}
          className="absolute flex h-36 w-36 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
          style={{ left: `${m.spots[circle][0] * 100}%`, top: `${m.spots[circle][1] * 100}%` }}
        >
          <span
            className="flex h-32 w-32 items-center justify-center rounded-full border-[4px] border-[#fff6ea] font-[family-name:var(--font-roman)] text-5xl font-bold text-[#fff6ea]"
            style={{ boxShadow: `0 0 8px ${color}, 0 0 24px ${color}, inset 0 0 18px ${color}88`, ...glow(color, 0.6) }}
          >
            {roman(circle + 1)}
          </span>
        </button>
      )}
      <div className="absolute inset-x-0 bottom-[max(2.5rem,env(safe-area-inset-bottom))] flex justify-center gap-4">
        {Array.from({ length: TAPS }, (_, i) => (
          <span
            key={i}
            className="h-4 w-4 rounded-full border-2"
            style={{ borderColor: color, background: i < next.current ? color : 'transparent' }}
          />
        ))}
      </div>
    </div>
  );
}

// The big right/wrong moment on a phone: a disc that pops in, and confetti
// when it went your way.
function Verdict({ good, title, children }: { good: boolean; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center text-white">
      <span className="relative">
        <span
          className={`animate-party-pop flex h-28 w-28 items-center justify-center rounded-full text-6xl font-bold ${
            good ? 'bg-white text-[#1f6b3f]' : 'bg-black/25 text-white/80'
          }`}
        >
          {good ? '✓' : '✕'}
        </span>
        {good && <Burst colors={CONFETTI} reach="110px" piece="12px" delay={150} />}
      </span>
      <p className="animate-party-rise mt-6 text-4xl font-bold [animation-delay:200ms]">{title}</p>
      <div className="animate-party-rise mt-3 text-lg opacity-90 [animation-delay:350ms]">{children}</div>
    </div>
  );
}

function Versus({ m, yourId, send }: { m: Extract<MiniView, { kind: 'versus' }>; yourId: string; send: Send }) {
  const holding = useHeldReveal(m.reveal?.id ?? null);
  const out = !m.alive.includes(yourId);
  const r = m.reveal;

  if (holding && r && (!out || r.wrongIds.includes(yourId))) {
    const right = r.question[r.question.answer];
    const wasWrong = r.wrongIds.includes(yourId);
    return (
      <Verdict good={!wasWrong && !r.savedAll} title={r.savedAll ? 'Everyone missed' : wasWrong ? 'Wrong door!' : 'Right!'}>
        <p>
          {right.label}
          {right.value && `: ${right.value}`}
        </p>
        {r.savedAll && <p className="mt-2 opacity-80">So everyone stays in.</p>}
      </Verdict>
    );
  }
  if (out) {
    return (
      <div className="text-center text-white">
        <p className="text-3xl font-bold">You’re out</p>
        <p className="mt-2 opacity-85">On question {m.outAt[yourId] + 1}. Watch the TV.</p>
      </div>
    );
  }
  if (!m.question) return null;
  // Two halves split by a gold line: I on top, II below. The question is on the TV.
  return (
    <div className="fixed inset-0 z-30 flex flex-col select-none">
      {(['a', 'b'] as const).map((k, i) => {
        const color = i === 0 ? TEAL : PLUM;
        const dim = !!m.yourPick && m.yourPick !== k;
        return (
          <button
            key={k}
            disabled={!!m.yourPick}
            onClick={() => send({ type: 'pick', choice: k })}
            className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center transition-opacity duration-500"
            style={{
              background: i === 0 ? 'linear-gradient(180deg, #121c1a, #1b2220)' : 'linear-gradient(180deg, #1f1724, #19121d)',
              opacity: dim ? 0.3 : 1,
            }}
          >
            <span className="font-[family-name:var(--font-roman)] text-3xl font-bold text-[#f6fffd]" style={glow(color, 0.6)}>
              {i === 0 ? 'I' : 'II'}
            </span>
            <span
              className="font-[family-name:var(--font-roman)] leading-tight font-bold tracking-[0.12em] text-[#f6fffd] uppercase"
              style={{ fontSize: m.question![k].label.length > 12 ? '1.75rem' : '3rem', ...glow(color, 0.7) }}
            >
              {m.question![k].label}
            </span>
            {m.yourPick === k && (
              <span className="mt-2 font-[family-name:var(--font-roman)] text-sm tracking-[0.4em] text-[var(--party-text-muted)] uppercase">
                Locked in · {m.answered.length} of {m.alive.length}
              </span>
            )}
          </button>
        );
      })}
      <span
        className="pointer-events-none absolute inset-x-10 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-[#fff0c8]"
        style={{ boxShadow: `0 0 6px ${WARM}, 0 0 16px ${WARM}` }}
      />
    </div>
  );
}

function SamePick({ m, yourId, send }: { m: Extract<MiniView, { kind: 'same-pick' }>; yourId: string; send: Send }) {
  const holding = useHeldReveal(m.reveal?.id ?? null);
  const r = m.reveal;
  if (holding && r) {
    const matched = r.scorers.includes(yourId);
    return (
      <Verdict good={matched} title={matched ? 'You matched!' : 'Not this time'}>
        {r.top.length ? `The room picked ${r.top.map((i) => r.prompt.options[i]).join(' and ')}` : 'Everyone picked differently'}
      </Verdict>
    );
  }
  if (!m.prompt) return null;
  return (
    <div className="flex w-full max-w-xs flex-col items-center text-center text-white">
      <p className="text-sm font-semibold tracking-[0.15em] uppercase opacity-85">
        Question {m.index + 1} of {m.total}
      </p>
      <p className="mt-2 text-2xl font-bold">{m.prompt.prompt}</p>
      <div className="mt-8 grid w-full grid-cols-2 gap-3">
        {m.prompt.options.map((o, i) => (
          <button
            key={o}
            disabled={m.yourPick !== null}
            onClick={() => send({ type: 'choose', option: i })}
            className={`h-28 rounded-2xl px-2 text-xl font-bold transition ${
              m.yourPick === i ? 'bg-white text-[#211d18]' : 'bg-white/15'
            } ${m.yourPick !== null && m.yourPick !== i ? 'opacity-40' : ''}`}
          >
            {o}
          </button>
        ))}
      </div>
      <p className="mt-6 opacity-80">
        {m.yourPick !== null ? `Locked in · ${m.answered.length} of ${Object.keys(m.score).length}` : 'Think like the room'}
      </p>
    </div>
  );
}

function Closest({ m, yourId, send }: { m: Extract<MiniView, { kind: 'closest' }>; yourId: string; send: Send }) {
  const holding = useHeldReveal(m.reveal?.id ?? null);
  const [value, setValue] = useState(40);
  const r = m.reveal;
  if (holding && r) return <ClosestResult r={r} yourId={yourId} />;
  if (m.index >= m.total) return null;
  const bump = (d: number) => setValue((v) => Math.max(0, Math.min(999, v + d)));
  const locked = m.yourGuess !== null;
  return (
    <div className="flex w-full max-w-xs flex-col items-center text-center text-white">
      <p className="text-sm font-semibold tracking-[0.15em] uppercase opacity-85">
        Round {m.index + 1} of {m.total}
      </p>
      <p className="mt-2 text-2xl font-bold">{locked ? 'Locked in' : 'How many dots on the TV?'}</p>
      <input
        type="number"
        inputMode="numeric"
        disabled={locked}
        value={locked ? m.yourGuess! : value}
        onChange={(e) => setValue(Math.max(0, Math.min(999, Number(e.target.value) || 0)))}
        className="mt-6 w-40 rounded-2xl bg-white/15 py-3 text-center text-6xl font-bold outline-none [appearance:textfield] focus:bg-white/25 [&::-webkit-inner-spin-button]:appearance-none"
      />
      {!locked && (
        <>
          <div className="mt-4 grid w-full grid-cols-4 gap-2">
            {[-10, -1, 1, 10].map((d) => (
              <button key={d} onClick={() => bump(d)} className="rounded-xl bg-white/15 py-3 text-xl font-bold active:bg-white/30">
                {d > 0 ? `+${d}` : `−${-d}`}
              </button>
            ))}
          </div>
          <button onClick={() => send({ type: 'guess', value })} className="mt-6 w-full rounded-2xl bg-white py-4 text-xl font-bold text-[#1d3b2a]">
            Lock in {value}
          </button>
        </>
      )}
      <p className="mt-6 opacity-80">{locked ? `${m.answered.length} guessed so far` : 'Look at the TV, not your phone'}</p>
    </div>
  );
}

function ClosestResult({ r, yourId }: { r: Extract<FinalReveal, { kind: 'closest' }>['reveal']; yourId: string }) {
  const g = r.guesses[yourId];
  const off = g === undefined ? Infinity : Math.abs(g - r.answer);
  // Closest in the room, or within a tenth of the answer, counts as a hit.
  const best = Math.min(...Object.values(r.guesses).map((x) => Math.abs(x - r.answer)));
  const good = off === best || off <= Math.max(1, Math.round(r.answer / 10));
  return (
    <Verdict good={good} title={off === 0 ? 'Spot on!' : off === best ? 'Closest!' : good ? 'So close!' : `There were ${r.answer}`}>
      {g === undefined ? 'You didn’t guess' : `There were ${r.answer}. You said ${g}.`}
    </Verdict>
  );
}

// The final answer of a minigame, on the phone, before its scores.
function FinalLine({ final, yourId }: { final: FinalReveal; yourId: string }) {
  // Quick Tap's time is already the placing's detail.
  if (final.kind === 'quick-tap') return null;
  if (final.kind === 'closest') {
    const g = final.reveal.guesses[yourId];
    return <>There were {final.reveal.answer}{g !== undefined ? `, you said ${g}` : ''}.</>;
  }
  if (final.kind === 'versus') {
    const q = final.reveal.question;
    return <>Last answer: {q[q.answer].label}{q[q.answer].value && ` (${q[q.answer].value})`}.</>;
  }
  const r = final.reveal;
  return <>{r.top.length ? `The room picked ${r.top.map((i) => r.prompt.options[i]).join(' and ')}.` : 'Everyone picked differently.'}</>;
}

const chip = (on: boolean) =>
  `flex-1 rounded-xl py-3 text-lg font-bold transition ${on ? 'home-gold-fill' : 'bg-white/10 text-[var(--party-text)]'}`;

function Stepper({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-3">
      <button disabled={value <= min} onClick={() => onChange(value - 1)} className="h-11 w-11 rounded-xl bg-white/10 text-2xl font-bold disabled:opacity-30">
        −
      </button>
      <span className="w-8 text-center text-2xl font-bold">{value}</span>
      <button disabled={value >= max} onClick={() => onChange(value + 1)} className="h-11 w-11 rounded-xl bg-white/10 text-2xl font-bold disabled:opacity-30">
        +
      </button>
    </div>
  );
}

function Setup({ view, players, isHost, send }: { view: PartyView; players: Player[]; isHost: boolean; send: Send }) {
  const s = view.settings;
  const host = players.find((p) => p.isHost);
  if (!isHost) {
    return (
      <div className="flex w-full flex-col items-center gap-5 font-[family-name:var(--font-read)] text-[var(--party-text)]">
        <PartyBackdrop />
        <div className="px-6 text-center">
          <p className="text-sm tracking-[0.2em] text-[var(--party-text-muted)] uppercase">The Cup</p>
          <p className="mt-3 text-lg">{host?.name ?? 'The host'} is choosing the rules</p>
          <p className="mt-1 text-sm text-[var(--party-text-muted)]">
            {s.goal} steps to a laurel · first to {s.trophies}
          </p>
        </div>
      </div>
    );
  }
  const set = (patch: Partial<Settings>) => send({ type: 'settings', settings: patch });
  const total = players.length + s.bots;
  const row = 'flex items-center justify-between gap-3';
  return (
    <div className="flex w-full flex-col items-center gap-4 font-[family-name:var(--font-read)] text-[var(--party-text)]">
      <PartyBackdrop />
      <div className={`${card} space-y-5 text-left`}>
        <div className="text-center">
          <p className="text-sm tracking-[0.2em] text-[var(--party-text-muted)] uppercase">The Cup</p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-3xl font-bold">Choose the rules</p>
        </div>
        <div>
          <p className="mb-2 font-semibold">Steps to a laurel</p>
          <div className="flex gap-2">
            {GOAL_OPTIONS.map((g) => (
              <button key={g} onClick={() => set({ goal: g })} className={chip(s.goal === g)}>
                {g}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 font-semibold">Laurels to win</p>
          <div className="flex gap-2">
            {TROPHY_OPTIONS.map((t) => (
              <button key={t} onClick={() => set({ trophies: t })} className={chip(s.trophies === t)}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className={row}>
            <p className="font-semibold">Last sprint</p>
            <button onClick={() => set({ sprint: !s.sprint })} className={`rounded-full px-4 py-1.5 font-bold ${s.sprint ? 'home-gold-fill' : 'bg-white/10'}`}>
              {s.sprint ? 'On' : 'Off'}
            </button>
          </div>
          {s.sprint && (
            <div className={`${row} mt-2`}>
              <p className="text-sm text-[var(--party-text-muted)]">Starts after</p>
              <Stepper value={s.line} min={1} max={s.goal - 1} onChange={(n) => set({ line: n })} />
            </div>
          )}
          <p className="mt-1 text-sm text-[var(--party-text-muted)]">
            {s.sprint ? 'Past the line, the bottom places lose points.' : 'Nobody loses points.'}
          </p>
        </div>
        <div className="border-t border-white/10 pt-4">
          <div className={row}>
            <p className="font-semibold">Test bots</p>
            <Stepper value={s.bots} min={0} max={MAX_BOTS} onChange={(n) => set({ bots: n })} />
          </div>
          <p className="mt-1 text-sm text-[var(--party-text-muted)]">Computer players that answer on their own. For trying it out.</p>
        </div>
      </div>
      <button disabled={total < 2} onClick={() => send({ type: 'begin' })} className={`${goldButton} disabled:opacity-40`}>
        Let’s go
      </button>
      {total < 2 && <p className="text-[var(--party-text-muted)]">Add a bot or a player first.</p>}
    </div>
  );
}

function MyLane({ view, me, change }: { view: PartyView; me: Person; change: number }) {
  const id = view.yourId!;
  const trophies = view.trophies[id] ?? 0;
  return (
    <div className={`${card} py-4`}>
      <div className="mb-3 flex items-center justify-between">
        <span className="font-semibold">Your points</span>
        <span className="flex items-center gap-1">
          {Array.from({ length: view.settings.trophies }, (_, i) => (
            <Laurel key={i} className={`h-9 w-9 ${i < trophies ? '' : 'opacity-20 grayscale'}`} />
          ))}
        </span>
      </div>
      <LaneCells
        color={tokenColor(me.avatar)}
        points={view.points[id] ?? 0}
        change={change}
        goal={view.settings.goal}
        line={view.settings.line}
        sprint={view.settings.sprint}
        height="22px"
        gap="3px"
      />
    </div>
  );
}

// The host's corner menu: during a minigame only "stop waiting" (nobody
// joins mid-minigame); between minigames the room's own options come back.
export const PLACES_EVENT = 'party-night:places';

export function partyNightHostMenu(view: PartyView) {
  const f = view.fix;
  const fixes: { label: string; action?: unknown; event?: string; confirm?: string }[] = [];
  if (f?.flip) fixes.push({ label: 'Wrong answer? Flip the last question', action: { type: 'fix', fix: 'flip' } });
  if (f?.swap) fixes.push({ label: 'Swap the last question', action: { type: 'fix', fix: 'swap' } });
  if (f?.restart) fixes.push({ label: 'Restart this minigame', action: { type: 'fix', fix: 'restart' }, confirm: 'Restart it for everyone?' });
  if (f?.replay) fixes.push({ label: 'Replay the last minigame (no points)', action: { type: 'fix', fix: 'replay' }, confirm: 'Undo its points and replay?' });
  if (f?.places) fixes.push({ label: 'Set the places by hand', event: PLACES_EVENT });
  if (view.stage === 'play') return { actions: [{ label: 'Stop waiting for the others', action: { type: 'skip' } }, ...fixes], room: false };
  const waiting = (view.stage === 'intro' || view.stage === 'results') && view.ready.length < humanIds(view).length;
  return { actions: [...(waiting ? [{ label: 'Start without everyone', action: { type: 'go' } }] : []), ...fixes], room: true };
}

function PartyNightScreen({ view, players, send }: { view: PartyView; players: Player[]; send: Send }) {
  const yourId = view.yourId!;
  const who = usePeople(view, players);
  const isHost = !!players.find((p) => p.id === yourId)?.isHost;
  const info = MINI_INFO[view.miniId];

  if (view.stage === 'setup') return <Setup view={view} players={players} isHost={isHost} send={send} />;

  if (view.stage === 'play') {
    return (
      <div className="flex w-full flex-col items-center font-[family-name:var(--font-read)]">
        <Colour color={view.mini.kind === 'quick-tap' || view.mini.kind === 'versus' ? WARM : info.color} />
        <p className="mb-6 font-[family-name:var(--font-roman)] text-sm tracking-[0.4em] text-white/85 uppercase">{miniTitle(view.mini)}</p>
        {view.mini.kind === 'quick-tap' && <QuickTap m={view.mini} yourId={yourId} color={tokenColor(who(yourId).avatar)} send={send} />}
        {view.mini.kind === 'versus' && <Versus m={view.mini} yourId={yourId} send={send} />}
        {view.mini.kind === 'same-pick' && <SamePick m={view.mini} yourId={yourId} send={send} />}
        {view.mini.kind === 'closest' && <Closest m={view.mini} yourId={yourId} send={send} />}
      </div>
    );
  }

  const result = view.result;
  const placing = result?.placings.find((p) => p.id === yourId);
  const gotTrophy = !!result?.trophyIds.includes(yourId);
  const humans = humanIds(view);
  const change = gotTrophy ? 0 : (placing?.change ?? 0);
  return (
    <div className="flex w-full flex-col items-center gap-5 font-[family-name:var(--font-read)] text-[var(--party-text)]">
      <PartyBackdrop />
      {view.stage === 'over' && (
        <div className={card}>
          <div className="flex justify-center gap-2">
            {view.winnerIds.map((id) => (
              <PlayerToken key={id} avatar={who(id).avatar} name={who(id).name} className="h-16 w-16" />
            ))}
          </div>
          <p className="mt-3 text-2xl font-bold">
            {view.winnerIds.includes(yourId) ? 'Glory is yours!' : `${view.winnerIds.map((id) => who(id).name).join(' and ')} claimed the glory`}
          </p>
        </div>
      )}
      {(view.stage === 'results' || view.stage === 'over') && placing && result && (
        <div className={card}>
          <p className="text-sm text-[var(--party-text-muted)]">{MINI_INFO[result.mini].name}</p>
          {gotTrophy ? (
            <div className="mt-2 flex flex-col items-center">
              <Laurel className="h-24 w-24" />
              <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-[var(--home-gold)]">A laurel!</p>
            </div>
          ) : (
            <>
              <p className="relative mt-1 font-[family-name:var(--font-display)] text-6xl font-bold" style={{ color: placeColor(placing.place) }}>
                <span className="animate-party-pop inline-block">{placing.place === 1 ? 'You won!' : placeLabel(placing.place)}</span>
                {placing.place === 1 && <Burst colors={CONFETTI} reach="120px" piece="12px" delay={150} />}
              </p>
              <p className="mt-2 text-xl font-semibold" style={{ color: change < 0 ? '#ff9f8a' : undefined }}>
                {change > 0 ? `+${change} points` : change < 0 ? `−${-change} points` : 'No points this time'}
              </p>
            </>
          )}
          <p className="mt-1 text-[var(--party-text-muted)]">{placing.detail}</p>
          {result.final && result.final.kind !== 'quick-tap' && (
            <p className="mt-2 text-sm text-[var(--party-text-muted)]">
              <FinalLine final={result.final} yourId={yourId} />
            </p>
          )}
        </div>
      )}
      {view.stage !== 'over' && <MyLane view={view} me={who(yourId)} change={change} />}
      {(view.stage === 'intro' || view.stage === 'results') && (
        <>
          <div className={card}>
            <p className="text-sm text-[var(--party-text-muted)]">
              {view.stage === 'results' ? 'Up next · ' : ''}Minigame {view.round}
            </p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-3xl font-bold">{miniTitle(view.mini)}</p>
            <p className="mt-3 text-lg leading-snug">{info.phone}</p>
            <span className="mx-auto mt-5 block h-2 w-16 rounded-full" style={{ background: info.color }} />
          </div>
          <div className="flex w-full flex-col items-center gap-3">
            {view.ready.includes(yourId) ? (
              <p className="rounded-2xl border border-[var(--home-gold)] px-6 py-4 text-xl font-bold text-[var(--home-gold)]">
                Ready · {view.ready.length} of {humans.length}
              </p>
            ) : (
              <button onClick={() => send({ type: 'ready' })} className={goldButton}>
                Ready
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// Sends a flag (or a host's fix, with an optional reason) to the admin inbox.
function sendFlag(body: Record<string, unknown>) {
  const room = window.location.pathname.split('/').filter(Boolean).pop();
  fetch('/api/flags', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ room, ...body }) }).catch(() => {});
}

const REASONS = ['Wrong fact', 'Unclear', 'Too easy', 'Other'];

// "What was wrong?": optional, with Skip as the big button so it never
// slows the night down. Either way the fix (or flag) reaches the admin page.
function WhatWrong({ title, onDone }: { title: string; onDone: (reason: string | null, note: string) => void }) {
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState('');
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 backdrop-blur-[2px]">
      <div className="animate-home-fade mb-[max(1.5rem,env(safe-area-inset-bottom))] w-full max-w-xs rounded-3xl border border-white/10 bg-[#140d11] p-5 text-center">
        <p className="font-[family-name:var(--font-roman)] text-xl font-bold text-[#fff3d0]">{title}</p>
        <p className="mt-1 text-sm text-[var(--party-text-muted)]">Optional. It helps fix the question.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {REASONS.map((r) => (
            <button
              key={r}
              onClick={() => setReason(reason === r ? null : r)}
              className={`rounded-full border px-3 py-2 text-sm ${reason === r ? 'border-[var(--home-gold)] text-[var(--home-gold)]' : 'border-white/15 text-white/80'}`}
            >
              {r}
            </button>
          ))}
        </div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a note…"
          rows={2}
          maxLength={500}
          className="mt-3 w-full resize-none rounded-xl border border-white/15 bg-transparent px-3 py-2 text-base outline-none focus:border-[var(--home-gold)]"
        />
        <button onClick={() => onDone(null, '')} className="home-gold-fill mt-3 w-full rounded-xl py-4 text-lg font-bold">
          Skip
        </button>
        <button
          onClick={() => onDone(reason, note.trim())}
          disabled={!reason && !note.trim()}
          className="mt-2 w-full rounded-xl py-3 text-white/80 disabled:opacity-30"
        >
          Send
        </button>
      </div>
    </div>
  );
}

// The host says who came 1st, 2nd and 3rd; everyone else gets nothing.
function PlacesSheet({ view, who, send, onClose }: { view: PartyView; who: (id: string) => Person; send: Send; onClose: () => void }) {
  const [places, setPlaces] = useState<Record<string, number>>(() =>
    Object.fromEntries((view.result?.placings ?? []).map((p) => [p.id, p.place]))
  );
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 backdrop-blur-[2px]" onClick={onClose}>
      <div className="animate-home-fade mb-[max(1.5rem,env(safe-area-inset-bottom))] w-full max-w-xs rounded-3xl border border-white/10 bg-[#140d11] p-5" onClick={(e) => e.stopPropagation()}>
        <p className="text-center font-[family-name:var(--font-roman)] text-xl font-bold text-[#fff3d0]">Set the places</p>
        <ul className="mt-4 space-y-2">
          {view.order.map((id) => (
            <li key={id} className="flex items-center gap-2">
              <PlayerToken avatar={who(id).avatar} name={who(id).name} className="h-8 w-8" />
              <span className="flex-1 truncate">{who(id).name}</span>
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  onClick={() => setPlaces((p) => ({ ...p, [id]: p[id] === n ? 99 : n }))}
                  className={`h-9 w-9 rounded-lg border text-sm font-bold ${places[id] === n ? 'border-[var(--home-gold)] text-[var(--home-gold)]' : 'border-white/15 text-white/50'}`}
                >
                  {roman(n)}
                </button>
              ))}
            </li>
          ))}
        </ul>
        <button
          onClick={() => {
            send({ type: 'fix', fix: 'places', places });
            onClose();
          }}
          className="home-gold-fill mt-4 w-full rounded-xl py-4 text-lg font-bold"
        >
          Save places
        </button>
        <button onClick={onClose} className="mt-2 w-full py-2 text-white/70">
          Cancel
        </button>
      </div>
    </div>
  );
}

const FIX_TITLES: Record<string, string> = {
  flip: 'You flipped the answer. What was wrong?',
  swap: 'You swapped the question. What was wrong?',
  restart: 'You restarted it. What went wrong?',
  replay: 'You replayed it. What went wrong?',
  places: 'You changed the places. What went wrong?',
};

export function PartyNightPhone({ view, players, send }: { view: PartyView; players: Player[]; send: Send }) {
  const who = usePeople(view, players);
  const isHost = !!players.find((p) => p.id === view.yourId)?.isHost;
  const [placesOpen, setPlacesOpen] = useState(false);
  const [flagging, setFlagging] = useState(false);
  // The host's latest fix gets one "what was wrong?" prompt.
  const last = view.fix?.last ?? null;
  const [seenFix, setSeenFix] = useState<number>(() => last?.id ?? 0);
  useEffect(() => {
    if (!isHost) return;
    const open = () => setPlacesOpen(true);
    window.addEventListener(PLACES_EVENT, open);
    return () => window.removeEventListener(PLACES_EVENT, open);
  }, [isHost]);
  const asking = isHost && last !== null && last.id > seenFix;
  const finalQuestion =
    view.result?.final?.kind === 'versus'
      ? (() => {
          const q = view.result!.final!.reveal.question;
          return { prompt: q.prompt, a: q.a.label, b: q.b.label, answer: q[q.answer].label };
        })()
      : undefined;
  return (
    <>
      <PartyNightScreen view={view} players={players} send={send} />
      {view.stage === 'results' && !asking && (
        <button
          onClick={() => setFlagging(true)}
          className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 rounded-full px-3 py-2 text-sm text-white/45"
        >
          ⚑ Something wrong?
        </button>
      )}
      {placesOpen && view.fix?.places && <PlacesSheet view={view} who={who} send={send} onClose={() => setPlacesOpen(false)} />}
      {asking && (
        <WhatWrong
          title={FIX_TITLES[last.kind]}
          onDone={(reason, note) => {
            sendFlag({ kind: last.kind, mini: last.mini, round: last.round, question: last.question, reason, note });
            setSeenFix(last.id);
          }}
        />
      )}
      {flagging && (
        <WhatWrong
          title="What was wrong?"
          onDone={(reason, note) => {
            if (reason || note) sendFlag({ kind: 'flag', mini: view.result?.mini, round: view.round - 1, question: finalQuestion, reason, note });
            setFlagging(false);
          }}
        />
      )}
    </>
  );
}
