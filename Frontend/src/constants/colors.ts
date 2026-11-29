/** Brand palette derived from the Trvyam logo (#253300). Reference these tokens; never hard-code colours in screens. */
export const colors = {
  primary: '#253300',
  primaryDark: '#1A2400',
  primaryMid: '#3F5A0E',
  primaryLight: '#7D9A3A',
  primaryTint: '#E6EDD3',
  onPrimary: '#FFFFFF',

  background: '#F7F5EC',
  surface: '#FFFFFF',
  surfaceMuted: '#EFEBDD',
  border: '#D9D6C6',
  overlay: 'rgba(26, 36, 0, 0.45)',

  text: '#1C1F14',
  textMuted: '#5F6652',
  textDisabled: '#9AA08B',

  success: '#2E7D32',
  successTint: '#E3F1E4',
  warning: '#B26A00',
  warningTint: '#FBEFD9',
  danger: '#B3261E',
  dangerTint: '#FBE4E2',
  info: '#1F5F8B',
  infoTint: '#DEEDF7',
} as const;

export type ColorToken = keyof typeof colors;
