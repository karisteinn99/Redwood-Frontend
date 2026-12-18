import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { PlayerToken, tokenColor } from '@/app/components/player-token';
import { roman } from '@/lib/roman';

import { TAPS, tapCost, tapTotal, SLOW_MS } from './definition';
import type { VersusQuestion } from './content';
import type { Person } from './people';
import { GoldColumn, Inscription, Kicker, PLUM, TEAL, Tablet, WARM, glow } from './rome';

// The Cup's minigame screens in the Rome-neon look (Kári's picks, Dec 2026):
// Quick Tap and Closest Guess on lit tablets, Two Doors split by a golden column.

type Who = (id: string) => Person;

// Steps a short staged reveal forward: 0, then 1 after `at[0]` ms, 2 after `at[1]`…
function useSteps(at: number[], run = true) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!run) return;
    const ts = at.map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return step;
}

function Header({ kicker, title, size }: { kicker: string; title: React.ReactNode; size?: string }) {
  return (
    <div className="flex flex-col items-center gap-[1.6vh] text-center">
      <Kicker>{kicker}</Kicker>
      <Inscription size={size}>{title}</Inscription>
    </div>
  );
}

// Tablets in one row for up to four players, two rows beyond that.
const tabletGrid = (n: number) => ({ gridTemplateColumns: `repeat(${n <= 4 ? n : Math.ceil(n / 2)}, minmax(0, 17vw))` });

const seconds = (ms: number) => `${(ms / 1000).toFixed(2)}s`;

// Quick Tap: a tablet per player with each tap's time and the total. With
// `final`, every light goes out after a beat except the fastest hands.
export function QuickTapTablets({
  kicker,
  order,
  who,
  times,
  final = false,
}: {
  kicker: string;
  order: string[];
  who: Who;
  times: Record<string, number[]>;
  final?: boolean;
}) {
  const step = useSteps([1600], final);
  const done = (id: string) => (times[id]?.length ?? 0) >= TAPS;
  const totals = order.filter(done).map((id) => tapTotal(times[id]));
  const best = totals.length ? Math.min(...totals) : null;
  const fastest = order.filter((id) => done(id) && tapTotal(times[id]) === best);
  const two = order.length > 4;
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-[6vh]">
      <Header kicker={kicker} title={final ? 'Fastest hands' : 'Watch your phone'} />
      <div className="grid justify-center gap-x-[2vw] gap-y-[3vh]" style={tabletGrid(order.length)}>
        {order.map((id) => {
          const p = who(id);
          const color = tokenColor(p.avatar);
          const t = times[id] ?? [];
          return (
            <Tablet key={id} color={color} lit={!(final && step >= 1 && !fastest.includes(id))} strong={final && step >= 1}>
              <div className={`flex flex-col items-center ${two ? 'gap-[0.8vh] px-[1vw] py-[2vh]' : 'gap-[1.4vh] px-[1.4vw] py-[3vh]'}`}>
                <PlayerToken avatar={p.avatar} name={p.name} className={two ? 'h-[5vh] w-[5vh]' : 'h-[6.4vh] w-[6.4vh]'} />
                <span className="max-w-full truncate text-[2.4vh] text-[var(--party-text-muted)]">{p.name}</span>
                <div className="flex flex-col gap-[0.6vh]">
                  {Array.from({ length: TAPS }, (_, i) => (
                    <span key={i} className="flex items-baseline gap-[0.8vw] text-[3vh]">
                      <span className="w-[2.4vw] text-right font-[family-name:var(--font-roman)] text-[2vh] text-[var(--party-text-muted)]">
                        {roman(i + 1)}
                      </span>
                      <span className="w-[5vw]" style={{ opacity: i < t.length ? 1 : 0.25 }}>
                        {i < t.length ? (tapCost(t[i]) >= SLOW_MS ? 'miss' : seconds(t[i])) : '·'}
                      </span>
                    </span>
                  ))}
                </div>
                <span className="h-[2px] w-full rounded-full" style={{ background: `${color}99` }} />
                <span className={`${two ? 'text-[4vh]' : 'text-[5.4vh]'} leading-none font-semibold`}>
                  {done(id) ? seconds(tapTotal(t)) : '…'}
                </span>
              </div>
            </Tablet>
          );
        })}
      </div>
    </div>
  );
}

