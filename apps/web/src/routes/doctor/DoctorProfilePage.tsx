import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion } from 'motion/react';
import { useReveal } from '@/components/AuthScreen';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  isOpen,
  useConsultationActions,
  useDoctors,
  useMyConsultations,
} from '@/lib/consultations';
import { initialOf, requestErrorMessage, toneFor } from './format';
import { DoctorReviews } from './Reviews';
import styles from './doctor.module.css';

/** A doctor's public profile: specialty, bio, request or open the chat, anonymous reviews. */
export function DoctorProfilePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const reveal = useReveal();
  const doctors = useDoctors();
  const consultations = useMyConsultations();
  const { request } = useConsultationActions();
  const [problem, setProblem] = useState<string | null>(null);
  const doctor = doctors.data?.find((d) => d.id === id);
  const open = consultations.data?.find((c) => c.doctor.id === id && isOpen(c));

  const ask = async () => {
    if (!doctor) return;
    setProblem(null);
    try {
      const created = await request.mutateAsync(doctor.id);
      void navigate(`/consultation/${created.id}`, { replace: true });
    } catch (error) {
      setProblem(requestErrorMessage(error));
    }
  };

  return (
    <>
      <ScreenHeader title="Doctor" back="/doctor" />
      <div className={styles.screenBody}>
        {!doctor ? (
          doctors.isLoading ? (
            <p className={styles.note}>Loading…</p>
          ) : (
            <FormAlert message="This doctor is not available." />
          )
        ) : (
          <>
            <motion.div className={styles.profileHero} {...reveal(0)}>
              <Avatar name={initialOf(doctor.displayName)} size={88} tone={toneFor(doctor.id)} />
              <h2 className={styles.profileName}>{doctor.displayName}</h2>
              <p className={styles.verified}>{doctor.specialty || 'Verified doctor'}</p>
            </motion.div>
            {doctor.bio ? (
              <motion.section className={styles.card} {...reveal(1)}>
                <p className={styles.bio}>{doctor.bio}</p>
              </motion.section>
            ) : null}
            <motion.div className={styles.stack} {...reveal(2)}>
              {problem ? <FormAlert message={problem} /> : null}
              {open ? (
                <Button onClick={() => void navigate(`/consultation/${open.id}`)}>Open chat</Button>
              ) : (
                <Button loading={request.isPending} onClick={() => void ask()}>
                  Request a consultation
                </Button>
              )}
              <p className={styles.noteCenter}>
                Consultations are free. The doctor sees only your chat with them.
              </p>
            </motion.div>
            <motion.section className={styles.section} {...reveal(3)}>
              <h2 className={styles.heading}>Reviews</h2>
              <DoctorReviews doctorId={doctor.id} />
            </motion.section>
          </>
        )}
      </div>
    </>
  );
}
