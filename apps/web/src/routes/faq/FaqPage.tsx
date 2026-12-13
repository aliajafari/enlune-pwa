import { useState } from 'react';
import { motion } from 'motion/react';
import { useQuery } from '@tanstack/react-query';
import { useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { PlusGate } from '@/components/plus/PlusGate';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { useSession } from '@/lib/session';
import styles from './faq.module.css';

const DESCRIPTION =
  'Ask about your cycle, symptoms and when to see a doctor and get a clear answer.';

/** Search the curated Q&A. Part of Enlune Plus. */
export function FaqPage() {
  return (
    <PlusGate feature="faq_bot" title="FAQ bot" description={DESCRIPTION}>
      <FaqSearch />
    </PlusGate>
  );
}

function FaqSearch() {
  const { api } = useSession();
  const reveal = useReveal();
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const faq = useQuery({
    queryKey: ['faq', query],
    queryFn: () => api.faq.search(query),
    select: (data) => data.items,
  });

  return (
    <>
      <ScreenHeader title="FAQ bot" />
      <div className={styles.body}>
        <form
          className={styles.form}
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(draft.trim());
          }}
        >
          <TextField
            label="Ask a question"
            type="search"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Why is my period late?"
          />
          <Button type="submit">Search</Button>
        </form>
        {faq.isError ? (
          <p role="alert" className={styles.note}>
            Could not load answers. Try again.
          </p>
        ) : faq.isPending ? (
          <p className={styles.note}>Loading…</p>
        ) : faq.data.length === 0 ? (
          <p className={styles.note}>No answer found. Try other words, or ask a doctor.</p>
        ) : (
          <ul className={styles.list}>
            {faq.data.map((item, index) => (
              <motion.li key={item.id} className={styles.card} {...reveal(Math.min(index, 6))}>
                <span className={styles.category}>{item.category}</span>
                <h2 className={styles.question}>{item.question}</h2>
                <p className={styles.answer}>{item.answer}</p>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
