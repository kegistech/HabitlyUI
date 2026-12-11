import { palette, withAlpha } from '../../styles/designTokens';

/** 5 heatmap levels: 0 nothing scheduled / future, 1 none done, 2 under half, 3 half or more, 4 all done. */
export const HEATMAP_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: withAlpha(palette.elevated, 0.35),
  1: withAlpha(palette.danger, 0.35),
  2: withAlpha(palette.success, 0.3),
  3: withAlpha(palette.success, 0.6),
  4: palette.success,
};
