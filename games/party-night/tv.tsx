import { useEffect, useState } from 'react';

import type { Player } from '@shared/party-types';

import { PlayerToken } from '@/app/components/player-token';

import { TAPS, type FinalReveal, type MiniView, type PartyView } from './definition';
import { Burst, CONFETTI, placeColor } from './celebrate';
import { Lanes, PickleTrophy } from './lanes';
import { DOTS_SHOWN_MS, MINI_INFO, miniTitle, placeLabel } from './minis';
import { humanIds, useHeldReveal, usePeople, type Person } from './people';

// Party night on the TV: its own dark stage, so it never looks like Home.
// Colour comes only from the minigame's window and the players' tokens.

// Party night's stage: dark, with two soft spotlights crossing onto the floor.
// Shared by the TV and by phones between minigames.
// Film grain so the big soft gradients don't band on a TV.
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.5 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

// One spotlight: a hot lens at the top, a soft cone that fades and widens
// as it falls, and a pool of light where it lands on the floor.
function Spot({ side }: { side: 'left' | 'right' }) {
  const left = side === 'left';
  const x = left ? '16%' : '84%';
  const tilt = left ? -22 : 22;
  // Rotate and blur the wrapper, clip the child: the blur then softens the
  // cone's clipped edges instead of being cut off by them.
  const cone = (width: string, height: string, blur: string, background: string) => (
    <div
      className="absolute top-[-4vh] mix-blend-screen"
      style={{ left: x, width, height, marginLeft: `calc(${width} / -2)`, transformOrigin: '50% 0', transform: `rotate(${tilt}deg)`, filter: `blur(${blur})` }}
    >
      <div className="h-full w-full" style={{ clipPath: 'polygon(47% 0, 53% 0, 100% 100%, 0 100%)', background }} />
    </div>
  );
  return (
    <>
      {cone('52vh', '125vh', '2.6vh', side === 'left' ? 'linear-gradient(180deg, rgba(255,106,61,0.26), rgba(255,106,61,0.09) 40%, rgba(255,106,61,0.03) 75%, transparent)' : 'linear-gradient(180deg, rgba(51,230,255,0.22), rgba(51,230,255,0.08) 40%, rgba(51,230,255,0.03) 75%, transparent)')}
      {cone('22vh', '110vh', '1.2vh', side === 'left' ? 'linear-gradient(180deg, rgba(255,196,61,0.2), rgba(255,196,61,0.05) 55%, transparent 90%)' : 'linear-gradient(180deg, rgba(230,253,255,0.2), rgba(230,253,255,0.05) 55%, transparent 90%)')}
      <div
        className="absolute top-[-4.5vh] h-[10vh] w-[10vh] rounded-full mix-blend-screen"
        style={{ left: x, marginLeft: '-5vh', filter: 'blur(1.4vh)', background: 'radial-gradient(circle, rgba(255,250,236,0.85), rgba(255,232,196,0.25) 45%, transparent 70%)' }}
      />
    </>
  );
}

export function PartyBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--party-bg)]" aria-hidden="true">
      {/* Floor and back wall */}
      <div className="absolute inset-x-0 bottom-0 h-[34%] bg-[linear-gradient(180deg,transparent,rgba(60,24,34,0.55))]" />
      <div className="absolute inset-x-0 top-0 h-[60%] bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,106,61,0.10),transparent_70%)]" />
      <Spot side="left" />
      <Spot side="right" />
      {/* Where the two beams land and overlap */}
      <div className="absolute bottom-[-14%] left-[5%] h-[42%] w-[90%] rounded-[50%] mix-blend-screen blur-[3vh] bg-[radial-gradient(ellipse,rgba(255,170,150,0.12),rgba(255,170,150,0.04)_45%,transparent_70%)]" />
      {/* Haze hanging in the air */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,rgba(255,120,160,0.05),transparent_60%)]" />
      <div className="absolute inset-0 opacity-[0.07] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_45%,rgba(0,0,0,0.6))]" />
    </div>
  );
}

type Who = (id: string) => Person;

