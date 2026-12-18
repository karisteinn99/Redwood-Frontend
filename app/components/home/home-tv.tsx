'use client';

import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';

import { ROOM_DOORS } from '@/games/rooms';
import { GAME_UI } from '@/games/ui';
import { playersLine } from '@/lib/players-line';
import type { GameInfo } from '@shared/game';
import type { Player } from '@shared/party-types';

import { ClockIcon } from './game-picker';
import { GuestRail } from './guest-rail';
import { HomeLogo } from './home-logo';
import { StyledQr } from './styled-qr';

const STAGE_W = 1920, STAGE_H = 1080;

// Up next: when the host presses Play, the sign shrinks into the top-left
// corner and the game's three-line rules fade in under it. Only transform and
// opacity move, so the TV's GPU keeps it smooth.
const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
const MOVE_MS = 950;

// A transition that waits for the moves when appearing, and goes first when
// disappearing, so nothing overlaps mid-flight.
const fade = (shown: boolean, inDelay = 520, ms = 480) => ({
  opacity: shown ? 1 : 0,
  transform: shown ? 'none' : 'translateY(14px)',
  transition: `opacity ${ms}ms ${EASE} ${shown ? inDelay : 0}ms, transform ${ms}ms ${EASE} ${shown ? inDelay : 0}ms`,
});

// Home's identity: the neon sign on a dark wall (the X2 look, Dec 2026).
// Laid out on a fixed 1920×1080 stage scaled to the screen, because the
// target is a 65" TV at 1080p and every size was reviewed in those pixels.
//
// The TV never takes input (the host picks games on their phone); the
// fullscreen icon is the one exception, a one-time setup action that only
// shows while the mouse moves.
// The portal transition into a game is driven by server state (see
// room/[code]/page.tsx), not by anything here.
function FullscreenButton() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  // Hidden until the mouse moves, then a faint icon that fades again after
  // a moment of stillness, so the TV doesn't look like a website.
  const [awake, setAwake] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', onChange);
    let t: ReturnType<typeof setTimeout> | undefined;
    const onMove = () => {
      setAwake(true);
      clearTimeout(t);
      t = setTimeout(() => setAwake(false), 2500);
    };
    window.addEventListener('mousemove', onMove);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      window.removeEventListener('mousemove', onMove);
      clearTimeout(t);
    };
  }, []);

  const toggle = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  return (
    <button
      onClick={toggle}
      aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
      className={`fixed top-4 right-4 z-20 p-2 text-[var(--home-text)] transition-opacity duration-500 hover:opacity-80 focus-visible:opacity-80 ${awake ? 'opacity-25' : 'opacity-0'}`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {isFullscreen ? (
          <path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" />
        ) : (
          <path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" />
        )}
      </svg>
    </button>
  );
}

// Scale that fits the 1920×1080 stage inside the viewport.
function useStageScale() {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return scale;
}

export function HomeTv({
  code,
  joinUrl,
  players,
  doorRefs,
  picked = null,
}: {
  code: string;
  joinUrl: string;
  players: Player[];
  doorRefs: Partial<Record<string, RefObject<HTMLDivElement | null>>>;
  picked?: GameInfo | null;
}) {
  const scale = useStageScale();
  // The Up next copy stays mounted a moment after the host goes back, so it
  // can fade out instead of vanishing.
  const [copyGame, setCopyGame] = useState<GameInfo | null>(picked);
  useEffect(() => {
    if (picked) return setCopyGame(picked);
    const t = setTimeout(() => setCopyGame(null), 500);
    return () => clearTimeout(t);
  }, [picked]);
  // A game starting grows out of the sign (see the portal in room/[code]).
  const signRef = doorRefs[ROOM_DOORS[0]?.gameId ?? ''];
  const short = `gohomegames.com/${code.toLowerCase()}`;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0d0809] select-none">
      <FullscreenButton />
      <div
        className="absolute top-1/2 left-1/2 h-[1080px] w-[1920px] overflow-hidden bg-[var(--home-bg)] font-[family-name:var(--font-display)] text-[var(--home-text)]"
        style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
      >
        <div className="home-wall absolute inset-0" />

        <div className="absolute top-[54px] bottom-[54px] left-[120px] z-[1] w-[1100px]">
          <div
            ref={signRef}
            className="absolute left-0 origin-top-left"
            style={{
              top: picked ? 30 : 170,
              transform: picked ? 'scale(0.5)' : 'none',
              transition: `transform ${MOVE_MS}ms ${EASE}, top ${MOVE_MS}ms ${EASE}`,
            }}
          >
            <HomeLogo size={190} />
          </div>
          {copyGame && (
            <UpNextCopy
              key={copyGame.id}
              game={copyGame}
              visible={!!picked}
              count={players.filter((p) => p.connected).length}
            />
          )}
        </div>

        <aside className="absolute top-[110px] right-[110px] bottom-[330px] z-[1] w-[520px]">
          <GuestRail players={players} />
        </aside>

        <div className="absolute right-[110px] bottom-[70px] z-[1] flex items-center gap-7">
          <div className="h-[200px] w-[200px] overflow-hidden rounded-[18px] bg-[#fff1ea] p-3 shadow-[0_0_30px_rgba(51,230,255,0.25)]">
            <StyledQr value={joinUrl} className="block h-full w-full" />
          </div>
          <div className="flex flex-col gap-2 whitespace-nowrap">
            <span className="neon-cyan text-[56px] leading-none tracking-[0.12em]">{code}</span>
            <span className="text-[28px] text-[var(--home-text-muted)]">{short}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// The Up next copy under the shrunken sign: the game's name, three short
// rule lines (the full rules are on the phones), how many it takes and how long.
function UpNextCopy({ game, count, visible }: { game: GameInfo; count: number; visible: boolean }) {
  const rules = GAME_UI[game.id]?.tvRules ?? [];
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setMounted(true)));
    return () => cancelAnimationFrame(raf);
  }, []);
  const shown = mounted && visible;
  return (
    <div className="absolute top-[400px] left-0 w-[1000px]">
      <p className="mb-3 text-[28px] tracking-[0.3em] text-[var(--home-text-muted)] uppercase" style={fade(shown, 700)}>
        Up next
      </p>
      <p className="neon-yellow text-[96px] leading-none whitespace-nowrap" style={fade(shown, 760)}>
        {game.name}
      </p>
      <ol className="mt-10 space-y-7">
        {rules.map(([head, line], i) => (
          <li key={head} className="flex gap-6" style={fade(shown, 860 + i * 110)}>
            <span className="neon-cyan w-9 text-[52px] leading-none">{i + 1}</span>
            <span>
              <b className="block text-[40px] leading-tight font-normal">{head}</b>
              <span className="block font-[family-name:var(--font-read)] text-[28px] leading-snug text-[var(--home-text-muted)]">{line}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-10 flex items-center gap-6 text-[30px] text-[var(--home-text-muted)]" style={fade(shown, 1250)}>
        <span>{playersLine(game, count).text}</span>
        {GAME_UI[game.id]?.playTime && (
          <span className="flex items-center gap-3 text-[var(--home-gold)]">
            <ClockIcon className="h-[30px] w-[30px]" />
            About {GAME_UI[game.id].playTime}
          </span>
        )}
      </p>
    </div>
  );
}
