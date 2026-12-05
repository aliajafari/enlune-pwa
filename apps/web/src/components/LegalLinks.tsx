import { API_BASE_URL } from '@/lib/api';
import styles from './LegalLinks.module.css';

export type LegalPage = 'privacy' | 'terms' | 'consumer-health-data' | 'delete-account';

export const LEGAL_TITLES: Record<LegalPage, string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms of Use',
  'consumer-health-data': 'Consumer Health Data Policy',
  'delete-account': 'How account deletion works',
};

/** The API's public legal pages, same origin under /api. */
export function legalUrl(page: LegalPage): string {
  return `${API_BASE_URL.replace(/\/+$/, '')}/v1/legal/${page}`;
}

/** "Read the Terms of Use · Privacy Policy", each opening in a new tab. */
export function LegalLinks({
  lead,
  pages = ['terms', 'privacy'],
}: {
  lead: string;
  pages?: LegalPage[];
}) {
  return (
    <p className={styles.links}>
      {lead}{' '}
      {pages.map((page, i) => (
        <span key={page}>
          {i > 0 ? <span aria-hidden="true"> · </span> : null}
          <a href={legalUrl(page)} target="_blank" rel="noopener noreferrer">
            {LEGAL_TITLES[page]}
          </a>
        </span>
      ))}
    </p>
  );
}
