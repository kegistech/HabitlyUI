// Global design tokens (dark theme).
export const colors = {
  bg: '#0F172A',
  card: '#1E293B',
  cardGradientEnd: '#172033',
  elevated: '#334155',
  border: 'rgba(148, 163, 184, 0.12)',

  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: 'rgba(148, 163, 184, 0.6)',
  success: '#4ADE80',
  warning: '#FBBF24',
  danger: '#F87171',

  brandStart: '#00C9A7',
  brandEnd: '#00D26A',
  defaultAccent: '#38BDF8',
  gold: '#FFD700',
};

export const accents = {
  health: '#00C9A7',
  learning: '#6366F1',
  mindfulness: '#A78BFA',
  productivity: '#F59E0B',
  social: '#F472B6',
  default: '#38BDF8',
};

export const brandGradient = [colors.brandStart, colors.brandEnd];
export const cardGradient = [colors.card, colors.cardGradientEnd];

/** Convert '#RGB' / '#RRGGBB' to rgba() with the given alpha. Falls back to the default accent. */
export const withAlpha = (hex: string | undefined | null, alpha: number): string => {
  let h = (hex || '').trim().replace('#', '');
  if (h.length === 3) {
    h = h.split('').map((c) => c + c).join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(h)) {
    h = colors.defaultAccent.replace('#', '');
  }
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/** Returns a valid hex accent for a habit color, or the default accent. */
export const accentOf = (hex: string | undefined | null): string => {
  const h = (hex || '').trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(h) ? h : colors.defaultAccent;
};
