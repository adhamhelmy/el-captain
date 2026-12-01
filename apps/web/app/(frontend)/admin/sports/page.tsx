'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { adminEditSport, type AdminSport } from '@/lib/client/coach-api';
import { SportCard } from './SportCard';
import { SportDrawer } from './SportDrawer';
import { useAdminSports, useSportError } from './useAdminSports';
import styles from './page.module.css';

/**
 * The sports as cards, pending ones in their own section first. A card opens the drawer to change its image and names
 * or merge it; pending cards can also be approved straight from the grid.
 */
export default function AdminSportsPage() {
  const t = useTranslations('adminSports');
  const errorText = useSportError();
  const { list, reload } = useAdminSports();
  const [open, setOpen] = useState<AdminSport | 'new' | null>(null);
  const [error, setError] = useState('');

  const pending = list?.filter((s) => s.status === 'PENDING') ?? [];
  const approved = list?.filter((s) => s.status === 'APPROVED') ?? [];

  async function approve(s: AdminSport) {
    const r = await adminEditSport(s.id, { approve: true });
    setError(r.ok ? '' : errorText(r.code));
    if (r.ok) await reload();
  }

  const grid = (sports: AdminSport[]) => (
    <div className='grid-cards'>
      {sports.map((s) => (
        <SportCard key={s.id} sport={s} onOpen={() => setOpen(s)} onApprove={s.status === 'PENDING' ? () => approve(s) : undefined} />
      ))}
    </div>
  );

  return (
    <div className={`page stack ${styles.page}`}>
      <div className='between'>
        <div>
          <div className='title'>{t('title')}</div>
          <div className={`muted ${styles.sub}`}>{t('sub')}</div>
        </div>
        <button type='button' className='btn' onClick={() => setOpen('new')}>
          {t('add')}
        </button>
      </div>

      {error && (
        <div className={styles.error} role='alert'>
          {error}
        </div>
      )}

      {list?.length === 0 && (
        <div className={styles.empty}>
          <div className={styles.emptyTitle}>{t('emptyTitle')}</div>
          <div className='muted'>{t('emptyBody')}</div>
          <button type='button' className='btn' onClick={() => setOpen('new')}>
            {t('add')}
          </button>
        </div>
      )}

      {pending.length > 0 && (
        <section className={styles.section}>
          <div>
            <div className='h2'>
              {t('pendingTitle')} <span className={styles.count}>{pending.length}</span>
            </div>
            <div className={`muted ${styles.sub}`}>{t('pendingSub')}</div>
          </div>
          {grid(pending)}
        </section>
      )}

      {approved.length > 0 && (
        <section className={styles.section}>
          {pending.length > 0 && <div className='h2'>{t('allTitle')}</div>}
          {grid(approved)}
        </section>
      )}

      {open && (
        <SportDrawer
          key={open === 'new' ? 'new' : open.id}
          sport={open === 'new' ? undefined : open}
          others={approved.filter((x) => open === 'new' || x.id !== open.id)}
          onClose={() => setOpen(null)}
          onDone={async () => {
            await reload();
            setOpen(null);
          }}
        />
      )}
    </div>
  );
}