function Window({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <div
      className="w-full rounded-[2.4vh] bg-[var(--home-surface)] p-[3.4vh] text-[var(--home-text)]"
      style={{ border: `3px solid ${color}`, boxShadow: `0 0 2.4vh ${color}88, inset 0 0 2vh ${color}33, 0 2vh 5vh rgba(0,0,0,0.55)` }}
    >
      {children}
    </div>
  );
}

function Row({ person, children }: { person: Person; children?: React.ReactNode }) {
  return (
    <span className="flex items-center gap-[0.8vw] text-[2.8vh] font-semibold">
      <PlayerToken avatar={person.avatar} name={person.name} className="h-[4.4vh] w-[4.4vh]" />
      <span className="flex-1">{person.name}</span>
      {children}
    </span>
  );
}

const Kicker = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[2.4vh] tracking-[0.3em] text-[var(--party-text-muted)] uppercase">{children}</p>
);

function ReadyRow({ view, who }: { view: PartyView; who: Who }) {
  const ids = humanIds(view);
  return (
    <div className="flex items-center gap-[1.4vw]">
      <span className="flex gap-[0.8vw]">
        {ids.map((id) => {
          const ready = view.ready.includes(id);
          return (
            <span key={id} className="relative transition-opacity duration-500" style={{ opacity: ready ? 1 : 0.35 }}>
              <PlayerToken avatar={who(id).avatar} name={who(id).name} className="h-[5vh] w-[5vh]" />
              {ready && (
                <span className="absolute -right-[0.6vh] -bottom-[0.4vh] flex h-[2.4vh] w-[2.4vh] items-center justify-center rounded-full bg-[var(--home-gold)] text-[1.6vh] font-bold text-[#211d18]">
                  ✓
                </span>
              )}
            </span>
          );
        })}
      </span>
      <span className="text-[2.6vh] text-[var(--party-text-muted)]">
        Tap Ready on your phone · {view.ready.length} of {ids.length}
      </span>
    </div>
  );
}

// The dots flash up for a few seconds after any reveal has had its moment.
function DotWindow({ m }: { m: Extract<MiniView, { kind: 'closest' }> }) {
  const [shown, setShown] = useState(true);
  const [left, setLeft] = useState(DOTS_SHOWN_MS / 1000);
  useEffect(() => {
    const started = Date.now();
    const t = setInterval(() => {
      const remaining = DOTS_SHOWN_MS - (Date.now() - started);
      setLeft(Math.max(0, Math.ceil(remaining / 1000)));
      if (remaining <= 0) {
        setShown(false);
        clearInterval(t);
      }
    }, 200);
    return () => clearInterval(t);
  }, []);
  return (
    <>
      <p className="text-[2.2vh] tracking-[0.2em] uppercase opacity-80">
        Round {m.index + 1} of {m.total} · {shown ? `${left}…` : `${m.answered.length} guessed`}
      </p>
      <p className="mt-[1vh] mb-[2vh] text-[4.4vh] leading-tight font-bold">{shown ? 'How many dots?' : 'Guess on your phone'}</p>
      <div className="relative mx-auto aspect-[16/10] w-full overflow-hidden rounded-[1.6vh] bg-black/25">
        {shown ? (
          m.field?.dots.map(([x, y], i) => (
            <span
              key={i}
              className="absolute h-[2.2vh] w-[2.2vh] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
              style={{ left: `${x}%`, top: `${y}%` }}
            />
          ))
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-[12vh] font-bold opacity-30">?</span>
        )}
      </div>
    </>
  );
}

