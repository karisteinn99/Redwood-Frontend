'use client';

import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';

import { ROOM_DOORS } from '@/games/rooms';
import type { GameInfo } from '@shared/game';
import type { Player } from '@shared/party-types';

import { GuestRail } from './guest-rail';
import { StyledQr } from './styled-qr';
import { TEMPLE_ART } from './temple-art';

const STAGE_W = 1920, STAGE_H = 1080;

// Home's identity: the neon temple on a dark wall (Dec 2026, Kári's pick).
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
}: {
  code: string;
  joinUrl: string;
  players: Player[];
  doorRefs: Partial<Record<string, RefObject<HTMLDivElement | null>>>;
  /** Kept for the room page's call; every room is the Cup, so nothing shows it. */
  picked?: GameInfo | null;
}) {
  const scale = useStageScale();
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

        {/* The temple: the sign in the roof, Gloria Victori on the band, and
            the laurel cup on its pedestal between the columns. A game
            starting grows out of it (see the portal in room/[code]). */}
        <div ref={signRef} className="absolute top-[30px] left-[30px] z-[1] h-[960px] w-[1080px]" />
        <svg
          width={STAGE_W}
          height={STAGE_H}
          className="pointer-events-none absolute inset-0 z-[1]"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: TEMPLE_ART }}
        />
        <div className="absolute top-[200px] left-[110px] z-[1] w-[900px] text-center whitespace-nowrap" role="img" aria-label="go Home Games">
          <div className="neon-yellow font-[family-name:var(--font-script)] text-[80px] leading-[0.9]" style={{ transform: 'rotate(-6deg)' }}>
            go
          </div>
          <div className="neon-orange mt-[14px] font-[family-name:var(--font-logo)] text-[62px]">HOME GAMES</div>
        </div>
        <div className="neon-yellow absolute top-[436px] left-[110px] z-[1] w-[900px] text-center font-[family-name:var(--font-roman)] text-[32px] font-bold tracking-[18px]">
          GLORIA VICTORI
        </div>

        <aside className="absolute top-[110px] right-[90px] bottom-[330px] z-[1] w-[660px]">
          <GuestRail players={players} />
        </aside>

        <div className="absolute right-[110px] bottom-[70px] z-[1] flex items-center gap-7">
          <div className="h-[200px] w-[200px] overflow-hidden rounded-[18px] bg-[#fff1ea] p-2 shadow-[0_0_30px_rgba(51,230,255,0.25)]">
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
