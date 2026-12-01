'use client';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Drawer } from '@/components/Drawer';
import { Field } from '@/components/ui';
import { adminAddSport, adminEditSport, adminMergeSport, type AdminSport, type Result } from '@/lib/client/coach-api';
import { cleanSportName, isValidSportName, SPORT_NAME_MAX, SPORT_NAME_MIN, sportName } from '@/lib/shared/coach-rules';
import { SportImageField, type ImageChoice } from './SportImageField';
import { useSportError } from './useAdminSports';
import styles from './page.module.css';

type Props = { sport?: AdminSport; others: AdminSport[]; onClose: () => void; onDone(): Promise<void> };

/**
 * Add a sport, or edit one: its card image, both names, approval for a pending one, and merging a duplicate
 * into another sport. Calls `onDone` after any change is saved, so the page can reload and close it.
 */
export function SportDrawer({ sport, others, onClose, onDone }: Readonly<Props>) {
  const t = useTranslations('adminSports');
  const tr = useTranslations('adminReview');
  const tc = useTranslations('common');
  const errorText = useSportError();
  const locale = useLocale();
  const [nameEn, setNameEn] = useState(sport?.nameEn ?? '');
  const [nameAr, setNameAr] = useState(sport?.nameAr ?? '');
  const [image, setImage] = useState<ImageChoice>({ url: sport?.imageUrl ?? null });
  const [mergeInto, setMergeInto] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pending = sport?.status === 'PENDING';
  const valid = isValidSportName(cleanSportName(nameEn));
  const nameBad = nameEn !== '' && !valid;
  const shownName = cleanSportName(locale.startsWith('ar') && nameAr ? nameAr : nameEn) || t('addTitle');

  async function send(p: Promise<Result<unknown>>) {
    setBusy(true);
    const r = await p;
    if (!r.ok) {
      setBusy(false);
      return setError(errorText(r.code));
    }
    await onDone();
  }

  function save(approve = false) {
    if (!valid) return setError(t('nameRule', { min: SPORT_NAME_MIN, max: SPORT_NAME_MAX }));
    const imagePath = image.path === undefined ? {} : { imagePath: image.path };
    void send(
      sport
        ? adminEditSport(sport.id, { nameEn, nameAr, ...imagePath, ...(approve && { approve: true }) })
        : adminAddSport({ nameEn, nameAr, ...imagePath }),
    );
  }

  const footer = (
    <div className={styles.drawerActions}>
      {pending ? (
        <>
          <button type='button' className={`btn ${styles.grow}`} disabled={busy} onClick={() => save(true)}>
            {t('saveApprove')}
          </button>
          <button type='button' className='btn-ghost' disabled={busy} onClick={() => save()}>
            {t('save')}
          </button>
        </>
      ) : (
        <button type='button' className={`btn ${styles.grow}`} disabled={busy} onClick={() => save()}>
          {sport ? t('save') : t('add')}
        </button>
      )}
      <button type='button' className='btn-ghost' onClick={onClose}>
        {tc('cancel')}
      </button>
    </div>
  );

  return (
    <Drawer title={sport ? t('editTitle') : t('addTitle')} onClose={onClose} footer={footer}>
      <SportImageField name={shownName} value={image} onChange={setImage} onError={(code) => setError(errorText(code))} />
      <Field label={tr('nameEn')}>
        <input
          className={nameBad ? 'input invalid' : 'input'}
          dir='ltr'
          aria-invalid={nameBad}
          value={nameEn}
          maxLength={SPORT_NAME_MAX}
          onChange={(e) => setNameEn(e.target.value)}
        />
      </Field>
      <Field label={tr('nameAr')}>
        <input className='input' dir='rtl' value={nameAr} maxLength={SPORT_NAME_MAX} onChange={(e) => setNameAr(e.target.value)} />
      </Field>
      <div className={nameBad ? styles.ruleBad : styles.hint}>{t('nameRule', { min: SPORT_NAME_MIN, max: SPORT_NAME_MAX })}</div>
      {error && (
        <div className={styles.error} role='alert'>
          {error}
        </div>
      )}

      {sport && others.length > 0 && (
        <section className={styles.merge}>
          <div className={styles.mergeTitle}>{t('mergeTitle')}</div>
          <div className={styles.hint}>{t('mergeHint', { name: sportName(sport, locale) })}</div>
          <div className={styles.mergeRow}>
            <select className='input' aria-label={t('mergeTitle')} value={mergeInto} onChange={(e) => setMergeInto(e.target.value)}>
              <option value='' disabled>
                {t('mergePick')}
              </option>
              {others.map((x) => (
                <option key={x.id} value={x.id}>
                  {sportName(x, locale)}
                </option>
              ))}
            </select>
            <button
              type='button'
              className='btn-ghost danger'
              disabled={busy || !mergeInto}
              onClick={() => send(adminMergeSport(sport.id, mergeInto))}
            >
              {t('merge')}
            </button>
          </div>
        </section>
      )}
    </Drawer>
  );
}
