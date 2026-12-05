import { useState } from 'react';
import { motion } from 'motion/react';
import { z } from 'zod';
import { commonErrorMessage, type PartnerInvitation, type PartnerPermission } from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { PlusSheet } from '@/components/logging/PlusSheet';
import { TextField } from '@/components/TextField';
import { useMeContext } from '@/lib/queries';
import { useHasFeature } from '@/lib/tracking';
import {
  DEFAULT_PERMISSIONS,
  inviteErrorMessage,
  isPaymentRequired,
  PARTNER_FALLBACK,
  permissionTitles,
  shortDate,
} from './copy';
import { PartnerHome } from './PartnerHome';
import { PermissionList } from './PermissionList';
import { SupportView } from './SupportView';
import { useActiveLink, useInvitations, usePartnerActions } from './usePartner';
import styles from './partner.module.css';

/**
 * Partner tab. Following someone's cycle is free; owning a link or inviting needs Enlune Plus,
 * so the Plus check only applies to the owner side.
 */
export function PartnerPage() {
  const me = useMeContext();
  const link = useActiveLink();
  const received = useInvitations('received', link.data === null);
  const myId = me.data?.account.id;

  if (link.isError || received.isError) {
    return (
      <div className={styles.page}>
        <FormAlert message="Couldn't load your partner." />
        <Button
          variant="outline"
          onClick={() => void Promise.all([link.refetch(), received.refetch()])}
        >
          Try again
        </Button>
      </div>
    );
  }
  if (link.data === undefined || !myId || (link.data === null && !received.data)) {
    return <p className={styles.empty}>Loading…</p>;
  }

  const active = link.data;
  if (active?.perspective === 'partner') {
    return (
      <SupportView
        link={active}
        myAccountId={myId}
        name={active.userDisplayName || PARTNER_FALLBACK}
      />
    );
  }
  const invitation = received.data?.[0];
  if (!active && invitation) return <ReceivedInvitation invitation={invitation} />;
  return (
    <PlusOnly>
      {active ? (
        <PartnerHome
          link={active}
          myAccountId={myId}
          name={active.partnerDisplayName || PARTNER_FALLBACK}
        />
      ) : (
        <OwnerInvite />
      )}
    </PlusOnly>
  );
}

const PLUS_TEXT =
  'Inviting a partner and exchanging feelings come with Enlune Plus. Start it in the Enlune app and it works here too, on the same account.';

function PlusOnly({ children }: { children: React.ReactNode }) {
  const { has, loading } = useHasFeature('partner');
  const reveal = useReveal();
  const [open, setOpen] = useState(false);
  if (has) return <>{children}</>;
  if (loading) return <p className={styles.empty}>Loading…</p>;
  return (
    <div className={styles.page}>
      <motion.header className={styles.hero} {...reveal(0)}>
        <Blobs />
        <h1 className={styles.title}>Partner</h1>
        <p className={styles.lead}>
          Invite your partner, choose what they see and exchange feelings.
        </p>
      </motion.header>
      <motion.section
        className={styles.plusCard}
        aria-label="Partner is part of Enlune Plus"
        {...reveal(1)}
      >
        <h2 className={styles.plusTitle}>Part of Enlune Plus</h2>
        <ul className={styles.perks}>
          <li>Partner sharing and feelings</li>
          <li>Your full cycle history with averages</li>
          <li>Every symptom, pain, energy and notes</li>
          <li>Discount on doctor visits</li>
        </ul>
      </motion.section>
      <motion.div {...reveal(2)}>
        <Button onClick={() => setOpen(true)}>Get Enlune Plus</Button>
      </motion.div>
      <p className={styles.note}>
        Were you invited? Your invite shows here once your partner sends it to this account&apos;s
        email.
      </p>
      <PlusSheet open={open} onClose={() => setOpen(false)} text={PLUS_TEXT} />
    </div>
  );
}

function Blobs() {
  return (
    <span className={styles.blobs} aria-hidden="true">
      <span className={`${styles.blob} ${styles.blobRose}`} />
      <span className={`${styles.blob} ${styles.blobMint}`} />
    </span>
  );
}

