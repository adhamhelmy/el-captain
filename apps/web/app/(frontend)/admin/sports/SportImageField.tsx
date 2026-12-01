'use client';
import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { uploadFile } from '@/lib/client/upload';
import { UPLOAD_RULES } from '@/lib/shared/coach-rules';
import photo from '@/components/PhotoUpload.module.css';
import styles from './page.module.css';

/** The image as the drawer holds it: what to show, and what to send on save (a new path, null to remove, undefined to keep). */
export type ImageChoice = { url: string | null; path?: string | null };

/**
 * A full-size session-card banner showing the name as typed over the chosen image. Clicking it uploads a new one;
 * nothing is saved until the drawer is.
 */
export function SportImageField({
  name,
  value,
  onChange,
  onError,
}: Readonly<{ name: string; value: ImageChoice; onChange: (c: ImageChoice) => void; onError: (code: string) => void }>) {
  const t = useTranslations('adminSports');
  const to = useTranslations('onboarding');
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    // The sports folder is shared, so the uploader's id is not part of the path.
    const res = await uploadFile('sportImage', '', file);
    setBusy(false);
    if (!res.ok) return onError(res.code);
    onChange({ url: URL.createObjectURL(file), path: res.path });
  }

  let label = t('imageAdd');
  if (busy) label = to('uploading');
  else if (value.url) label = t('imageChange');

  return (
    <div className={styles.imageField}>
      <span className='label'>{t('image')}</span>
      <button
        type='button'
        className={[photo.target, styles.banner, 'scard-head', value.url && 'has-cover', busy && photo.busy].filter(Boolean).join(' ')}
        disabled={busy}
        aria-label={label}
        onClick={() => input.current?.click()}
      >
        {value.url && (
          // eslint-disable-next-line @next/next/no-img-element -- a local preview or a Blob image
          <img src={value.url} alt='' className='scard-cover' />
        )}
        <span className='scard-cat'>{name}</span>
        <span className={`${photo.overlay} ${styles.bannerOverlay}`} aria-hidden>
          {label}
        </span>
        <span className={`${photo.badge} ${styles.bannerBadge}`} aria-hidden>
          <svg
            viewBox='0 0 16 16'
            width='14'
            height='14'
            fill='none'
            stroke='currentColor'
            strokeWidth='1.8'
            strokeLinecap='round'
            strokeLinejoin='round'
          >
            <path d='M11 2.5l2.5 2.5L5.5 13H3v-2.5z' />
          </svg>
        </span>
      </button>
      <div className={styles.imageFoot}>
        <span className={styles.hint}>{t('imageRule')}</span>
        {value.url && !busy && (
          <button type='button' className={styles.textBtn} onClick={() => onChange({ url: null, path: null })}>
            {t('imageRemove')}
          </button>
        )}
      </div>
      <input ref={input} type='file' hidden accept={UPLOAD_RULES.sportImage.types.join(',')} onChange={pick} />
    </div>
  );
}
