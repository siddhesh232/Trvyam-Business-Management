import { colors } from '../constants/colors';
import { dimensions } from '../constants/dimensions';
import { radius, spacing } from './spacing';
import { shadows } from './shadows';
import { typography } from './typography';

/** Central design system. Light theme only for now (the brand is a light, paper-like palette). */
export const theme = { colors, spacing, radius, shadows, typography, dimensions } as const;

export type Theme = typeof theme;
