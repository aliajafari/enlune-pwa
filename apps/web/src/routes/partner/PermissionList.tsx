import type { PartnerPermission } from '@enlune/core';
import { Checkbox } from '@/components/Checkbox';
import { PERMISSIONS } from './copy';
import styles from './partner.module.css';

/** The three things a partner can see, as checkboxes (invite form and sharing sheet). */
export function PermissionList({
  value,
  onChange,
  details = true,
}: {
  value: PartnerPermission[];
  onChange: (value: PartnerPermission[]) => void;
  details?: boolean;
}) {
  return (
    <div className={styles.permissions} role="group" aria-label="What they can see">
      {PERMISSIONS.map((p) => (
        <div key={p.key} className={styles.permission}>
          <Checkbox
            label={p.title}
            checked={value.includes(p.key)}
            onChange={(on) => onChange(on ? [...value, p.key] : value.filter((k) => k !== p.key))}
          >
            <span className={styles.permissionTitle}>{p.title}</span>
            {details ? <span className={styles.permissionDetail}>{p.detail}</span> : null}
          </Checkbox>
        </div>
      ))}
    </div>
  );
}
