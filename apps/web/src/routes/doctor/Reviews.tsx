import { useState } from 'react';
import { commonErrorMessage, isApiError } from '@enlune/core';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { Sheet } from '@/components/Sheet';
import { useDoctorReviews, useSubmitReview } from '@/lib/consultations';
import { formatAverage, stars } from './format';
import styles from './doctor.module.css';

const MAX_COMMENT = 500;
const STARS = [1, 2, 3, 4, 5];

/** Rating summary and the published, anonymous reviews of one doctor. */
export function DoctorReviews({
  doctorId,
  showSummary = true,
}: {
  doctorId: string;
  /** Off where the page already shows the rating (the doctor's own profile). */
  showSummary?: boolean;
}) {
  const reviews = useDoctorReviews(doctorId);
  const first = reviews.data?.pages[0];
  const items = reviews.data?.pages.flatMap((page) => page.items) ?? [];

  if (reviews.isError) return <FormAlert message={commonErrorMessage(reviews.error)} />;
  if (!first) return <p className={styles.note}>Loading reviews…</p>;

  return (
    <div className={styles.reviews} data-testid="doctor-reviews">
      {showSummary && first.summary.count > 0 ? (
        <p className={styles.summary}>
          <span className={styles.average}>{formatAverage(first.summary.average)}</span>
          <span className={styles.note}>
            {first.summary.count === 1 ? '1 review' : `${first.summary.count} reviews`}
          </span>
        </p>
      ) : null}
      {items.length === 0 ? <p className={styles.note}>No reviews yet.</p> : null}
      {items.map((item) => (
        <div key={item.id} className={styles.review}>
          <span role="img" aria-label={`${item.rating} out of 5 stars`} className={styles.stars}>
            {stars(item.rating)}
          </span>
          {item.comment ? <p className={styles.comment}>{item.comment}</p> : null}
        </div>
      ))}
      {reviews.hasNextPage ? (
        <Button
          variant="outline"
          loading={reviews.isFetchingNextPage}
          onClick={() => void reviews.fetchNextPage()}
        >
          Show more
        </Button>
      ) : null}
    </div>
  );
}

/** Rate a finished consultation: 1 to 5 stars and an optional public comment (anonymous). */
export function RateDoctorSheet({
  open,
  onClose,
  consultationId,
  doctorId,
  doctorName,
}: {
  open: boolean;
  onClose: () => void;
  consultationId: string;
  doctorId: string;
  doctorName: string;
}) {
  const submit = useSubmitReview(consultationId, doctorId);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  const send = async () => {
    setProblem(null);
    try {
      await submit.mutateAsync({
        rating,
        ...(comment.trim() ? { comment: comment.trim() } : {}),
      });
      onClose();
    } catch (error) {
      setProblem(
        isApiError(error) && error.code === 'conflict'
          ? 'This visit cannot be reviewed again, or is not finished yet.'
          : commonErrorMessage(error),
      );
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Rate your visit">
      <div className={styles.sheetBody}>
        {problem ? <FormAlert message={problem} /> : null}
        <p className={styles.sheetLead}>How was your consultation with {doctorName}?</p>
        <div role="radiogroup" aria-label="Rating" className={styles.starRow}>
          {STARS.map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
              className={`${styles.star} ${value <= rating ? styles.starOn : ''}`}
              onClick={() => setRating(value)}
            >
              ★
            </button>
          ))}
        </div>
        <label className={styles.fieldLabel} htmlFor="review-comment">
          Comment (optional)
        </label>
        <textarea
          id="review-comment"
          className={styles.textarea}
          placeholder="What helped, what could be better"
          maxLength={MAX_COMMENT}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        <p className={styles.note}>Shown on the doctor&apos;s page without your name.</p>
        <Button loading={submit.isPending} disabled={rating === 0} onClick={() => void send()}>
          Send review
        </Button>
      </div>
    </Sheet>
  );
}