// A question's answer, shown for a moment before the next one (or the scores).
function Reveal({ final, view, who }: { final: FinalReveal; view: PartyView; who: Who }) {
  const names = (ids: string[]) => ids.map((id) => who(id).name).join(', ');
  let inner: React.ReactNode;
  if (final.kind === 'versus') {
    const r = final.reveal;
    const right = r.question[r.question.answer];
    const wrong = r.question[r.question.answer === 'a' ? 'b' : 'a'];
    inner = (
      <>
        <p className="opacity-80">{r.question.prompt}</p>
        <p className="mt-[1vh] text-[4.4vh] font-bold">
          {right.label} {right.value && <span className="font-normal opacity-80">({right.value})</span>}
        </p>
        <p className="opacity-80">
          not {wrong.label}
          {wrong.value && ` (${wrong.value})`}
        </p>
        <p className="mt-[1.6vh] font-semibold">
          {r.savedAll ? 'Everyone got it wrong, so everyone stays.' : r.wrongIds.length ? `Out: ${names(r.wrongIds)}` : 'Nobody out.'}
        </p>
      </>
    );
  } else if (final.kind === 'same-pick') {
    const r = final.reveal;
    inner = (
      <>
        <p className="opacity-80">{r.prompt.prompt}</p>
        {r.top.length ? (
          <>
            <p className="mt-[1vh] text-[4.4vh] font-bold">{r.top.map((i) => r.prompt.options[i]).join(' and ')}</p>
            <p className="mt-[1.6vh] font-semibold">Matched: {names(r.scorers)}</p>
          </>
        ) : (
          <p className="mt-[1vh] text-[4vh] font-bold">Everyone picked differently</p>
        )}
      </>
    );
  } else {
    const r = final.reveal;
    const off = (id: string) => (r.guesses[id] === undefined ? 1e6 : Math.abs(r.guesses[id] - r.answer));
    const sorted = [...view.order].sort((x, y) => off(x) - off(y));
    inner = (
      <>
        <p className="text-[5vh] font-bold">There were {r.answer}</p>
        <ul className="mt-[1.6vh] space-y-[1vh]">
          {sorted.map((id) => (
            <li key={id}>
              <Row person={who(id)}>
                <span className="text-[2.6vh] font-normal">
                  {r.guesses[id] ?? '–'}
                  {r.guesses[id] !== undefined && <span className="opacity-70"> · off by {off(id)}</span>}
                </span>
              </Row>
            </li>
          ))}
        </ul>
      </>
    );
  }
  return <div className="animate-home-fade rounded-[1.4vh] bg-black/20 p-[2.4vh] text-[3vh] leading-snug">{inner}</div>;
}

function PlayBody({ view, who }: { view: PartyView; who: Who }) {
  const m = view.mini;
  const revealId = m.kind === 'quick-tap' ? null : (m.reveal?.id ?? null);
  const holding = useHeldReveal(revealId, 3200);

  if (m.kind === 'quick-tap') {
    return (
      <>
        <p className="mb-[3vh] text-[4.4vh] leading-tight font-bold">Watch your phone, not the TV</p>
        <ul className="space-y-[1.6vh]">
          {view.order.map((id) => (
            <li key={id}>
              <Row person={who(id)}>
                <span className="flex gap-[0.5vw]">
                  {Array.from({ length: TAPS }, (_, i) => (
                    <span
                      key={i}
                      className={`h-[2vh] w-[2vh] rounded-full ${i < m.done[id] ? 'bg-white' : 'border-[0.3vh] border-white/50'}`}
                    />
                  ))}
                </span>
                <span className="w-[8vw] text-right text-[2.4vh] opacity-85">
                  {m.total[id] !== null ? `${(m.total[id]! / 1000).toFixed(2)} s` : ''}
                </span>
              </Row>
            </li>
          ))}
        </ul>
      </>
    );
  }

  if (holding && m.reveal) return <Reveal final={{ kind: m.kind, reveal: m.reveal } as FinalReveal} view={view} who={who} />;

  if (m.kind === 'versus') {
    if (!m.question) return null;
    return (
      <>
        <p className="text-[2.2vh] tracking-[0.2em] uppercase opacity-80">
          Question {m.index + 1} · {m.alive.length} still in
        </p>
        <p className="mt-[1vh] mb-[2.4vh] text-[4.6vh] leading-tight font-bold">{m.question.prompt}</p>
        <div className="grid grid-cols-2 gap-[1.6vw]">
          {(['a', 'b'] as const).map((k) => (
            <div key={k} className="rounded-[1.6vh] bg-white/15 p-[2.4vh] text-center text-[3.6vh] font-bold">
              {m.question![k].label}
            </div>
          ))}
        </div>
        <p className="mt-[2vh] text-[2.4vh] opacity-85">
          {m.answered.length} of {m.alive.length} locked in
        </p>
      </>
    );
  }

  if (m.kind === 'same-pick') {
    if (!m.prompt) return null;
    return (
      <>
        <p className="text-[2.2vh] tracking-[0.2em] uppercase opacity-80">
          Question {m.index + 1} of {m.total}
        </p>
        <p className="mt-[1vh] mb-[2.4vh] text-[4.6vh] leading-tight font-bold">{m.prompt.prompt}</p>
        <div className="grid grid-cols-2 gap-[1.2vw]">
          {m.prompt.options.map((o) => (
            <div key={o} className="rounded-[1.6vh] bg-white/15 p-[2vh] text-center text-[3.2vh] font-bold">
              {o}
            </div>
          ))}
        </div>
        <p className="mt-[2vh] text-[2.4vh] opacity-85">
          {m.answered.length} of {view.order.length} locked in
        </p>
      </>
    );
  }

  if (!m.field) return null;
  return <DotWindow key={m.index} m={m} />;
}

