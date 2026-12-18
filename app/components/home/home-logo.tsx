// The neon sign (the X2 look, Dec 2026): "go" bent in yellow script, HOME and
// GAMES in striped orange tubes, "the Cup" in cyan script underneath.
// Everything scales with `size` (the cap height of HOME, in px), so the same
// sign works on the TV, the front page and phones.
export function HomeLogo({ size = 160, cup = true, className = '' }: { size?: number; cup?: boolean; className?: string }) {
  const em = (k: number) => `${Math.round(size * k)}px`;
  return (
    <div className={`flex flex-col items-start select-none ${className}`} role="img" aria-label={cup ? 'go Home Games: the Cup' : 'go Home Games'}>
      <span
        aria-hidden="true"
        className="neon-yellow block font-[family-name:var(--font-script)] leading-none"
        style={{ fontSize: em(0.875), margin: `0 0 ${em(0.3)} ${em(0.06)}`, transform: 'rotate(-10deg)' }}
      >
        go
      </span>
      <span aria-hidden="true" className="neon-orange block font-[family-name:var(--font-logo)] leading-[1.05]" style={{ fontSize: em(1) }}>
        HOME
      </span>
      <span aria-hidden="true" className="neon-orange block font-[family-name:var(--font-logo)] leading-[1.05]" style={{ fontSize: em(1) }}>
        GAMES
      </span>
      {cup && (
        <span
          aria-hidden="true"
          className="neon-cyan block font-[family-name:var(--font-script)] leading-none"
          style={{ fontSize: em(0.75), margin: `-${em(0.1)} 0 0 ${em(1.75)}`, transform: 'rotate(-6deg)' }}
        >
          the Cup
        </span>
      )}
    </div>
  );
}
