// Home-TV-only window metadata — kept separate from games/ui.tsx (which the
// join page also imports) so the join page never needs to know about windows.
export interface RoomDoor {
  gameId: string;
  label: string;
  // Which painting shows through the window (app/components/home/home-windows.ts).
  pane: 'dock' | 'ship' | 'pickle';
  // The room's colour: the window title's gradient, top to bottom, and the
  // colour its wave lights the motes in.
  title: [string, string, string];
  wave: [number, number, number];
}

// Left-to-right order of Home's room windows. The window still being built
// isn't listed here — it stays a separate trailing element in home-tv.tsx
// until a third room actually exists.
export const ROOM_DOORS: RoomDoor[] = [
// First version is focused on the Cup (Dec 2026): Go Fish and Liar's Dice are
// parked, not deleted. Only games listed here show on the phones' game list.
  { gameId: 'party-night', label: 'The Cup', pane: 'pickle', title: ['#fff6d6', '#ffe08a', '#ffc43d'], wave: [255, 196, 61] },
];
