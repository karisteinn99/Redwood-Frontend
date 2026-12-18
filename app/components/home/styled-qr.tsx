import qrcode from 'qrcode-generator';
import { useMemo } from 'react';

const INK = '#120b0d';
const PAPER = '#fff1ea';
const QUIET = 4;

// Home's QR: round dot modules and rounded finder eyes, nothing in the centre.
export function StyledQr({ value, className }: { value: string; className?: string }) {
  const { n, dots } = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    const inEye = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
    const dots: [number, number][] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c) && !inEye(r, c)) dots.push([c + 0.5, r + 0.5]);
    return { n, dots };
  }, [value]);

  const eyes = [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ];
  const size = n + QUIET * 2;
  return (
    <svg viewBox={`${-QUIET} ${-QUIET} ${size} ${size}`} role="img" aria-label={`QR code to join: ${value}`} className={className}>
      <rect x={-QUIET} y={-QUIET} width={size} height={size} fill={PAPER} />
      <g fill={INK}>
        {dots.map(([x, y]) => (
          <circle key={`${x},${y}`} cx={x} cy={y} r="0.43" />
        ))}
      </g>
      {eyes.map(([x, y]) => (
        <g key={`${x},${y}`} fill={INK}>
          <rect x={x + 0.5} y={y + 0.5} width="6" height="6" rx="1.2" fill="none" stroke={INK} strokeWidth="1" />
          <rect x={x + 2} y={y + 2} width="3" height="3" rx="0.6" />
        </g>
      ))}
    </svg>
  );
}
