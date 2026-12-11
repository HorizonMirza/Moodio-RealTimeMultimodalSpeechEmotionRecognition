/**
 * Moodio Locked Production Design Tokens
 * - Accent: Electric Jade (#00E599 Dark / #059669 Light)
 * - Dark Mode: Soft Obsidian-Jade Welcome Match
 * - Light Mode: Cool Slate Mist
 * - Fonts: DM Sans (UI) + Sora (Numbers)
 */

export const UI_FONT_FAMILY = '"DM Sans", sans-serif';
export const NUM_FONT_FAMILY = '"Sora", sans-serif';
export const RIM_STYLE = '4';

export const ACCENT_THEME_VARS = {
  '--m-canvas': '2 12 9',
  '--m-surface': '5 26 19',
  '--m-elevated': '10 61 44',
  '--m-hairline': '17 97 71',
  '--m-track': '14 74 54',
  '--m-accent': '0 229 153',
  '--m-accent-deep': '0 168 107',
  '--m-text-mint': '201 255 234',
  '--m-glow': 'rgba(0, 229, 153, 0.45)',
  '--m-glow-strong': 'rgba(0, 229, 153, 0.72)',
  '--m-ray-a': '#093426',
  '--m-ray-b': '#041711',
  '--m-ray-stroke': '#116147',
};

export const DARK_MODE_VARS = {
  canvas: '#121212',
  card: '#081410',
  cardBg: 'linear-gradient(180deg, rgba(0, 229, 153, 0.09) 0%, #091712 22%, #060E0B 100%)',
  cardShadow:
    'inset 0 1px 0 rgba(180, 255, 225, 0.48), inset 0 10px 20px -14px rgba(0, 229, 153, 0.30)',
  inner: '#07110D',
  border: 'rgba(0, 229, 153, 0.30)',
  text: '#EFF6F3',
  muted: '#8FA49B',
  accent: '#00E599',
  accentSoft: 'rgba(0, 229, 153, 0.14)',
  accentText: '#000000',
};

export const LIGHT_MODE_VARS = {
  canvas: '#E8EEF4',
  card: '#FFFFFF',
  cardBg: '#FFFFFF',
  cardShadow: '0 2px 6px -2px rgba(15,23,42,0.08)',
  inner: '#F1F5F9',
  border: '#CBD5E1',
  text: '#0F172A',
  muted: '#475569',
  accent: '#059669',
  accentSoft: 'rgba(5,150,105,0.11)',
  accentText: '#FFFFFF',
};
