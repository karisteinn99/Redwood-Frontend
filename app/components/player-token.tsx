'use client';

import { AVATAR_NAMES, isAvatar, type Avatar } from '@shared/avatars';

// A player's token: a neon ring in the player's colour with their initials
// inside. The avatar id is only a colour slot.
const COLORS: Record<Avatar, string> = {
  kettle: '#ffd23f',
  'alarm-clock': '#b388ff',
  slipper: '#5dff9b',
  'rubber-duck': '#33e6ff',
  'watering-can': '#ff8a3d',
  'desk-lamp': '#ff4d5e',
  toaster: '#f4f0e6',
  armchair: '#e070ff',
  teacup: '#ff6fb5',
  houseplant: '#2fe0c0',
  umbrella: '#ffb03d',
};

export const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  return (words.length > 1 ? words[0][0] + words[1][0] : words[0][0]).toUpperCase();
};

export const tokenColor = (avatar: string) => (isAvatar(avatar) ? COLORS[avatar] : '#a8959a');

export function PlayerToken({
  avatar,
  name = '',
  host = false,
  className = 'h-12 w-12',
}: {
  avatar: string;
  name?: string;
  host?: boolean;
  className?: string;
}) {
  const color = tokenColor(avatar);
  const text = initials(name);
  const label = (name || (isAvatar(avatar) ? AVATAR_NAMES[avatar] : 'a guest')) + (host ? ', host' : '');
  const dark = '#120b0d';
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={label} className={`shrink-0 overflow-visible ${className}`}>
      <circle cx="50" cy="50" r="44" fill={dark} />
      <circle cx="50" cy="50" r="44" fill="none" stroke={color} strokeWidth="9" opacity="0.35" style={{ filter: 'blur(4px)' }} />
      <circle cx="50" cy="50" r="44" fill="none" stroke={color} strokeWidth="5" />
      {text && (
        <text
          x="50"
          y="51"
          textAnchor="middle"
          dominantBaseline="central"
          fill={color}
          fontSize={text.length > 1 ? 34 : 44}
          fontWeight="700"
          style={{ fontFamily: 'var(--font-display), sans-serif', filter: `drop-shadow(0 0 3px ${color})` }}
        >
          {text}
        </text>
      )}
      {host && (
        <g transform="translate(78 78)">
          <circle r="15" fill="#fff1ea" stroke={dark} strokeWidth="3" />
          <circle cx="-4" cy="0" r="4.2" fill="none" stroke={dark} strokeWidth="2.6" />
          <path d="M0 0 H8 M5 0 V4 M8 0 V3" stroke={dark} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