function OwnerInvite() {
  const sent = useInvitations('sent');
  const pending = sent.data?.[0];
  if (sent.isError) {
    return (
      <div className={styles.page}>
        <FormAlert message="Couldn't load your invites." />
        <Button variant="outline" onClick={() => void sent.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (!sent.data) return <p className={styles.empty}>Loading…</p>;
  return pending ? <SentInvitation invitation={pending} /> : <InviteForm />;
}

const email = z.string().trim().email();

/** Owner side with no partner yet: email plus what they will see. */
function InviteForm() {
  const { invite } = usePartnerActions();
  const reveal = useReveal();
  const [target, setTarget] = useState('');
  const [permissions, setPermissions] = useState<PartnerPermission[]>(DEFAULT_PERMISSIONS);
  const [fieldError, setFieldError] = useState<string | undefined>();

  const submit = () => {
    const parsed = email.safeParse(target);
    if (!parsed.success) return setFieldError('Enter your partner’s email.');
    setFieldError(undefined);
    invite.mutate({ targetIdentity: parsed.data.toLowerCase(), permissions });
  };

  return (
    <div className={styles.page}>
      <motion.header className={styles.hero} {...reveal(0)}>
        <Blobs />
        <h1 className={styles.title}>Invite your partner</h1>
        <p className={styles.lead}>
          Let someone you trust follow along and send you a little care. You choose what they see.
        </p>
      </motion.header>
      <motion.form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        {...reveal(1)}
      >
        {invite.isError ? <FormAlert message={inviteErrorMessage(invite.error)} /> : null}
        <TextField
          label="Partner's email"
          type="email"
          placeholder="partner@example.com"
          autoComplete="email"
          autoCapitalize="none"
          value={target}
          error={fieldError}
          onChange={(e) => setTarget(e.target.value)}
        />
        <div className={styles.card}>
          <PermissionList value={permissions} onChange={setPermissions} details={false} />
        </div>
        <Button type="submit" loading={invite.isPending} disabled={permissions.length === 0}>
          Send invite
        </Button>
        <p className={styles.note}>
          Your partner needs an Enlune account with this email. The invite expires in 7 days.
        </p>
      </motion.form>
    </div>
  );
}

/** Owner side while the invite waits for an answer. */
function SentInvitation({ invitation }: { invitation: PartnerInvitation }) {
  const { withdraw } = usePartnerActions();
  const reveal = useReveal();
  const who = invitation.targetDisplayName || 'your partner';
  return (
    <div className={styles.page}>
      <motion.header {...reveal(0)}>
        <h1 className={styles.titleStart}>Invite sent</h1>
        <p className={styles.leadStart}>
          Waiting for {who} to accept. It expires on {shortDate(invitation.expiresAt)}.
        </p>
      </motion.header>
      <motion.section className={styles.roseCard} aria-label="They will see" {...reveal(1)}>
        <h2 className={styles.roseCardTitle}>They will see</h2>
        <ul className={styles.bullets}>
          {permissionTitles(invitation.permissions).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </motion.section>
      <motion.div className={styles.stack} {...reveal(2)}>
        {withdraw.isError ? <FormAlert message={commonErrorMessage(withdraw.error)} /> : null}
        <Button
          variant="outline"
          loading={withdraw.isPending}
          onClick={() => withdraw.mutate(invitation.id)}
        >
          Withdraw invite
        </Button>
      </motion.div>
    </div>
  );
}

/** Someone invited this account to follow their cycle. Free for the invited person. */
function ReceivedInvitation({ invitation }: { invitation: PartnerInvitation }) {
  const { accept, decline } = usePartnerActions();
  const reveal = useReveal();
  const name = invitation.senderDisplayName || 'Someone';
  const busy = accept.isPending || decline.isPending;
  const error = accept.error ?? decline.error;
  return (
    <div className={styles.page}>
      <motion.header className={styles.hero} {...reveal(0)}>
        <Avatar name={name} size={84} />
        <h1 className={styles.title}>{name} invited you</h1>
        <p className={styles.lead}>Be there in every phase. Here’s what they chose to share:</p>
      </motion.header>
      <motion.div {...reveal(1)}>
        <ul className={styles.shared} aria-label="Shared with you">
          {[...permissionTitles(invitation.permissions), 'Share your feelings'].map((t) => (
            <li key={t}>
              <span className={styles.dot} aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
        <p className={`${styles.note} ${styles.center}`}>
          Their notes, doctor chats and full history stay private.
        </p>
      </motion.div>
      <motion.div className={styles.stack} {...reveal(2)}>
        {error ? (
          <FormAlert
            message={
              isPaymentRequired(error)
                ? `${name}'s Enlune Plus has ended, so this invite can't be accepted right now.`
                : commonErrorMessage(error)
            }
          />
        ) : null}
        <Button
          disabled={busy}
          loading={accept.isPending}
          onClick={() => accept.mutate(invitation.id)}
        >
          Accept invitation
        </Button>
        <button
          type="button"
          className={styles.textButton}
          disabled={busy}
          onClick={() => decline.mutate(invitation.id)}
        >
          {decline.isPending ? 'Declining…' : 'Decline'}
        </button>
      </motion.div>
    </div>
  );
}
