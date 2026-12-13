import { PHASE_LABEL, type Phase } from '@enlune/core';
import { ChevronForwardIcon } from '@/components/icons';
import styles from './today.module.css';

type Tip = { kind: 'Lifestyle' | 'Meal'; title: string; detail: string };

const REST: [Tip, Tip] = [
  {
    kind: 'Lifestyle',
    title: 'Rest and warmth',
    detail: 'A heat pad and gentle stretches can ease cramps',
  },
  { kind: 'Meal', title: 'Iron-rich food', detail: 'Lentils, spinach and beans help replace iron' },
];
const ACTIVE: [Tip, Tip] = [
  { kind: 'Lifestyle', title: 'Move more', detail: 'A good time for a harder workout' },
  { kind: 'Meal', title: 'Plenty of water', detail: 'Stay hydrated while energy is high' },
];

/** Two general wellbeing tips per phase (same copy as the mobile app). Not medical advice. */
export const PHASE_TIPS: Record<Phase, [Tip, Tip]> = {
  period: REST,
  predicted: REST,
  follicular: [
    {
      kind: 'Lifestyle',
      title: 'Try something new',
      detail: 'Energy usually rises after your period',
    },
    { kind: 'Meal', title: 'Fresh and light', detail: 'Vegetables, fruit and whole grains' },
  ],
  fertile: ACTIVE,
  ovulation: ACTIVE,
  luteal: [
    { kind: 'Lifestyle', title: 'Gentle walk', detail: 'Light movement can lift your mood' },
    { kind: 'Meal', title: 'Slow carbs', detail: 'Oats and whole grains keep energy steady' },
  ],
};

/** "For today": two tips for the current phase. */
export function ForToday({ phase, onMore }: { phase: Phase; onMore?: () => void }) {
  return (
    <section className={styles.forToday} aria-labelledby="for-today">
      <div className={styles.forHead}>
        <h2 id="for-today" className={styles.forTitle}>
          For today
        </h2>
        <span className={styles.forPhase}>{PHASE_LABEL[phase]}</span>
      </div>
      <div className={styles.tips}>
        {PHASE_TIPS[phase].map((tip) => (
          <article
            key={tip.kind}
            className={`${styles.tip} ${tip.kind === 'Meal' ? styles.tipMeal : styles.tipLife}`}
          >
            <span className={styles.tipKind}>{tip.kind}</span>
            <h3 className={styles.tipTitle}>{tip.title}</h3>
            <p className={styles.tipDetail}>{tip.detail}</p>
          </article>
        ))}
      </div>
      {onMore ? (
        <button type="button" className={styles.more} onClick={onMore}>
          More suggestions for today
          <span className="flip-rtl">
            <ChevronForwardIcon size={16} />
          </span>
        </button>
      ) : null}
    </section>
  );
}
