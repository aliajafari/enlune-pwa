import type { Consultation, DoctorSummary } from '@enlune/core';
import { Avatar } from '@/components/Avatar';
import { ChevronForwardIcon } from '@/components/icons';
import { consultationSubtitle, initialOf, ratingLine, STATUS_LABEL, toneFor } from './format';
import styles from './doctor.module.css';

const PILL: Record<Consultation['status'], string> = {
  pending: 'peach',
  accepted: 'mint',
  rejected: 'muted',
  cancelled: 'muted',
  closed: 'lavender',
};

export function StatusPill({ status }: { status: Consultation['status'] }) {
  return (
    <span className={`${styles.pill} ${styles[PILL[status]] ?? ''}`}>{STATUS_LABEL[status]}</span>
  );
}

/** One consultation: who, where it stands, and a status pill. Doctors see the patient anonymously. */
export function ConsultationRow({
  consultation,
  onClick,
  title,
  viewer = 'user',
}: {
  consultation: Consultation;
  onClick: () => void;
  title?: string;
  viewer?: 'user' | 'doctor';
}) {
  const name = title ?? consultation.doctor.displayName;
  const subtitle = consultationSubtitle(consultation, viewer);
  return (
    <button
      type="button"
      className={styles.consultation}
      aria-label={`${name}, ${STATUS_LABEL[consultation.status]}. ${subtitle}`}
      onClick={onClick}
    >
      <Avatar
        name={initialOf(name)}
        size={48}
        tone={viewer === 'doctor' ? 'peach' : toneFor(consultation.doctor.id)}
      />
      <span className={styles.rowText}>
        <span className={styles.rowName}>{name}</span>
        <span className={styles.rowSub}>{subtitle}</span>
      </span>
      <StatusPill status={consultation.status} />
    </button>
  );
}

/** A verified doctor in the directory: opens the profile, with a Request (or Open) button. */
export function DoctorRow({
  doctor,
  onOpen,
  onAction,
  actionLabel,
  busy,
  disabled,
}: {
  doctor: DoctorSummary;
  onOpen: () => void;
  onAction: () => void;
  actionLabel: string;
  busy?: boolean;
  disabled?: boolean;
}) {
  const rating = ratingLine(doctor);
  return (
    <li className={styles.doctor}>
      <button
        type="button"
        className={styles.doctorMain}
        aria-label={`${doctor.displayName}, view profile`}
        onClick={onOpen}
      >
        <Avatar name={initialOf(doctor.displayName)} size={52} tone={toneFor(doctor.id)} />
        <span className={styles.rowText}>
          <span className={styles.rowName}>{doctor.displayName}</span>
          <span className={styles.rowSub}>{doctor.specialty || 'Verified doctor'}</span>
          {rating ? <span className={styles.rating}>{rating}</span> : null}
        </span>
        <span className={`${styles.chevron} flip-rtl`} aria-hidden="true">
          <ChevronForwardIcon size={16} />
        </span>
      </button>
      <button
        type="button"
        className={styles.action}
        aria-label={`${actionLabel} ${doctor.displayName}`}
        aria-busy={busy || undefined}
        disabled={disabled}
        onClick={onAction}
      >
        {busy ? <span className={styles.spinner} aria-hidden="true" /> : actionLabel}
      </button>
    </li>
  );
}
