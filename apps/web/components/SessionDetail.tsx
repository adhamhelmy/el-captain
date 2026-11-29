'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { notFound, useParams, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { Clock, Gauge, MapPin } from 'lucide-react';
import { PhaseTag } from '@/components/sessions';
import { Avatar, initialsOf } from '@/components/ui';
import { isolate } from '@/i18n/locale';
import { bookSession, getSession, paySession, unbookSession } from '@/lib/client/session-api';
import { useSessionLabels } from '@/lib/client/session-labels';
import type { SessionDetailDTO } from '@/lib/server/dto';
import { CANCEL_CUTOFF_MS, canMemberCancel, sessionPhase } from '@/lib/shared/session-rules';
import onb from './onboarding.module.css';
import styles from './SessionDetail.module.css';

const BOOK_ERRORS = ['session_full', 'session_closed', 'cancel_too_late', 'payment_unavailable', 'payment_closed'] as const;
/** What the payment return route reports in `?payment=`, and the message for each. */
const PAYMENT_NOTICES = { paid: 'paymentPaid', pending: 'paymentPending', failed: 'paymentFailed', refunded: 'paymentRefunded' } as const;

/** Session detail. Guests see everything but are sent to log in to book. */
export function SessionDetail({ guest }: Readonly<{ guest?: boolean }>) {
  const t = useTranslations('session');
  const te = useTranslations('errors');
  const td = useTranslations('data');
  const l = useSessionLabels();
  const { id } = useParams<{ id: string }>();
  const paymentNotice = PAYMENT_NOTICES[useSearchParams().get('payment') as keyof typeof PAYMENT_NOTICES];
  const email = useSession().data?.user.email ?? '';
  const [s, setS] = useState<SessionDetailDTO | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getSession(id)
      .then((r) => setS(r.ok ? r.data : null))
      .catch(() => setS(null));
  }, [id]);

  if (s === null) notFound();
  if (!s) return null;

  const phase = sessionPhase(s);
  const full = s.booked >= s.capacity;
  const cancelBy = new Date(new Date(s.startsAt).getTime() - CANCEL_CUTOFF_MS);

  async function act(call: typeof bookSession) {
    setBusy(true);
    setError('');
    const r = await call(id);
    // A paid session: off to the payment page, which sends the member back here. Stay busy until the page goes.
    if (r.ok && r.data.checkoutUrl) return globalThis.location.assign(r.data.checkoutUrl);
    setBusy(false);
    if (r.ok) setS(r.data);
    else setError(te(BOOK_ERRORS.find((c) => c === r.code) ?? 'generic'));
  }

  async function pay() {
    setBusy(true);
    setError('');
    const r = await paySession(id);
    if (r.ok) return globalThis.location.assign(r.data.checkoutUrl);
    setBusy(false);
    setError(te(BOOK_ERRORS.find((c) => c === r.code) ?? 'generic'));
  }

  const cta = (label: string, onClick?: () => void, href?: string) => (
    <div className={styles.cta}>
      <div className={styles.ctaText}>
        <div className={styles.ctaLabel}>{t('priceLabel')}</div>
        <div className={`display ${styles.price}`}>{l.price(s.price)}</div>
      </div>
      {href ? (
        <Link href={href} className={`btn plain ${styles.book}`}>
          {label}
        </Link>
      ) : (
        <button type='button' className={`btn ${styles.book}`} disabled={busy} onClick={onClick}>
          {label}
        </button>
      )}
    </div>
  );
  const open = phase === 'upcoming' && !s.bookedByMe;

  return (
    <div className={`page detail ${styles.page} ${phase === 'upcoming' ? styles.withBar : ''}`}>
      <div className={`hero-panel ${styles.hero} ${s.coverUrl ? styles.hasCover : ''}`}>
        {s.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- a Blob image
          <img src={s.coverUrl} alt='' className={styles.cover} />
        )}
        <Link href={guest ? '/explore' : '/user/explore'} className={`plain ${styles.back}`}>
          <span aria-hidden>‹</span> {t('backToExplore')}
        </Link>
        <div className={`eyebrow ${styles.eyebrow}`}>
          <bdi>{l.sport(s.sport)}</bdi> · {td(s.type === 'PRIVATE' ? 'type.private' : 'type.group')}
        </div>
        <h1 className={`display ${styles.title}`} dir='auto'>
          {l.title(s)}
        </h1>
        <div className={styles.when}>{l.when(s.startsAt)}</div>
        {phase !== 'upcoming' && (
          <div className={styles.phase}>
            <PhaseTag s={s} />
          </div>
        )}
      </div>
      <div className={`grid-2 ${styles.columns}`}>
        <div className={`stack ${styles.main}`}>
          <section className={styles.box}>
            <h2 className={`display ${styles.heading}`}>{t('details')}</h2>
            {s.description && (
              <p className={`muted ${styles.description}`} dir='auto'>
                {s.description}
              </p>
            )}
            <div className={styles.chips}>
              <span className={styles.chip}>
                <Clock size={14} aria-hidden /> {l.minutes(s.durationMin)}
              </span>
              {s.level && (
                <span className={styles.chip}>
                  <Gauge size={14} aria-hidden /> {l.level(s.level)}
                </span>
              )}
              <span className={styles.chip}>
                <MapPin size={14} aria-hidden /> <bdi>{s.venue.name}</bdi>
              </span>
            </div>
          </section>
          <section className={styles.box}>
            <h2 className={`display ${styles.heading}`}>{t('coach')}</h2>
            <Link href={`${guest ? '' : '/user'}/coaches/${s.coach.id}`} className={`plain ${styles.coach}`}>
              <Avatar initials={initialsOf(s.coach.name)} size={48} src={s.coach.photoUrl} />
              <div dir='auto' className={styles.coachName}>
                {s.coach.name}
              </div>
              <span className={styles.profileLink}>{t('profileLink')}</span>
            </Link>
          </section>
          <section className={styles.box}>
            <h2 className={`display ${styles.heading}`}>{t('where')}</h2>
            <div dir='auto' className={styles.coachName}>
              {s.venue.name}
            </div>
            <div dir='auto' className={`muted ${styles.description}`}>
              {s.venue.address} · {s.venue.city}
            </div>
            {s.venue.mapUrl && (
              <a href={s.venue.mapUrl} target='_blank' rel='noopener noreferrer nofollow' className={styles.profileLink}>
                {t('map')}
              </a>
            )}
          </section>
        </div>
        <div className={`${styles.box} ${styles.panel}`}>
          {paymentNotice && (
            <output className={`${styles.notice} ${paymentNotice === 'paymentFailed' ? styles.noticeWarn : ''}`}>
              {t(paymentNotice)}
            </output>
          )}
          {phase === 'cancelled' && (
            <>
              <div className={`muted ${styles.note}`}>{t('cancelled')}</div>
              {s.cancelReason && (
                <div dir='auto' className={`muted ${styles.note}`}>
                  {t('reason', { reason: s.cancelReason })}
                </div>
              )}
            </>
          )}
          {phase === 'past' && <div className={`muted ${styles.note}`}>{t('ended')}</div>}
          {phase === 'upcoming' && s.bookedByMe && (
            <>
              <div className={styles.confirmed}>
                <div className={styles.check} />
                <div>
                  <div className={`display lh-100 ${styles.booked}`}>{t('booked')}</div>
                  {email && <div className={`muted ${styles.small}`}>{t('confirmation', { email: isolate(email) })}</div>}
                </div>
              </div>
              {s.type === 'PRIVATE' && <div className={`dim ${styles.fine}`}>{t('privateCancel')}</div>}
              {s.type === 'GROUP' && canMemberCancel(s.startsAt) && (
                <>
                  <button type='button' className={`linkbtn ${styles.cancel}`} disabled={busy} onClick={() => act(unbookSession)}>
                    {t('cancel')}
                  </button>
                  <div className={`dim ${styles.fine}`}>{t('cancelUntil', { when: l.when(cancelBy) })}</div>
                </>
              )}
              {s.type === 'GROUP' && !canMemberCancel(s.startsAt) && <div className={`dim ${styles.fine}`}>{t('cancelClosed')}</div>}
              {cta(t('viewMine'), undefined, '/user/sessions/me')}
            </>
          )}
          {open && s.payBy && (
            <>
              <div className={`muted ${styles.note}`}>{t('payBy', { when: l.when(s.payBy) })}</div>
              {cta(t('payNow'), pay)}
            </>
          )}
          {open && !s.payBy && (
            <>
              <div className={`muted ${styles.note}`}>{l.spots(s)}</div>
              {!guest && full && <div className={`muted ${styles.note}`}>{t('full')}</div>}
              <div className={`dim ${styles.fine}`}>{t(s.price > 0 ? 'payByCard' : 'freeSession')}</div>
              {guest && cta(t('logInToBook'), undefined, `/login?callbackUrl=/user/sessions/${s.id}`)}
              {!guest && !full && cta(t('reserve'), () => act(bookSession))}
            </>
          )}
          {error && <div className={onb.error}>{error}</div>}
        </div>
      </div>
    </div>
  );
}
