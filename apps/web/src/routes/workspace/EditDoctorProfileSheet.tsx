import { useState } from 'react';
import { commonErrorMessage, type OwnDoctorProfile } from '@enlune/core';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { Sheet } from '@/components/Sheet';
import { TextField } from '@/components/TextField';
import { useUpdateOwnDoctorProfile } from '@/lib/consultations';
import styles from './workspace.module.css';

const SPECIALTY_MAX = 80;
const BIO_MAX = 1000;

/** Edit specialty and bio; the name and verification are managed by the Enlune team. */
export function EditDoctorProfileSheet({
  profile,
  open,
  onClose,
}: {
  profile: OwnDoctorProfile;
  open: boolean;
  onClose: () => void;
}) {
  const update = useUpdateOwnDoctorProfile();
  const [specialty, setSpecialty] = useState(profile.specialty ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [problem, setProblem] = useState<string | null>(null);

  // Each opening starts from what is saved now.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setSpecialty(profile.specialty ?? '');
      setBio(profile.bio ?? '');
      setProblem(null);
    }
  }

  const save = async () => {
    setProblem(null);
    try {
      await update.mutateAsync({ specialty: specialty.trim() || null, bio: bio.trim() || null });
      onClose();
    } catch (error) {
      setProblem(commonErrorMessage(error));
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Your public profile">
      <form
        className={styles.sheetBody}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <p className={styles.sheetLead}>
          Patients see this before they request a chat. Your name and verification are managed by
          the Enlune team.
        </p>
        {problem ? <FormAlert message={problem} /> : null}
        <TextField
          label="Specialty"
          placeholder="e.g. Gynecologist"
          maxLength={SPECIALTY_MAX}
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
        />
        <label className={styles.fieldLabel} htmlFor="doctor-bio">
          About you
        </label>
        <textarea
          id="doctor-bio"
          className={styles.textarea}
          placeholder="Your experience and how you can help"
          maxLength={BIO_MAX}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
        />
        <p className={styles.count}>{`${bio.length} / ${BIO_MAX}`}</p>
        <Button type="submit" loading={update.isPending}>
          Save
        </Button>
      </form>
    </Sheet>
  );
}