// Closest Guess: everyone's guess on a tablet under THE TRUTH. Three beats:
// the guesses with the truth still a "?", then the truth and how far off
// each guess was, then every light goes out except the closest.
export function ClosestTablets({
  kicker,
  prompt,
  answer,
  guesses,
  order,
  who,
}: {
  kicker: string;
  prompt: string;
  answer: number;
  guesses: Record<string, number>;
  order: string[];
  who: Who;
}) {
  const step = useSteps([1500, 3300]);
  const off = (id: string) => (guesses[id] === undefined ? Infinity : Math.abs(guesses[id] - answer));
  const best = Math.min(...order.map(off));
  const closest = best === Infinity ? [] : order.filter((id) => off(id) === best);
  const two = order.length > 4;
  const names = closest.map((id) => who(id).name);
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-[5vh]">
      <Header kicker={kicker} title={prompt} size="4.6vh" />
      <Tablet color={WARM} strong={step >= 1}>
        <div className="flex w-[22vw] flex-col items-center gap-[1vh] py-[2.4vh]">
          <span className="font-[family-name:var(--font-roman)] text-[2vh] tracking-[0.4em] text-[var(--party-text-muted)] uppercase">The truth</span>
          <span className="font-[family-name:var(--font-roman)] text-[9vh] leading-none font-bold text-[#fff3d0]" style={glow(WARM, 0.6)}>
            {step >= 1 ? answer : '?'}
          </span>
        </div>
      </Tablet>
      <div className="grid justify-center gap-x-[2vw] gap-y-[3vh]" style={tabletGrid(order.length)}>
        {order.map((id) => {
          const p = who(id);
          const g = guesses[id];
          return (
            <Tablet key={id} color={tokenColor(p.avatar)} lit={step < 2 || closest.includes(id)} strong={step >= 2}>
              <div className={`flex flex-col items-center ${two ? 'gap-[0.6vh] py-[1.6vh]' : 'gap-[1vh] py-[2.4vh]'}`}>
                <PlayerToken avatar={p.avatar} name={p.name} className={two ? 'h-[4.6vh] w-[4.6vh]' : 'h-[6vh] w-[6vh]'} />
                <span className={`${two ? 'text-[5vh]' : 'text-[6.4vh]'} leading-none font-semibold`}>{g ?? '–'}</span>
                <span
                  className="font-[family-name:var(--font-roman)] text-[2vh] tracking-[0.3em] text-[var(--party-text-muted)] uppercase transition-opacity duration-500"
                  style={{ opacity: step >= 1 && g !== undefined ? 1 : 0 }}
                >
                  {off(id) === 0 ? 'Spot on' : `Off by ${g === undefined ? '' : off(id)}`}
                </span>
              </div>
            </Tablet>
          );
        })}
      </div>
      <p
        className="font-[family-name:var(--font-roman)] text-[4vh] font-bold tracking-[0.3em] text-[#fff3d0] uppercase transition-opacity duration-700"
        style={{ ...glow(WARM, 0.6), opacity: step >= 2 ? 1 : 0 }}
      >
        {names.length ? `${names.join(' and ')} ${names.length > 1 ? 'are' : 'is'} closest` : 'Nobody guessed'}
      </p>
    </div>
  );
}

const SIDES = [
  { key: 'a', numeral: 'I', color: TEAL, wash: 'rgba(47,224,192,0.10)' },
  { key: 'b', numeral: 'II', color: PLUM, wash: 'rgba(197,140,255,0.10)' },
] as const;

