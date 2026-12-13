import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { fromLocalDate } from '@enlune/core';
import { useReveal } from '@/components/AuthScreen';
import { Avatar } from '@/components/Avatar';
import { FormAlert } from '@/components/FormAlert';
import { LEGAL_TITLES, legalUrl, type LegalPage } from '@/components/LegalLinks';
import { ListGroup, ListRow } from '@/components/List';
import { RollingNumber } from '@/components/pickers/RollingNumber';
import { ThemeSwitch } from '@/components/ThemeSwitch';
import {
  useAvatarUrl,
  useProfile,
  useExportData,
  useNotificationPreferences,
  useSessions,
} from '@/lib/account';
import { useMeContext } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { usePeriods } from '@/lib/tracking';
import { DeleteAccountSheet } from './DeleteAccountSheet';
import { SubscriptionCard } from './SubscriptionCard';
import { WithdrawConsentSheet } from './WithdrawConsentSheet';
import { InstallCard } from './InstallCard';
import { ModeSwitchCard } from '@/routes/workspace/ModeSwitchCard';
import styles from './me.module.css';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PARTNER_PERMISSIONS = 3;
const LEGAL_ROWS: LegalPage[] = ['privacy', 'terms', 'consumer-health-data', 'delete-account'];

/** Me tab: who you are, your cycle basics, plan, appearance, and account and privacy settings. */
export function MePage() {
  const navigate = useNavigate();
  const { signOut } = useSession();
  const me = useMeContext();
  const periods = usePeriods();
  const sessions = useSessions();
  const prefs = useNotificationPreferences();
  const exporter = useExportData();
  const avatar = useAvatarUrl();
  const reveal = useReveal();
  const [signingOut, setSigningOut] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  // The full profile has the age and cycle basics; the context only has the name until it loads.
  const profile = useProfile().data ?? me.data?.profile;
  const partner = me.data?.partner;
  const name = profile?.displayName || 'You';
  const last = periods.data?.at(-1)?.startDate ?? null;
  const lastDate = last ? fromLocalDate(last) : null;
  const go = (to: string) => () => void navigate(to);

  return (
    <div className={styles.page}>
      <motion.header className={styles.hero} {...reveal(0)}>
        <Avatar name={name} src={avatar} size={76} />
        <div className={styles.heroText}>
          <h1 className={styles.name}>{name}</h1>
          {me.data?.account.email ? <p className={styles.sub}>{me.data.account.email}</p> : null}
        </div>
        <button
          type="button"
          className={styles.edit}
          aria-label="Edit profile"
          onClick={go('/me/edit')}
        >
          Edit
        </button>
      </motion.header>

      <motion.section className={styles.card} aria-label="About me and my cycle" {...reveal(1)}>
        <div className={styles.cardHead}>
          <h2 className={styles.cardTitle}>About me and my cycle</h2>
          <button
            type="button"
            className={styles.link}
            aria-label="Edit cycle details"
            onClick={go('/me/edit')}
          >
            Edit
          </button>
        </div>
        <div className={styles.tiles}>
          <Tile tone="rose" label="Age" value={profile?.age ?? null} unit="years" />
          <div className={`${styles.tile} ${styles.tileLast}`}>
            <span className={styles.tileLabel}>Last period</span>
            <span className={styles.tileDate}>
              {lastDate ? `${MONTHS[lastDate.getMonth()]} ${lastDate.getDate()}` : '–'}
            </span>
            <span className={styles.tileUnit}>{lastDate ? 'started' : 'not logged'}</span>
          </div>
          <Tile
            tone="lavender"
            label="Cycle"
            value={profile?.usualCycleLengthDays ?? null}
            unit="days"
          />
          <Tile
            tone="mint"
            label="Period"
            value={profile?.usualPeriodLengthDays ?? null}
            unit="days"
          />
        </div>
      </motion.section>

      <motion.div {...reveal(2)}>
        <SubscriptionCard />
      </motion.div>

      <ModeSwitchCard />

      <InstallCard />

      <motion.section className={styles.section} {...reveal(3)}>
        <h2 className={styles.heading}>Appearance</h2>
        <ThemeSwitch />
      </motion.section>

      <motion.section className={styles.section} {...reveal(3)}>
        <h2 className={styles.heading}>Your cycle</h2>
        <ListGroup>
          <ListRow label="Cycle history" onClick={go('/history')} />
          <ListRow label="Suggestions for today" onClick={go('/recommendations')} />
          <ListRow
            label="Time zone"
            value={profile?.timezone ?? undefined}
            onClick={go('/me/edit')}
          />
        </ListGroup>
      </motion.section>

      <motion.section className={styles.section} {...reveal(4)}>
        <h2 className={styles.heading}>Notifications</h2>
        <ListGroup>
          <ListRow
            label="Reminders and quiet hours"
            value={prefs.data ? (prefs.data.enabled ? 'On' : 'Off') : undefined}
            onClick={go('/me/notifications')}
          />
        </ListGroup>
      </motion.section>

      <motion.section className={styles.section} {...reveal(4)}>
        <h2 className={styles.heading}>Privacy and security</h2>
        <ListGroup>
          <ListRow
            label="Partner sharing"
            value={
              partner?.hasActiveLink
                ? `${partner.permissions.length} of ${PARTNER_PERMISSIONS}`
                : 'Off'
            }
            onClick={go('/partner')}
          />
          <ListRow
            label="Signed-in devices"
            value={sessions.data ? String(sessions.data.length) : undefined}
            onClick={go('/me/devices')}
          />
          <ListRow
            label={exporter.isPending ? 'Preparing your data…' : 'Download my data'}
            disabled={exporter.isPending}
            onClick={() => exporter.mutate()}
          />
          <ListRow label="Withdraw health-data consent" onClick={() => setWithdrawOpen(true)} />
        </ListGroup>
        {exporter.isError ? <FormAlert message="Couldn't prepare your data. Try again." /> : null}
      </motion.section>

      <motion.section className={styles.section} {...reveal(5)}>
        <h2 className={styles.heading}>Help</h2>
        <ListGroup>
          <ListRow label="Ask the FAQ bot" onClick={go('/faq')} />
          <ListRow label="Notifications inbox" onClick={go('/inbox')} />
        </ListGroup>
      </motion.section>

      <motion.section className={styles.section} {...reveal(5)}>
        <h2 className={styles.heading}>Legal</h2>
        <ListGroup>
          {LEGAL_ROWS.map((page) => (
            <ListRow
              key={page}
              label={LEGAL_TITLES[page]}
              onClick={() => window.open(legalUrl(page), '_blank', 'noopener,noreferrer')}
            />
          ))}
        </ListGroup>
      </motion.section>

      <motion.section className={styles.section} {...reveal(6)}>
        <ListGroup>
          <ListRow
            label={signingOut ? 'Signing out…' : 'Sign out'}
            tone="rose"
            disabled={signingOut}
            onClick={() => {
              setSigningOut(true);
              void signOut();
            }}
          />
          <ListRow label="Delete account" tone="danger" onClick={() => setDeleteOpen(true)} />
        </ListGroup>
      </motion.section>

      <p className={styles.disclaimer}>
        Enlune&apos;s predictions are estimates. They are not medical advice or a method of
        contraception.
      </p>

      <DeleteAccountSheet
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onExport={() => exporter.mutate()}
        exporting={exporter.isPending}
      />
      <WithdrawConsentSheet open={withdrawOpen} onClose={() => setWithdrawOpen(false)} />
    </div>
  );
}

function Tile({
  tone,
  label,
  value,
  unit,
}: {
  tone: 'rose' | 'lavender' | 'mint';
  label: string;
  value: number | null;
  unit: string;
}) {
  return (
    <div
      role="img"
      aria-label={`${label}: ${value === null ? 'not set' : `${value} ${unit}`}`}
      className={`${styles.tile} ${styles[tone]}`}
    >
      <span className={styles.tileLabel}>{label}</span>
      {value === null ? (
        <span className={styles.tileValue}>–</span>
      ) : (
        <RollingNumber value={value} className={styles.tileValue} />
      )}
      <span className={styles.tileUnit}>{unit}</span>
    </div>
  );
}
