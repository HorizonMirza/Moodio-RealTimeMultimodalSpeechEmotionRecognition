/**
 * 10 Surface & Border Demos keeping Moodio's signature Electric Jade green (#00E599 / #059669)
 * Varies: Dark Mode black tone, Light Mode white tone, card/inner gradient, and border lines.
 */

export const COLOR_PALETTES = [
  {
    id: 1,
    name: '1. Charcoal & Alabaster (Neutral Thin Line)',
    dark: { canvas: '#0E1011', card: '#15181A', inner: '#101314', border: '#252A2E', text: '#F2F5F4', muted: '#8E999E', accent: '#00E599', accentSoft: 'rgba(0,229,153,0.14)', accentText: '#000000' },
    light: { canvas: '#E6E9E8', card: '#FAFBFB', inner: '#EFF2F1', border: '#CFD5D3', text: '#111815', muted: '#525E59', accent: '#059669', accentSoft: 'rgba(5,150,105,0.12)', accentText: '#FFFFFF' },
  },
  {
    id: 2,
    name: '2. Deep Carbon & Warm Paper (Subtle Jade Line)',
    dark: { canvas: '#0A0C0B', card: '#111614', inner: '#0C100E', border: '#1C2E27', text: '#F0F5F3', muted: '#869B92', accent: '#00E599', accentSoft: 'rgba(0,229,153,0.14)', accentText: '#000000' },
    light: { canvas: '#ECEAE4', card: '#FDFCF9', inner: '#F3F1EC', border: '#C5D6CE', text: '#171A18', muted: '#59635E', accent: '#059669', accentSoft: 'rgba(5,150,105,0.12)', accentText: '#FFFFFF' },
  },
  {
    id: 3,
    name: '3. Zinc Matte & Cool Silver (Crisp Line)',
    dark: { canvas: '#09090B', card: '#131316', inner: '#0D0D10', border: '#27272A', text: '#FAFAFA', muted: '#9CA3AF', accent: '#00E599', accentSoft: 'rgba(0,229,153,0.14)', accentText: '#000000' },
    light: { canvas: '#E4E4E7', card: '#FAFAFA', inner: '#F0F0F3', border: '#D4D4D8', text: '#09090B', muted: '#52525B', accent: '#059669', accentSoft: 'rgba(5,150,105,0.12)', accentText: '#FFFFFF' },
  },
  {
    id: 4,
    name: '4. Obsidian Slate & Mist White (Faint Line)',
    dark: { canvas: '#0C0F12', card: '#14191F', inner: '#0F1318', border: '#1F2832', text: '#F1F5F9', muted: '#8C9BAE', accent: '#00E599', accentSoft: 'rgba(0,229,153,0.14)', accentText: '#000000' },
    light: { canvas: '#E3E8EE', card: '#F8FAFC', inner: '#EDF2F7', border: '#CBD5E1', text: '#0F172A', muted: '#475569', accent: '#059669', accentSoft: 'rgba(5,150,105,0.12)', accentText: '#FFFFFF' },
  },
  {
    id: 5,
    name: '5. Smoked Graphite & Pearl Gray (Bold Line)',
    dark: { canvas: '#141617', card: '#1D2022', inner: '#171A1C', border: '#32383D', text: '#F3F6F8', muted: '#949FA8', accent: '#00E599', accentSoft: 'rgba(0,229,153,0.14)', accentText: '#000000' },
    light: { canvas: '#DFE3E6', card: '#F4F6F8', inner: '#E8ECEF', border: '#BFC7CE', text: '#14191E', muted: '#525E69', accent: '#059669', accentSoft: 'rgba(5,150,105,0.12)', accentText: '#FFFFFF' },
  },
  {
    id: 6,
    name: '6. Jet Black & Crisp Cloud (Emerald Hairline)',
    dark: { canvas: '#050706', card: '#0C100E', inner: '#080B0A', border: '#164030', text: '#F2F7F5', muted: '#859E94', accent: '#00E599', accentSoft: 'rgba(0,229,153,0.14)', accentText: '#000000' },
    light: { canvas: '#EAF0ED', card: '#FFFFFF', inner: '#F2F6F4', border: '#B4D1C4', text: '#0D1C15', muted: '#4A6358', accent: '#059669', accentSoft: 'rgba(5,150,105,0.12)', accentText: '#FFFFFF' },
  },
  {
    id: 7,
    name: '7. Matte Espresso & Ivory Cream (Warm Line)',
    dark: { canvas: '#131210', card: '#1C1B18', inner: '#161513', border: '#2E2C27', text: '#F6F4EF', muted: '#A09A90', accent: '#00E599', accentSoft: 'rgba(0,229,153,0.14)', accentText: '#000000' },
    light: { canvas: '#EAE6DF', card: '#FAF8F4', inner: '#F2EFE9', border: '#D3CCC0', text: '#1C1917', muted: '#59534C', accent: '#059669', accentSoft: 'rgba(5,150,105,0.12)', accentText: '#FFFFFF' },
  },
  {
    id: 8,
    name: '8. Soft Matte Ash & Fog (Ultra-Calm)',
    dark: { canvas: '#171919', card: '#202323', inner: '#1B1E1E', border: '#2F3434', text: '#F2F5F5', muted: '#9BA4A4', accent: '#00E599', accentSoft: 'rgba(0,229,153,0.14)', accentText: '#000000' },
    light: { canvas: '#E7E9E9', card: '#F4F6F6', inner: '#ECEFEF', border: '#D0D5D5', text: '#161B1B', muted: '#566060', accent: '#059669', accentSoft: 'rgba(5,150,105,0.12)', accentText: '#FFFFFF' },
  },
  {
    id: 9,
    name: '9. Neutral Carbon & Pure Off-White (Clean Line)',
    dark: { canvas: '#121212', card: '#1B1B1B', inner: '#161616', border: '#2C2C2C', text: '#EDEDED', muted: '#909090', accent: '#00E599', accentSoft: 'rgba(0,229,153,0.14)', accentText: '#000000' },
    light: { canvas: '#EAECEF', card: '#FFFFFF', inner: '#F3F5F7', border: '#D1D6DB', text: '#11161A', muted: '#5E6870', accent: '#059669', accentSoft: 'rgba(5,150,105,0.12)', accentText: '#FFFFFF' },
  },
  {
    id: 10,
    name: '10. Velvet Pine-Black & Mint-White (Emerald Line)',
    dark: { canvas: '#09110E', card: '#101D18', inner: '#0C1612', border: '#1E3A2F', text: '#ECF7F2', muted: '#85A396', accent: '#00E599', accentSoft: 'rgba(0,229,153,0.14)', accentText: '#000000' },
    light: { canvas: '#DCE7E2', card: '#F5FAF7', inner: '#E7F1EC', border: '#B5CCC1', text: '#0C1F17', muted: '#476357', accent: '#059669', accentSoft: 'rgba(5,150,105,0.12)', accentText: '#FFFFFF' },
  },
  {
    id: 11,
    name: '11. Original Pitch-Black & Mint (Sekarang)',
    dark: { canvas: '#080A09', card: '#030F0B', inner: '#020A07', border: '#116147', text: '#FFFFFF', muted: '#8FA69E', accent: '#00E599', accentSoft: 'rgba(0,229,153,0.15)', accentText: '#000000' },
    light: { canvas: '#F3F7F5', card: '#FFFFFF', inner: '#E6F4EE', border: '#CBE0D6', text: '#0B1F17', muted: '#486358', accent: '#0F5E42', accentSoft: 'rgba(15,94,66,0.12)', accentText: '#FFFFFF' },
  },
];
