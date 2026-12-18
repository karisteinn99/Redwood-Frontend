import { LAUREL_CUP_ART } from '@/app/components/home/temple-art';

// The Cup's Rome-neon pieces (Dec 2026, Kári's picks): carved Cinzel
// inscriptions, warm neon tubes, a golden Ionic column, tablets, and the
// laurel cup that replaced the trophy.

export const WARM = '#ffc43d';
export const GOLD = '#ffd27a';
export const TEAL = '#2fe0c0';
export const PLUM = '#c58cff';

// A neon tube: a pale core with a coloured glow, for SVG strokes.
export const tube = (color: string, width = 3): React.SVGProps<SVGElement> => ({
  fill: 'none',
  stroke: '#fff6ea',
  strokeWidth: width,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  style: { filter: `drop-shadow(0 0 3px ${color}) drop-shadow(0 0 10px ${color}) drop-shadow(0 0 22px ${color})` },
});

// Text glow for neon lettering.
export const glow = (color: string, k = 1) => ({
  textShadow: `0 0 ${0.04 * k}em ${color}, 0 0 ${0.14 * k}em ${color}, 0 0 ${0.34 * k}em ${color}`,
});

// Small grey caps line above a title ("ROUND VII · AFTER QUICK TAP").
export function Kicker({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={`font-[family-name:var(--font-roman)] text-[2.2vh] tracking-[0.5em] text-[var(--party-text-muted)] uppercase ${className}`}>
      {children}
    </p>
  );
}

// The big carved title ("PATH TO GLORY").
export function Inscription({ children, size = '5vh', className = '' }: { children: React.ReactNode; size?: string; className?: string }) {
  return (
    <p
      className={`font-[family-name:var(--font-roman)] leading-tight font-bold tracking-[0.35em] text-[#fff3d0] uppercase ${className}`}
      style={{ fontSize: size, ...glow(WARM, 0.8) }}
    >
      {children}
    </p>
  );
}

export function LaurelCup({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="-100 -112 200 200"
      className={`overflow-visible ${className}`}
      role="img"
      aria-label="the laurel"
      dangerouslySetInnerHTML={{ __html: LAUREL_CUP_ART }}
    />
  );
}

// A golden Ionic column, drawn in a 100×600 box.
export function GoldColumn({ className = '', color = WARM }: { className?: string; color?: string }) {
  const t = tube(color, 3.5) as React.SVGProps<SVGPathElement>;
  return (
    <svg viewBox="-40 -40 180 680" className={`overflow-visible ${className}`} aria-hidden="true">
      <path d="M0 0 V600 M100 0 V600" {...t} />
      <path d="M50 20 V580" {...(tube(color, 2) as React.SVGProps<SVGPathElement>)} opacity={0.6} />
      <path d="M-22 -14 H122 M-4 -14 a12 12 0 1 0 12 12 a6 6 0 1 0 -6 -6 M104 -14 a12 12 0 1 1 -12 12 a6 6 0 1 1 6 -6" {...t} />
      <path d="M-14 608 H114 M-34 630 H134" {...t} />
    </svg>
  );
}

// A tablet: a rounded neon frame, lit in a colour or dark when its light is off.
export function Tablet({
  color,
  lit = true,
  strong = false,
  className = '',
  children,
}: {
  color: string;
  lit?: boolean;
  strong?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative rounded-[1.4vh] bg-[#140d11]/85 transition-all duration-700 ${className}`}
      style={
        lit
          ? {
              border: `${strong ? 4 : 3}px solid #fff6ea`,
              boxShadow: `0 0 0.4vh ${color}, 0 0 1.4vh ${color}, 0 0 3vh ${color}${strong ? '' : '88'}, inset 0 0 1.4vh ${color}55`,
            }
          : { border: '3px solid #2e2228' }
      }
    >
      <div className="transition-opacity duration-700" style={{ opacity: lit ? 1 : 0.22, filter: lit ? 'none' : 'grayscale(1)' }}>
        {children}
      </div>
    </div>
  );
}
