import { useEffect, useState } from 'react';

import { PlayerToken, tokenColor } from '@/app/components/player-token';
import { roman } from '@/lib/roman';

import type { PartyView } from './definition';
import type { Person } from './people';
import { GOLD, LaurelCup, WARM, glow } from './rome';

// Path to Glory: one lane of steps per player, all the same length, with a
// gold line where the final stretch starts. Earlier steps glow faintly in
// the player's colour, this round's new steps are lit full with a white
// edge, steps lost in the final stretch are dashed. The total is a Roman
// numeral at the end of the lane.

// The prize is the laurel cup.
export const Laurel = LaurelCup;

function stepStyle(n: number, color: string, points: number, change: number): React.CSSProperties {
  const before = points - change;
  if (change > 0 && n > before && n <= points)
    return { background: color, border: '2px solid #fff6ea', boxShadow: `0 0 10px ${color}` };
  if (n <= Math.min(points, before)) return { background: `${color}55`, border: `2px solid ${color}aa` };
  if (change < 0 && n > points && n <= before) return { border: `2px dashed ${color}` };
  return { border: '2px solid #3a2a31' };
}

// Just the steps, for the TV and for a phone's own lane.
export function LaneCells({
  color,
  points,
  change,
  goal,
  line,
  sprint,
  height,
  gap = '0.5vw',
}: {
  color: string;
  points: number;
  change: number;
  goal: number;
  line: number;
  sprint: boolean;
  height: string;
  gap?: string;
}) {
  return (
    <div className="relative grid flex-1" style={{ gridTemplateColumns: `repeat(${goal}, minmax(0, 1fr))`, columnGap: gap, height }}>
      {Array.from({ length: goal }, (_, i) => (
        <div key={i} className="rounded-[18%] transition-all duration-700" style={stepStyle(i + 1, color, points, change)} />
      ))}
      {sprint && line > 0 && line < goal && (
        // Centred in the gap after step `line`.
        <span
          className="pointer-events-none absolute -top-[25%] -bottom-[25%] w-[2px] -translate-x-1/2 rounded-full bg-[#ffe9b0]"
          style={{ left: `calc(${line} * (100% - ${goal - 1} * ${gap}) / ${goal} + ${line - 0.5} * ${gap})`, boxShadow: `0 0 6px ${WARM}, 0 0 14px ${WARM}` }}
        />
      )}
    </div>
  );
}

export function Lanes({
  view,
  who,
  changes = {},
}: {
  view: PartyView;
  who: (id: string) => Person;
  changes?: Record<string, number>;
}) {
  const { goal, line, sprint } = view.settings;
  // Start from before this round, then let the new points fill in.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 700);
    return () => clearTimeout(t);
  }, []);
  const rowH = Math.min(11, 60 / view.order.length);
  const lane = (id: string) => {
    const p = who(id);
    const change = settled ? (changes[id] ?? 0) : 0;
    const points = (view.points[id] ?? 0) - (settled ? 0 : (changes[id] ?? 0));
    const laurels = view.trophies[id] ?? 0;
    return (
      <div key={id} className="flex items-center gap-[1.2vw]" style={{ height: `${rowH}vh` }}>
        <span className="w-[10vw] truncate text-right text-[3vh]">{p.name}</span>
        <span className="relative shrink-0">
          <PlayerToken avatar={p.avatar} name={p.name} className="h-[6.4vh] w-[6.4vh]" />
          {laurels > 0 && (
            <span className="absolute -top-[1.6vh] -right-[1.6vh] flex">
              {Array.from({ length: laurels }, (_, i) => (
                <Laurel key={i} className="-ml-[1vh] h-[3.6vh] w-[3.6vh]" />
              ))}
            </span>
          )}
        </span>
        <LaneCells color={tokenColor(p.avatar)} points={points} change={change} goal={goal} line={line} sprint={sprint} height={`${Math.min(5, rowH * 0.5)}vh`} />
        <span className="w-[6vw] font-[family-name:var(--font-roman)] text-[3.6vh] font-bold text-[#fff3d0]" style={glow(WARM, 0.5)}>
          {roman(points)}
        </span>
        <span className="w-[3.4vw] text-[3vh] font-bold" style={{ color: change < 0 ? '#ff9f8a' : GOLD }}>
          {change > 0 ? `+${change}` : change < 0 ? `−${-change}` : ''}
        </span>
      </div>
    );
  };
  return (
    <div className="flex w-full flex-col">
      {sprint && line < goal && (
        <div className="flex gap-[1.2vw]">
          {/* Same columns as a lane, so the label sits over the line. */}
          <span className="w-[10vw]" />
          <span className="w-[6.4vh]" />
          <div className="relative flex-1">
            <span
              className="absolute bottom-[0.6vh] font-[family-name:var(--font-roman)] text-[1.8vh] tracking-[0.4em] whitespace-nowrap text-[var(--party-text-muted)] uppercase"
              style={{ left: `${(line / goal) * 100}%` }}
            >
              Final stretch
            </span>
          </div>
          <span className="w-[6vw]" />
          <span className="w-[3.4vw]" />
        </div>
      )}
      <div className="flex flex-col" style={{ gap: `${rowH * 0.25}vh` }}>
        {view.order.map(lane)}
      </div>
    </div>
  );
}