// After a minigame: the last answer gets its moment, then a leaderboard with
// the winner up front, then the points fill into the lanes.
function ResultsSequence({ view, who, children }: { view: PartyView; who: Who; children: React.ReactNode }) {
  const result = view.result!;
  const [phase, setPhase] = useState<'answer' | 'board' | 'lanes'>(result.final ? 'answer' : 'board');
  useEffect(() => {
    if (phase === 'lanes') return;
    const t = setTimeout(() => setPhase(phase === 'answer' ? 'board' : 'lanes'), phase === 'answer' ? 3200 : 6500);
    return () => clearTimeout(t);
  }, [phase]);
  const info = MINI_INFO[result.mini];
  if (phase === 'answer' && result.final) {
    return (
      <div className="mx-auto flex w-[62vw] flex-col gap-[2vh]">
        <Kicker>{info.name} · last answer</Kicker>
        <Window color={info.color}>
          <Reveal final={result.final} view={view} who={who} />
        </Window>
      </div>
    );
  }
  if (phase === 'board') return <Leaderboard view={view} who={who} />;
  return <div className="animate-home-fade h-full w-full">{children}</div>;
}

function Leaderboard({ view, who }: { view: PartyView; who: Who }) {
  const result = view.result!;
  const info = MINI_INFO[result.mini];
  const winners = result.placings.filter((p) => p.place === 1);
  const rows = result.placings;
  return (
    <div className="flex h-full w-full flex-col gap-[3vh]">
      <Kicker>
        {info.name} · results
      </Kicker>
      <div className="flex flex-1 items-center gap-[5vw]">
        <div className="flex w-[34vw] flex-col items-center text-center">
          <div className="relative flex items-center justify-center">
            <div className="animate-party-glow absolute h-[34vh] w-[34vh] rounded-full bg-[radial-gradient(circle,rgba(246,226,168,0.45),transparent_65%)]" />
            <div className="animate-party-pop relative flex gap-[1vw]">
              {winners.map((w) => (
                <PlayerToken key={w.id} avatar={who(w.id).avatar} name={who(w.id).name} className="h-[20vh] w-[20vh] drop-shadow-[0_1.4vh_2.4vh_rgba(0,0,0,0.6)]" />
              ))}
            </div>
            <Burst colors={CONFETTI} reach="22vh" piece="1.8vh" delay={250} />
          </div>
          <p className="animate-party-rise mt-[4vh] font-[family-name:var(--font-display)] text-[7vh] leading-none font-bold text-[var(--home-gold)] [animation-delay:300ms]">
            {winners.map((w) => who(w.id).name).join(' and ')} {winners.length > 1 ? 'win' : 'wins'}!
          </p>
          <p className="animate-party-rise mt-[1.6vh] text-[3vh] text-[var(--party-text-muted)] [animation-delay:450ms]">
            {winners[0]?.detail}
          </p>
        </div>
        <ol className="flex flex-1 flex-col gap-[1.4vh]">
          {rows.map((p, i) => {
            const trophy = result.trophyIds.includes(p.id);
            return (
              <li
                key={p.id}
                className="animate-party-rise flex items-center gap-[1.4vw] rounded-[1.6vh] px-[1.4vw] py-[1.2vh]"
                style={{
                  animationDelay: `${700 + i * 220}ms`,
                  background: p.place === 1 ? 'rgba(240,212,143,0.14)' : 'rgba(28,18,21,0.85)',
                  boxShadow: p.place === 1 ? 'inset 0 0 0 2px rgba(240,212,143,0.6)' : 'none',
                }}
              >
                <span className="w-[4.4vw] font-[family-name:var(--font-display)] text-[4.4vh] font-bold" style={{ color: placeColor(p.place) }}>
                  {placeLabel(p.place)}
                </span>
                <PlayerToken avatar={who(p.id).avatar} name={who(p.id).name} className="h-[6vh] w-[6vh]" />
                <span className="flex-1 leading-tight">
                  <span className="block text-[3vh] font-semibold">{who(p.id).name}</span>
                  <span className="block text-[2.2vh] text-[var(--party-text-muted)]">{p.detail}</span>
                </span>
                {trophy && <PickleTrophy className="h-[5.4vh] w-[4.8vh]" />}
                <span
                  className="min-w-[5vw] rounded-full px-[1vw] py-[0.4vh] text-center text-[3.2vh] font-bold"
                  style={
                    p.change > 0
                      ? { background: 'var(--home-gold)', color: '#211d18' }
                      : p.change < 0
                        ? { background: 'rgba(255,159,138,0.18)', color: '#ff9f8a' }
                        : { color: 'var(--party-text-muted)' }
                  }
                >
                  {p.change > 0 ? `+${p.change}` : p.change < 0 ? `−${-p.change}` : '0'}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

function UpNext({ view, who }: { view: PartyView; who: Who }) {
  const info = MINI_INFO[view.miniId];
  return (
    <div className="flex items-center gap-[1.4vw]">
      <span className="text-[2.2vh] tracking-[0.3em] text-[var(--party-text-muted)] uppercase">Up next</span>
      <span className="rounded-[1.2vh] px-[1.4vw] py-[0.8vh] text-[3vh] font-bold text-white" style={{ background: info.color }}>
        {miniTitle(view.mini)}
      </span>
      <ReadyRow view={view} who={who} />
    </div>
  );
}

function TrophySide({ view }: { view: PartyView }) {
  return (
    <div className="flex w-[14vw] shrink-0 flex-col items-center gap-[1.4vh] text-center">
      <div className="relative isolate">
        <div className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[40vh] w-[40vh] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[3vh] bg-[radial-gradient(circle,rgba(246,226,168,0.28),rgba(246,226,168,0.08)_45%,transparent_70%)]" />
        <PickleTrophy className="relative h-[24vh]" />
      </div>
      <span className="text-[2.8vh] font-semibold text-[var(--home-gold)]">{view.settings.goal} for a trophy</span>
      <span className="text-[2.4vh] text-[var(--party-text-muted)]">
        First to {view.settings.trophies} {view.settings.trophies === 1 ? 'trophy' : 'trophies'} wins
      </span>
    </div>
  );
}

export function PartyNightTv({ view, players }: { view: PartyView; players: Player[] }) {
  const who = usePeople(view, players);
  const info = MINI_INFO[view.miniId];
  const host = players.find((p) => p.isHost);
  let body: React.ReactNode;

  if (view.stage === 'setup') {
    const s = view.settings;
    body = (
      <div className="relative flex h-full w-full items-center gap-[5vw]">
        <div className="flex flex-1 flex-col gap-[3vh]">
          <Kicker>The Cup</Kicker>
          <p className="font-[family-name:var(--font-display)] text-[8vh] leading-none font-bold">Choosing the rules</p>
          <ul className="mt-[1vh] space-y-[1.4vh] text-[3.2vh]">
            <li>
              <b>{s.goal}</b> points for a trophy, first to <b>{s.trophies}</b> {s.trophies === 1 ? 'trophy' : 'trophies'} wins
            </li>
            <li>{s.sprint ? <>Last sprint after <b>{s.line}</b>: the bottom places lose points</> : 'No last sprint'}</li>
            {s.bots > 0 && (
              <li>
                Test mode: <b>{s.bots}</b> computer {s.bots === 1 ? 'player' : 'players'}
              </li>
            )}
          </ul>
          <div className="mt-[2vh] flex gap-[1vw]">
            {players.map((p) => (
              <PlayerToken key={p.id} avatar={p.avatar} name={p.name} className="h-[7vh] w-[7vh]" />
            ))}
          </div>
        </div>
        <TrophySide view={view} />
        <p className="absolute bottom-[1vh] left-0 text-[2.2vh] text-[var(--party-text-muted)]">
          {host?.name ?? 'The host'} is choosing the rules<span className="animate-pulse">…</span>
        </p>
      </div>
    );
  } else if (view.stage === 'intro') {
    body = (
      <div className="flex w-full flex-col gap-[3vh]">
        <Kicker>Minigame {view.round}</Kicker>
        <Window color={info.color}>
          <p className="font-[family-name:var(--font-display)] text-[8vh] leading-none font-bold">{info.name}</p>
          {view.mini.kind === 'versus' && <p className="mt-[1.4vh] text-[3.6vh] font-semibold opacity-90">{view.mini.pack}</p>}
          <ol className="mt-[3.4vh] space-y-[1.6vh]">
            {info.rules.map((r, i) => (
              <li key={r} className="flex gap-[1vw] text-[3.2vh] leading-snug">
                <span className="font-bold opacity-70">{i + 1}</span>
                {r}
              </li>
            ))}
          </ol>
        </Window>
        <ReadyRow view={view} who={who} />
        <p className="text-[2.4vh] text-[var(--party-text-muted)]">
          1st gets 3 points · 2nd gets 2 · 3rd gets 1 · {view.settings.goal} for a trophy
        </p>
      </div>
    );
  } else if (view.stage === 'play') {
    body = (
      <div className="mx-auto flex w-[62vw] flex-col gap-[2vh]">
        <Kicker>
          Minigame {view.round} · {miniTitle(view.mini)}
        </Kicker>
        <Window color={info.color}>
          <PlayBody view={view} who={who} />
        </Window>
      </div>
    );
  } else {
    // results / over: the lanes are the focal point.
    const result = view.result;
    const trophyIds = result?.trophyIds ?? [];
    const changes: Record<string, number> = {};
    const details: Record<string, string> = {};
    for (const p of result?.placings ?? []) {
      changes[p.id] = trophyIds.includes(p.id) ? 0 : p.change;
      details[p.id] = trophyIds.includes(p.id) ? 'Trophy!' : p.detail;
    }
    const trophyNames = trophyIds.map((id) => who(id).name).join(' and ');
    const scores = (
      <div className="flex h-full w-full flex-col gap-[2vh]">
        <Kicker>
          {result ? `After ${MINI_INFO[result.mini].name} · minigame ${view.stage === 'over' ? view.round : view.round - 1}` : ''}
        </Kicker>
        {view.stage === 'over' ? (
          <div className="flex items-center gap-[1.6vw]">
            <span className="animate-party-pop relative flex">
              {view.winnerIds.map((id) => (
                <PlayerToken key={id} avatar={who(id).avatar} name={who(id).name} className="h-[10vh] w-[10vh]" />
              ))}
              <Burst colors={CONFETTI} reach="16vh" />
            </span>
            <p className="font-[family-name:var(--font-display)] text-[8vh] leading-none font-bold text-[var(--home-gold)]">
              {view.winnerIds.map((id) => who(id).name).join(' and ')} {view.winnerIds.length > 1 ? 'win' : 'wins'} the Cup!
            </p>
          </div>
        ) : (
          trophyIds.length > 0 && (
            <p className="animate-home-fade font-[family-name:var(--font-display)] text-[5vh] leading-none font-bold text-[var(--home-gold)]">
              {trophyNames} {trophyIds.length > 1 ? 'win a trophy!' : 'wins a trophy!'}
            </p>
          )
        )}
        <div className="flex flex-1 items-center gap-[3vw]">
          <div className="flex-1">
            <Lanes view={view} who={who} changes={changes} details={details} />
          </div>
          <TrophySide view={view} />
        </div>
        {view.stage === 'results' && <UpNext view={view} who={who} />}
      </div>
    );
    body = result ? (
      <ResultsSequence view={view} who={who}>
        {scores}
      </ResultsSequence>
    ) : (
      scores
    );
  }

  return (
    <div className="flex h-screen w-full items-center px-[6vw] py-[5vh] font-[family-name:var(--font-read)] text-[var(--party-text)] select-none">
      <PartyBackdrop />
      <div key={`${view.stage}-${view.round}`} className="animate-home-fade flex h-full w-full items-center">
        {body}
      </div>
    </div>
  );
}
