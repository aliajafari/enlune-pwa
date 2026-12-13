import { motion } from 'motion/react';
import { useQuery } from '@tanstack/react-query';
import { commonErrorMessage, toLocalDate } from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { PlusGate } from '@/components/plus/PlusGate';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useSession } from '@/lib/session';
import { phaseLine, recommendationCopy } from './copy';
import styles from './recommendations.module.css';

const TITLE = 'Suggestions for today';
const DESCRIPTION = 'Food and small habits picked for your cycle phase and how you feel today.';

/** Today's food and lifestyle suggestions from the managed rules. Part of Enlune Plus. */
export function RecommendationsPage() {
  return (
    <PlusGate feature="recommendations" title={TITLE} description={DESCRIPTION} back="/">
      <Suggestions />
    </PlusGate>
  );
}

function Suggestions() {
  const { api } = useSession();
  const reveal = useReveal();
  const today = toLocalDate(new Date());
  const query = useQuery({
    queryKey: ['recommendations', today],
    queryFn: () => api.recommendations.forDate(today),
  });
  const data = query.data;
  const intro = data ? phaseLine(data.cyclePhase) : null;

  return (
    <>
      <ScreenHeader title={TITLE} back="/" />
      <div className={styles.body}>
        {query.isError ? (
          <>
            <FormAlert message={commonErrorMessage(query.error)} />
            <Button variant="outline" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </>
        ) : !data ? (
          <p className={styles.note}>Loading…</p>
        ) : (
          <>
            {intro ? <p className={styles.intro}>{intro}</p> : null}
            {data.recommendations.length === 0 ? (
              <section className={styles.card}>
                <p className={styles.text}>
                  Nothing new for today. Log how you feel and check back tomorrow.
                </p>
              </section>
            ) : (
              <ul className={styles.list}>
                {data.recommendations.map((item, index) => {
                  const copy = recommendationCopy(item);
                  const meal = item.type === 'meal';
                  return (
                    <motion.li key={item.key} className={styles.card} {...reveal(index)}>
                      <span className={`${styles.pill} ${meal ? styles.mint : styles.lavender}`}>
                        {meal ? 'Food' : 'Lifestyle'}
                      </span>
                      <h2 className={styles.title}>{copy.title}</h2>
                      <p className={styles.text}>{copy.body}</p>
                    </motion.li>
                  );
                })}
              </ul>
            )}
            <p className={styles.note}>
              General wellbeing ideas, not medical advice. Talk to a doctor about anything that
              worries you.
            </p>
          </>
        )}
      </div>
    </>
  );
}
