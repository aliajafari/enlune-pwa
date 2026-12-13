import type { Recommendation, RecommendationsResponse } from '@enlune/core';

type Copy = { title: string; body: string };

/**
 * Words for the recommendation keys the back office uses. The backend sends only stable keys, so
 * new rules show up with a readable fallback until their copy lands here. General wellbeing only:
 * never diagnosis or treatment.
 */
const COPY: Record<string, Copy> = {
  balanced_meal: {
    title: 'A balanced plate',
    body: 'Pair protein, whole grains and vegetables to keep your energy steady through the day.',
  },
  gentle_walk: {
    title: 'A gentle walk',
    body: 'Twenty easy minutes outside can ease cramps and lift your mood.',
  },
  iron_rich_foods: {
    title: 'Iron-rich foods',
    body: 'Lentils, spinach, beans or red meat help replace the iron you lose during your period.',
  },
  hydrate: {
    title: 'Drink a little more water',
    body: 'Staying hydrated can help with bloating and headaches.',
  },
  warm_compress: {
    title: 'Warmth for cramps',
    body: 'A warm pad or bath on your lower belly relaxes the muscles that cramp.',
  },
  gentle_stretching: {
    title: 'Gentle stretching',
    body: 'A few minutes of slow stretches or yoga can loosen your back and hips.',
  },
  sleep_routine: {
    title: 'Protect your sleep',
    body: 'Go to bed at the same time tonight and keep screens away for the last half hour.',
  },
  magnesium_foods: {
    title: 'Magnesium on your plate',
    body: 'Nuts, seeds, dark chocolate and leafy greens are good sources.',
  },
  light_cardio: {
    title: 'Move a bit more',
    body: 'Energy is often higher in this phase: a run, a swim or a dance class can feel great.',
  },
  less_caffeine: {
    title: 'Go easy on caffeine',
    body: 'Less coffee in the afternoon can help with tender breasts and restless sleep.',
  },
};

/** Seeded rules use a `seed_` prefix; they share copy with the real key. */
function baseKey(key: string): string {
  return key.replace(/^seed_/, '');
}

/** "warm_compress" -> "Warm compress". */
function humanize(key: string): string {
  const words = baseKey(key).replace(/[_-]+/g, ' ').trim();
  return words ? words[0]!.toUpperCase() + words.slice(1) : 'A suggestion for today';
}

export function recommendationCopy(item: Pick<Recommendation, 'key' | 'type'>): Copy {
  return (
    COPY[baseKey(item.key)] ?? {
      title: humanize(item.key),
      body:
        item.type === 'meal'
          ? 'A food idea picked for where you are in your cycle.'
          : 'A small habit picked for where you are in your cycle.',
    }
  );
}

const PHASE_LINE: Record<RecommendationsResponse['cyclePhase'], string | null> = {
  menstrual: 'Picked for your period days.',
  follicular: 'Picked for the days after your period.',
  ovulatory: 'Picked for your fertile days.',
  luteal: 'Picked for the days before your next period.',
  unknown: null,
};

export function phaseLine(phase: RecommendationsResponse['cyclePhase']): string | null {
  return PHASE_LINE[phase];
}
