/**
 * Locked 4-Emotion Color Map:
 * - Happy: Blue
 * - Sad: Yellow
 * - Angry: Red
 * - Neutral: Green
 */
export const EMOTION_COLORS = {
  Happy: {
    hex: '#38BDF8',
    lightHex: '#0284C7',
    soft: 'rgba(56, 189, 248, 0.16)',
    border: 'rgba(56, 189, 248, 0.48)',
  },
  Sad: {
    hex: '#FACC15',
    lightHex: '#CA8A04',
    soft: 'rgba(250, 204, 21, 0.16)',
    border: 'rgba(250, 204, 21, 0.48)',
  },
  Angry: {
    hex: '#F43F5E',
    lightHex: '#DC2626',
    soft: 'rgba(244, 63, 94, 0.16)',
    border: 'rgba(244, 63, 94, 0.50)',
  },
  Neutral: {
    hex: '#00E599',
    lightHex: '#059669',
    soft: 'rgba(0, 229, 153, 0.16)',
    border: 'rgba(0, 229, 153, 0.48)',
  },
};

export const EMOTION_KEYS = Object.keys(EMOTION_COLORS);

export function getEmotionColor(label, isDark = true) {
  const entry = EMOTION_COLORS[label] || EMOTION_COLORS.Neutral;
  return {
    color: isDark ? entry.hex : entry.lightHex,
    soft: entry.soft,
    border: entry.border,
  };
}
