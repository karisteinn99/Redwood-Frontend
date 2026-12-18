/* eslint-disable @typescript-eslint/no-explicit-any */
// Pure checks of the host's fixes in games/party-night (no server needed).
// Usage: npx tsx scripts/party-night-fixes.ts
import { VERSUS_PACKS } from '../games/party-night/content';
import { partyNightGame as g, type PartyState, type PartyAction } from '../games/party-night/definition';

let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const ctx = { random, hostId: 'h' } as Parameters<typeof g.reduce>[3];
let failed = false;
const ok = (c: boolean, m: string) => (c ? console.log(`✓ ${m}`) : ((failed = true), console.error(`✗ ${m}`)));
const run = (s: PartyState, a: PartyAction, who = 'h') => {
  const r = g.reduce(s, a, who, ctx);
  if ('error' in r) throw new Error(r.error);
  return r.state;
};

// Host + one guest, straight to a Two Doors minigame.
let s = g.init([{ id: 'h', name: 'H' }, { id: 'p', name: 'P' }] as never, ctx);
s = run(s, { type: 'begin' });
// Force Two Doors.
s = { ...s, mini: { kind: 'versus', pack: 0, questions: [0, 1, 2], index: 0, alive: ['h', 'p'], picks: {}, outAt: {}, reveal: null } as any };
s = run(s, { type: 'go' });
const q0 = VERSUS_PACKS[0].questions[0];
const wrong = q0.answer === 'a' ? 'b' : 'a';
s = run(s, { type: 'pick', choice: q0.answer }, 'h');
s = run(s, { type: 'pick', choice: wrong }, 'p');
ok(s.stage === 'results' && s.result?.placings.find((p) => p.id === 'h')?.place === 1, 'H wins Two Doors when P picks wrong');
ok(!!g.viewFor(s, { kind: 'player', id: 'h' } as never).fix.flip, 'host can flip the last question after the minigame');
const before = { ...s.points };

// Flip: P was right after all.
let f = run(s, { type: 'fix', fix: 'flip' });
ok(f.result?.placings.find((p) => p.id === 'p')?.place === 1, 'after flipping, P wins');
ok(f.points.p === 3 && f.points.h === 2, 'points re-counted from before the minigame (P 3, H 2)');
ok(f.mini.kind === s.mini.kind && f.round === s.round, 'next minigame stays lined up');
ok(f.fixes?.[0].kind === 'flip' && f.fixes[0].question?.answer === q0[wrong].label, 'fix is logged with the corrected answer');

// Places by hand.
f = run(s, { type: 'fix', fix: 'places', places: { h: 2, p: 1 } });
ok(f.points.p === 3 && f.points.h === 2, 'places by hand give 3 and 2');

// Replay: no points, same minigame again.
f = run(s, { type: 'fix', fix: 'replay' });
ok(f.stage === 'intro' && f.mini.kind === 'versus' && f.points.h === 0 && f.points.p === 0, 'replay undoes points and replays Two Doors');
ok(f.round === s.round - 1 && f.bag[0] === s.mini.kind, 'replay puts the next minigame back in the bag');
ok(JSON.stringify(before) !== JSON.stringify(f.points) || before.h === 0, 'replay changed the scores back');

// Guests can't fix; nothing to fix once the next minigame starts.
ok('error' in g.reduce(s, { type: 'fix', fix: 'replay' }, 'p', ctx), 'only the host can fix');
const started = run(s, { type: 'go' });
ok('error' in g.reduce(started, { type: 'fix', fix: 'replay' }, 'h', ctx), 'no result fixes once the next minigame has started');

// Mid-game: swap and flip a question while others still play.
let m: PartyState = { ...s, stage: 'play', points: { h: 0, p: 0 }, mini: { kind: 'versus', pack: 0, questions: [0, 1, 2, 3], index: 0, alive: ['h', 'p'], picks: {}, outAt: {}, reveal: null } as any };
m = run(m, { type: 'pick', choice: q0.answer }, 'h');
m = run(m, { type: 'pick', choice: q0.answer }, 'p');
ok(m.stage === 'play' && (m.mini as any).index === 1, 'both right, question II comes up');
const sw = run(m, { type: 'fix', fix: 'swap' });
ok((sw.mini as any).index === 0 && (sw.mini as any).questions[0] !== 0 && !(sw.mini as any).questions.slice(1).includes((sw.mini as any).questions[0]), 'swap asks a fresh question in its place');
const fl = run(m, { type: 'fix', fix: 'flip' });
ok((fl.mini as any).reveal.savedAll === true && (fl.mini as any).alive.length === 2, 'flipping when everyone was right: all wrong, so all stay');

process.exit(failed ? 1 : 0);
