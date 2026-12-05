import { commonErrorMessage } from '@enlune/core';
import { Button } from '@/components/Button';
import { FormAlert } from '@/components/FormAlert';
import { Sheet } from '@/components/Sheet';
import { useWithdrawConsent } from '@/lib/account';
import styles from './me.module.css';

/** Withdrawing is as easy as giving consent; the consent screen then offers to give it again. */
export function WithdrawConsentSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const withdraw = useWithdrawConsent();
  const close = () => {
    withdraw.reset();
    onClose();
  };
  return (
    <Sheet open={open} onClose={close} title="Withdraw your consent?">
      <div className={styles.sheetBody}>
        <p className={styles.lead}>
          Enlune will stop using your health data: you can&apos;t log or see your cycle, predictions
          or doctor chats, and your partner stops seeing your cycle. Your data stays in your
          account, and you can download it or delete the account at any time. Consent again whenever
          you like to pick up where you left off.
        </p>
        {withdraw.isError ? <FormAlert message={commonErrorMessage(withdraw.error)} /> : null}
        <Button variant="danger" loading={withdraw.isPending} onClick={() => withdraw.mutate()}>
          Withdraw consent
        </Button>
        <button type="button" className={styles.textButton} onClick={close}>
          Cancel
        </button>
      </div>
    </Sheet>
  );
}
