import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import type { DoctorSummary } from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { TextField } from '@/components/TextField';
import {
  isOpen,
  useConsultationActions,
  useDoctors,
  useMyConsultations,
} from '@/lib/consultations';
import { requestErrorMessage } from './format';
import { ConsultationRow, DoctorRow } from './Rows';
import styles from './doctor.module.css';

/** Doctor tab: the patient's consultations, then the directory with search. */
export function DoctorsPage() {
  const navigate = useNavigate();
  const reveal = useReveal();
  const doctors = useDoctors();
  const consultations = useMyConsultations();
  const { request } = useConsultationActions();
  const [query, setQuery] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [requesting, setRequesting] = useState<string | null>(null);

  const openByDoctor = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of consultations.data ?? []) if (isOpen(c)) map.set(c.doctor.id, c.id);
    return map;
  }, [consultations.data]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = doctors.data ?? [];
    if (!q) return all;
    return all.filter(
      (d) => d.displayName.toLowerCase().includes(q) || d.specialty?.toLowerCase().includes(q),
    );
  }, [doctors.data, query]);

  const ask = async (doctor: DoctorSummary) => {
    setProblem(null);
    setRequesting(doctor.id);
    try {
      const created = await request.mutateAsync(doctor.id);
      void navigate(`/consultation/${created.id}`);
    } catch (error) {
      setProblem(requestErrorMessage(error));
    } finally {
      setRequesting(null);
    }
  };

  const mine = consultations.data ?? [];

  return (
    <div className={styles.page}>
      <motion.header {...reveal(0)}>
        <h1 className={styles.title}>Doctors</h1>
        <p className={styles.lead}>
          Chat privately with a verified doctor. Consultations are free.
        </p>
      </motion.header>

      {mine.length > 0 ? (
        <motion.section className={styles.section} {...reveal(1)}>
          <h2 className={styles.heading}>Your consultations</h2>
          <div className={styles.stack}>
            {mine.map((c) => (
              <ConsultationRow
                key={c.id}
                consultation={c}
                onClick={() => void navigate(`/consultation/${c.id}`)}
              />
            ))}
          </div>
        </motion.section>
      ) : null}

      <motion.section className={styles.section} {...reveal(2)}>
        <h2 className={styles.heading}>Find a doctor</h2>
        <TextField
          label="Search"
          type="search"
          placeholder="Name or specialty"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {problem ? <FormAlert message={problem} /> : null}
        {doctors.isError ? (
          <div className={styles.stack}>
            <FormAlert message="Couldn't load the doctors." />
            <Button variant="outline" onClick={() => void doctors.refetch()}>
              Try again
            </Button>
          </div>
        ) : doctors.isLoading ? (
          <p className={styles.note}>Loading doctors…</p>
        ) : shown.length === 0 ? (
          <p className={styles.note}>
            {query.trim()
              ? 'No doctor matches that search.'
              : 'No doctors are available right now. Check back soon.'}
          </p>
        ) : (
          <ul className={styles.directory} aria-label="Doctors">
            {shown.map((doctor) => {
              const openId = openByDoctor.get(doctor.id);
              return (
                <DoctorRow
                  key={doctor.id}
                  doctor={doctor}
                  busy={requesting === doctor.id}
                  disabled={requesting !== null}
                  actionLabel={openId ? 'Open' : 'Request'}
                  onAction={() =>
                    openId ? void navigate(`/consultation/${openId}`) : void ask(doctor)
                  }
                  onOpen={() => void navigate(`/doctors/${doctor.id}`)}
                />
              );
            })}
          </ul>
        )}
      </motion.section>

      <p className={styles.privacy}>
        A doctor only sees your chat with them, never your calendar or notes.
      </p>
    </div>
  );
}
