import { useState } from 'react';
import { motion } from 'motion/react';
import { useReveal } from '../AuthScreen';
import { Button } from '../Button';
import { ScreenHeader } from '../ScreenHeader';
import { useHasFeature } from '@/lib/tracking';
import { PlusSheet } from './PlusSheet';
import styles from './plus.module.css';

/**
 * A page that is part of Enlune Plus: shows `children` when the plan has `feature`, otherwise the
 * page title, what it offers and the Plus checkout (same rule as the mobile PremiumGate).
 */
export function PlusGate({
  feature,
  title,
  description,
  back,
  children,
}: {
  feature: string;
  title: string;
  description: string;
  back?: string;
  children: React.ReactNode;
}) {
  const { has, loading } = useHasFeature(feature);
  const reveal = useReveal();
  const [open, setOpen] = useState(false);
  if (has) return <>{children}</>;
  return (
    <>
      <ScreenHeader title={title} back={back} />
      <div className={styles.gate}>
        {loading ? (
          <p className={styles.gateNote}>Loading…</p>
        ) : (
          <>
            <motion.section className={styles.gateCard} {...reveal(0)}>
              <span className={styles.gateBadge}>Enlune Plus</span>
              <h2 className={styles.gateTitle}>{title}</h2>
              <p className={styles.gateBody}>{description}</p>
            </motion.section>
            <motion.div {...reveal(1)}>
              <Button onClick={() => setOpen(true)}>Get Enlune Plus</Button>
            </motion.div>
          </>
        )}
      </div>
      <PlusSheet open={open} onClose={() => setOpen(false)} text={description} />
    </>
  );
}
