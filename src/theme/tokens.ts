export const lightColors = {
  cover: '#B3122E',
  coverDeep: '#950C24',
  onCover: '#FFFFFF',
  onCoverMuted: '#F7CDD3',
  page: '#F1F3F0',
  sheet: '#FFFFFF',
  sunken: '#E7EAE6',
  ink: '#1D1416',
  inkMuted: '#6A5E61',
  rule: '#DFE3DE',
  margin: '#E3A3AC',
  accent: '#B3122E',
  onAccent: '#FFFFFF',
  marigold: '#F6B93B',
  onMarigold: '#1D1416',
  income: '#0B7A5E',
  danger: '#B3261E',
  warning: '#8A5A00',
  stitchOff: '#D5DAD4',
  scrim: 'rgba(29,20,22,0.5)',
};

export type Colors = typeof lightColors;

export const darkColors: Colors = {
  cover: '#8E1028',
  coverDeep: '#730A1E',
  onCover: '#FFFFFF',
  onCoverMuted: '#F0BFC7',
  page: '#150D0F',
  sheet: '#221619',
  sunken: '#2F2024',
  ink: '#F5ECEC',
  inkMuted: '#B3A2A5',
  rule: '#3A292D',
  margin: '#8A3443',
  accent: '#FF8092',
  onAccent: '#2A060D',
  marigold: '#F6B93B',
  onMarigold: '#1D1416',
  income: '#4CC9A0',
  danger: '#FF8A80',
  warning: '#F6B93B',
  stitchOff: '#4A363B',
  scrim: 'rgba(0,0,0,0.65)',
};

/** Category, wallet and chart hues: [light, dark]. Order was validated for colour-blind separation. */
export const HUES = {
  brick: ['#C2412F', '#E2654F'],
  jade: ['#0F8A6C', '#1FA383'],
  amber: ['#C98500', '#BF8A14'],
  azure: ['#3D6FD1', '#5C8AE6'],
  plum: ['#A8479B', '#C264B4'],
  moss: ['#5E8C1F', '#729F2E'],
  teal: ['#0E8AA3', '#1F9DB8'],
  copper: ['#B8623A', '#C9774C'],
  iris: ['#7257C9', '#8D74DE'],
  rose: ['#C43D6B', '#DB5C88'],
} as const;

export type Hue = keyof typeof HUES;
export const HUE_NAMES = Object.keys(HUES) as Hue[];

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radius = { sm: 8, md: 12, lg: 18, xl: 26, full: 999 } as const;
/** Horizontal page gutter. */
export const GUTTER = 20;

export const fonts = {
  regular: 'AnekBangla_400Regular',
  medium: 'AnekBangla_500Medium',
  semibold: 'AnekBangla_600SemiBold',
  bold: 'AnekBangla_700Bold',
  heavy: 'AnekBangla_800ExtraBold',
} as const;

/** Line heights leave room for Bangla vowel signs above and below the headline. */
export const type = {
  figure: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 40 },
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 36 },
  heading: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 26 },
  body: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24 },
  amount: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  meta: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
} as const;

export type TypeVariant = keyof typeof type;
