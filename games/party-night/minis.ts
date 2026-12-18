import type { MiniId } from './definition';

// Each minigame's window colour (the only colour on Party night besides the
// players' own) and how it's explained on the TV and the phone.
export const MINI_INFO: Record<MiniId, { name: string; color: string; rules: string[]; phone: string }> = {
  'quick-tap': {
    name: 'Quick Tap',
    color: '#2f5fbf',
    rules: ['Three circles pop up on your phone, one after another.', 'Tap each one the moment it appears.', 'Fastest total time wins.'],
    phone: 'Tap each circle the moment it appears.',
  },
  versus: {
    name: 'Two Doors',
    color: '#b2492f',
    rules: ['Two answers, one is right.', 'Pick the wrong door and you’re out.', 'If everyone’s wrong, everyone stays in.'],
    phone: 'Two answers, one is right. The wrong door knocks you out.',
  },
  'same-pick': {
    name: 'Same Pick',
    color: '#8a3fa8',
    rules: ['A question with four answers.', 'Pick what most of the room will pick.', 'Match the crowd to score. Three questions.'],
    phone: 'Pick what most of the room will pick.',
  },
  closest: {
    name: 'Closest Guess',
    color: '#2f8f5b',
    rules: ['Dots flash up on the TV for a few seconds.', 'Guess how many there were on your phone.', 'Closest over two rounds wins.'],
    phone: 'Count the dots on the TV, then guess on your phone.',
  },
};

// How long Closest Guess shows its dots on the TV.
export const DOTS_SHOWN_MS = 6000;

// Two Doors is a format: the question pack is named after it.
export const miniTitle = (mini: { kind: MiniId; pack?: string }) =>
  mini.kind === 'versus' && mini.pack ? `${MINI_INFO.versus.name} · ${mini.pack}` : MINI_INFO[mini.kind].name;

export const placeLabel = (n: number) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);
