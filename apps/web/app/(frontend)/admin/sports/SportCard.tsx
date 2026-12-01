'use client';
import { useLocale, useTranslations } from 'next-intl';
import { Tag } from '@/components/ui';
import type { AdminSport } from '@/lib/client/coach-api';
import { sportName } from '@/lib/shared/coach-rules';
import styles from './page.module.css';

/**
 * A sport as members meet it: the session-card banner (its image, or the plain navy) with its name,
 * then its name in the other language and its coach count. The whole card opens the edit drawer; pending ones also get Approve.
 */
export function SportCard({ sport, onOpen, onApprove }: Readonly<{ sport: AdminSport; onOpen: () => void; onApprove?: () => void }>) {
  const t = useTranslations('adminSports');
  const tr = useTranslations('adminReview');
  const locale = useLocale();
  const pending = sport.status === 'PENDING';
  const arabic = locale.startsWith('ar') && !!sport.nameAr;
  const other = arabic ? sport.nameEn : sport.nameAr;

  return (
    <article className={`scard ${styles.card}`}>
      <button type='button' className={styles.open} onClick={onOpen} aria-label={`${t('edit')}: ${sportName(sport, locale)}`}>
        <div className={sport.imageUrl ? 'scard-head has-cover' : 'scard-head'}>
          {sport.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- a Blob image
            <img src={sport.imageUrl} alt='' loading='lazy' className='scard-cover' />
          )}
          <span className='scard-tag'>{pending ? <Tag kind='pending'>{t('pending')}</Tag> : <span />}</span>
          <span className='scard-cat'>{sportName(sport, locale)}</span>
        </div>
        <div className={`scard-body ${styles.cardBody}`}>
          {/* The banner shows the name in the reader's language, so the body shows the other one. */}
          {other ? (
            <bdi dir={arabic ? 'ltr' : 'rtl'} className={styles.cardOther}>
              {other}
            </bdi>
          ) : (
            <span className={styles.missing}>{t('noArabic')}</span>
          )}
          <div className={styles.cardFoot}>
            <span>{t('coaches', { count: sport.coachCount })}</span>
            <span className={styles.editHint} aria-hidden>
              {t('edit')}
            </span>
          </div>
        </div>
      </button>
      {onApprove && (
        <div className={styles.cardActions}>
          <button type='button' className='btn sm' onClick={onApprove}>
            {tr('approveSport')}
          </button>
        </div>
      )}
    </article>
  );
}
