'use client';
import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { deleteAccount } from '@/lib/client/auth-api';
import { DELETE_ACCOUNT_ERRORS, pickError } from '@/lib/shared/error-codes';
import settings from './settings.module.css';

/** Profile settings row that deletes the signed-in account after a confirm step, then signs out. */
export function DeleteAccountSetting() {
  const t = useTranslations('profile');
  const tc = useTranslations('common');
  const te = useTranslations('errors');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<(typeof DELETE_ACCOUNT_ERRORS)[number] | 'generic' | ''>('');

  async function remove() {
    setBusy(true);
    const res = await deleteAccount();
    if (res.ok) return signOut({ callbackUrl: '/' });
    setError(pickError(DELETE_ACCOUNT_ERRORS, res.code));
    setBusy(false);
  }

  return (
    <div className={`stack ${settings.password}`}>
      <div className='setting'>
        <div>
          <div className={settings.label}>{t('deleteAccount')}</div>
          <div className={`muted ${settings.hint}`}>{t('deleteHint')}</div>
        </div>
        <button
          type='button'
          className={`btn-ghost sm danger ${settings.change}`}
          onClick={() => {
            setConfirming(!confirming);
            setError('');
          }}
        >
          {confirming ? tc('cancel') : t('deleteAccount')}
        </button>
      </div>
      {confirming && (
        <div role='alertdialog' aria-labelledby='delete-title' className={`stack ${settings.danger}`}>
          <div id='delete-title' className={settings.label}>
            {t('deleteConfirmTitle')}
          </div>
          <div className={`muted ${settings.hint}`}>{t('deleteConfirmText')}</div>
          {error && <div className={settings.error}>{te(error)}</div>}
          <button type='button' className='btn danger' disabled={busy} onClick={remove}>
            {t('deleteConfirm')}
          </button>
        </div>
      )}
    </div>
  );
}
