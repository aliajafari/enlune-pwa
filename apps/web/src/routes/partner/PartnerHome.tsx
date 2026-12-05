import { useState } from 'react';
import { motion } from 'motion/react';
import { commonErrorMessage, type PartnerLink, type PartnerPermission } from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { Sheet } from '@/components/Sheet';
import { PERMISSIONS } from './copy';
import { FeelingPicker, FeelingsList } from './Feelings';
import { PermissionList } from './PermissionList';
import { usePartnerActions } from './usePartner';
import styles from './partner.module.css';

/** Owner side of a link: the feelings conversation and the sharing settings. */
export function PartnerHome({
  link,
  myAccountId,
  name,
}: {
  link: PartnerLink;
  myAccountId: string;
  name: string;
}) {
  const reveal = useReveal();
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.page}>
      <motion.header className={styles.linkHead} {...reveal(0)}>
        <Avatar name={name} size={52} />
        <div className={styles.linkHeadText}>
          <h1 className={styles.name}>{name}</h1>
          <p className={styles.sub}>
            Sees {link.permissions.length} of {PERMISSIONS.length} things you share
          </p>
        </div>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Sharing settings"
          onClick={() => setOpen(true)}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
            <circle cx="16" cy="7" r="2" />
            <circle cx="10" cy="17" r="2" />
          </svg>
        </button>
      </motion.header>
      <motion.div {...reveal(1)}>
        <FeelingPicker linkId={link.id} />
      </motion.div>
      <motion.section className={styles.section} {...reveal(2)}>
        <h2 className={styles.heading}>Feelings</h2>
        <FeelingsList linkId={link.id} myAccountId={myAccountId} partnerName={name} />
      </motion.section>
      <SharingSheet link={link} partnerName={name} open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

/** What the partner can see (owner only). Saves on Done; Unlink asks once more. */
function SharingSheet({
  link,
  partnerName,
  open,
  onClose,
}: {
  link: PartnerLink;
  partnerName: string;
  open: boolean;
  onClose: () => void;
}) {
  const { updatePermissions, unlink } = usePartnerActions();
  const [value, setValue] = useState<PartnerPermission[]>(link.permissions);
  const [confirmUnlink, setConfirmUnlink] = useState(false);

  // Each opening starts from what is saved now.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setValue(link.permissions);
      setConfirmUnlink(false);
      updatePermissions.reset();
      unlink.reset();
    }
  }

  const done = () => {
    const same =
      value.length === link.permissions.length && value.every((p) => link.permissions.includes(p));
    if (same) return onClose();
    updatePermissions.mutate({ linkId: link.id, permissions: value }, { onSuccess: onClose });
  };
  const error = updatePermissions.error ?? unlink.error;

  return (
    <Sheet open={open} onClose={onClose} title={`What ${partnerName} can see`}>
      <div className={styles.sheetBody}>
        <p className={styles.sheetLead}>
          Your notes, doctor chats and full history are never shared. Changes apply right away.
        </p>
        {error ? <FormAlert message={commonErrorMessage(error)} /> : null}
        <PermissionList value={value} onChange={setValue} />
        <Button loading={updatePermissions.isPending} onClick={done}>
          Done
        </Button>
        {confirmUnlink ? (
          <Button
            variant="danger"
            loading={unlink.isPending}
            onClick={() => unlink.mutate(link.id, { onSuccess: onClose })}
          >
            Yes, unlink {partnerName}
          </Button>
        ) : (
          <button
            type="button"
            className={styles.textButton}
            onClick={() => setConfirmUnlink(true)}
          >
            Unlink partner
          </button>
        )}
      </div>
    </Sheet>
  );
}
