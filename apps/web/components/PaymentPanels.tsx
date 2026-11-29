'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Drawer } from '@/components/Drawer';
import type { PaymentMethod } from '@/lib/shared/payment-rules';
import styles from './SessionDetail.module.css';

/**
 * Card or cash, asked after the member taps Book: a sheet from the bottom on phones, a drawer on wider screens.
 * `hold` says a card booking keeps the spot for a while (a new booking), rather than paying for one already held.
 */
export function PaySheet({
  methods,
  price,
  hold,
  busy,
  onClose,
  onConfirm,
}: Readonly<{ methods: PaymentMethod[]; price: string; hold: boolean; busy: boolean; onClose: () => void; onConfirm: (m: PaymentMethod) => void }>) {
  const t = useTranslations('session');
  const [method, setMethod] = useState<PaymentMethod>(methods[0] ?? 'card');
  const note = { card: hold ? 'payByCard' : 'payByCardNow', cash: 'payAtSession' } as const;
  return (
    <Drawer
      sheet
      title={t('howToPay')}
      onClose={onClose}
      footer={
        <button type='button' className={`btn ${styles.book}`} disabled={busy} onClick={() => onConfirm(method)}>
          {t('continue')} · {price}
        </button>
      }
    >
      <div className={styles.methods} role='radiogroup' aria-label={t('payWith')}>
        {methods.map((m) => (
          <button
            key={m}
            type='button'
            role='radio'
            aria-checked={m === method}
            className={`${styles.option} ${m === method ? styles.optionOn : ''}`}
            onClick={() => setMethod(m)}
          >
            <span className={styles.radio} aria-hidden />
            <span>
              <span className={styles.optionTitle}>{t(`method.${m}`)}</span>
              <span className={`muted ${styles.small}`}>{t(note[m])}</span>
            </span>
          </button>
        ))}
      </div>
    </Drawer>
  );
}
