// Home's dark neon wall (the same as the Home TV) as a full-bleed phone
// backdrop, for every phone screen that isn't inside a game.

export function HomeWallBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--home-bg)]" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_55%_at_50%_15%,#2a1a1e_0%,#120b0d_80%)]" />
    </div>
  );
}
