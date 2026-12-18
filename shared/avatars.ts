// Player colours (ids kept from the old household-object tokens).
// Pure data, shared by the Worker (validation/dedup) and the client (picker).
// Order is the fallback order when a pick is taken. The drawings live in
// app/components/player-token.tsx.
export const AVATARS = [
  'kettle',
  'alarm-clock',
  'slipper',
  'rubber-duck',
  'watering-can',
  'desk-lamp',
  'toaster',
  'armchair',
  'teacup',
  'houseplant',
  'umbrella',
] as const;
// (The key is not a character: it's the host's badge on their token.)

export type Avatar = (typeof AVATARS)[number];

export const AVATAR_NAMES: Record<Avatar, string> = {
  kettle: 'yellow',
  'alarm-clock': 'violet',
  slipper: 'green',
  'rubber-duck': 'cyan',
  'watering-can': 'orange',
  'desk-lamp': 'red',
  toaster: 'white',
  armchair: 'magenta',
  teacup: 'pink',
  houseplant: 'teal',
  umbrella: 'amber',
};

export const isAvatar = (value: unknown): value is Avatar =>
  typeof value === 'string' && (AVATARS as readonly string[]).includes(value);
