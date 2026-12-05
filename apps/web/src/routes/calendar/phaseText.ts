import type { Phase } from '@enlune/core';

/** One line about each phase for the selected-day card (same copy as the mobile app). */
export const PHASE_DESCRIPTION: Record<Phase, string> = {
  period: 'Menstrual phase. Your period. Rest, warmth and iron-rich food can help.',
  predicted: 'Your next period is expected to start around here. An estimate, not medical advice.',
  follicular: 'Follicular phase. Energy usually rises after your period ends.',
  fertile: 'Fertile window. The chance of pregnancy is higher on these days.',
  ovulation: 'Likely ovulation day. The most fertile day of your cycle.',
  luteal:
    'Luteal phase. Some people notice cravings, bloating or lower energy before their period.',
};

export const LEGEND_NAME: Record<Phase, string> = {
  period: 'Period',
  predicted: 'Predicted',
  follicular: 'Follicular',
  fertile: 'Fertile',
  ovulation: 'Ovulation',
  luteal: 'Luteal',
};