// Two Doors: the screen split by one golden column, answer I on the teal
// side and II on the plum side. While people choose, the tokens at the top
// light up as they lock in (nobody's pick shows). On the reveal the right
// side brightens with the players who picked it, the wrong side goes dark.
export function VersusSplit({
  kicker,
  prompt,
  a,
  b,
  waiting,
  locked,
  reveal,
  standing,
  fallen,
  who,
}: {
  kicker: string;
  prompt: string;
  a: { label: string; value?: string };
  b: { label: string; value?: string };
  waiting: string[];
  locked: string[];
  reveal: { answer: VersusQuestion['answer']; rightIds: string[]; wrongIds: string[]; savedAll: boolean } | null;
  standing: number;
  fallen: number;
  who: Who;
}) {
  const answers = { a, b };
  // Long answers get smaller so they never reach the column.
  const size = (label: string) => (label.length <= 6 ? '10vh' : label.length <= 10 ? '7vh' : label.length <= 18 ? '5.4vh' : '4.4vh');
  // Portalled to the body: the stage's fade-in transform would otherwise
  // pin this "fixed" split to the padded stage instead of the whole screen.
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="animate-home-fade fixed inset-0 z-10 overflow-hidden font-[family-name:var(--font-read)] text-[var(--party-text)]">
      {SIDES.map((s, i) => {
        const right = reveal ? reveal.answer === s.key : null;
        return (
          <div
            key={s.key}
            className="absolute inset-y-0 w-1/2 transition-[background,opacity] duration-700"
            style={{
              left: i === 0 ? 0 : '50%',
              background: `radial-gradient(ellipse 90% 70% at ${i === 0 ? '40%' : '60%'} 50%, ${right ? s.wash.replace('0.10', '0.22') : s.wash}, transparent 80%)`,
              opacity: right === false ? 0.35 : 1,
            }}
          >
            <div className={`absolute top-[30vh] flex flex-col items-center gap-[3vh] text-center ${i === 0 ? 'right-[8vw] left-[4vw]' : 'right-[4vw] left-[8vw]'}`}>
              <span className="font-[family-name:var(--font-roman)] text-[5vh] font-bold text-[#f2fffb]" style={glow(s.color, 0.6)}>
                {s.numeral}
              </span>
              <span
                className="font-[family-name:var(--font-roman)] leading-[1.1] font-bold tracking-[0.12em] text-[#f6fffd] uppercase"
                style={{ fontSize: size(answers[s.key].label), ...glow(s.color, 0.7) }}
              >
                {answers[s.key].label}
              </span>
              {right && answers[s.key].value && <span className="text-[3vh] text-[var(--party-text-muted)]">{answers[s.key].value}</span>}
              {reveal && (
                <span className="mt-[2vh] flex flex-wrap justify-center gap-[1.2vw]">
                  {(right ? reveal.rightIds : reveal.wrongIds).map((id) => (
                    <PlayerToken key={id} avatar={who(id).avatar} name={who(id).name} className="h-[6.4vh] w-[6.4vh]" />
                  ))}
                </span>
              )}
            </div>
          </div>
        );
      })}
      <GoldColumn className="absolute top-[27vh] left-1/2 h-[60vh] -translate-x-1/2" color={WARM} />
      <div className="absolute inset-x-[6vw] top-[6vh] flex flex-col items-center gap-[1.6vh] text-center">
        <Kicker>{kicker}</Kicker>
        <p className="font-[family-name:var(--font-roman)] text-[5vh] leading-tight font-bold text-[#fff3d0]" style={glow(WARM, 0.6)}>
          {prompt}
        </p>
        {!reveal && (
          <span className="mt-[1vh] flex gap-[0.8vw]">
            {waiting.map((id) => (
              <span key={id} className="transition-opacity duration-500" style={{ opacity: locked.includes(id) ? 1 : 0.3 }}>
                <PlayerToken avatar={who(id).avatar} name={who(id).name} className="h-[4.4vh] w-[4.4vh]" />
              </span>
            ))}
          </span>
        )}
        {reveal?.savedAll && <p className="text-[3vh] text-[var(--party-text-muted)]">Everyone fell, so everyone stands again.</p>}
      </div>
      <p className="absolute bottom-[6vh] left-[3vw] font-[family-name:var(--font-roman)] text-[2.6vh] tracking-[0.4em] text-[#e9fff9] uppercase">
        Standing · {roman(standing)}
      </p>
      <p className="absolute right-[3vw] bottom-[6vh] font-[family-name:var(--font-roman)] text-[2.6vh] tracking-[0.4em] text-[var(--party-text-muted)] uppercase">
        Fallen · {roman(fallen)}
      </p>
    </div>,
    document.body
  );
}

// The rules line under the Path to Glory.
export function GloryRules({ goal, laurels }: { goal: number; laurels: number }) {
  return (
    <p className="text-center font-[family-name:var(--font-roman)] text-[2.2vh] tracking-[0.45em] text-[var(--party-text-muted)] uppercase">
      {roman(goal)} steps to a laurel · first to {roman(laurels)} {laurels === 1 ? 'laurel' : 'laurels'}
    </p>
  );
}

