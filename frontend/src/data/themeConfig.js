/**
 * Dashboard palettes, applied as --p-* CSS variables when the theme changes.
 * Fonts and the --m-* accent palette are defined in index.css.
 */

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
  accentText: '#FFFFFF',
};
