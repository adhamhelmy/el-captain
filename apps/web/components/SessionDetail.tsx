'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { notFound, useParams, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { Clock, Gauge, MapPin } from 'lucide-react';
import { PaySheet } from '@/components/PaymentPanels';
import { bannerImage, PhaseTag } from '@/components/sessions';
import { Avatar, Back, initialsOf } from '@/components/ui';
import { isolate } from '@/i18n/locale';
import type { Result } from '@/lib/client/coach-api';
import { bookSession, getSession, paySession, unbookSession } from '@/lib/client/session-api';
import { useSessionLabels } from '@/lib/client/session-labels';
import type { SessionDetailDTO } from '@/lib/server/dto';
import type { PaymentMethod } from '@/lib/shared/payment-rules';
import { CANCEL_CUTOFF_MS, canMemberCancel, sessionPhase } from '@/lib/shared/session-rules';
import onb from './onboarding.module.css';
import styles from './SessionDetail.module.css';

/** One booking action: book, pay or cancel. */
type Outcome = Promise<Result<object>>;
type Call = () => Outcome;

const BOOK_ERRORS = [
  'session_full',
  'session_closed',
  'cancel_too_late',
  'payment_unavailable',
  'payment_closed',
  'payment_method_unavailable',
  'cash_limit',
] as const;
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
  // Which pay sheet is open: for a new booking, or for paying a spot already held.
  const [asking, setAsking] = useState<'book' | 'pay' | null>(null);

  const load = () =>
    getSession(id)
      .then((r) => setS(r.ok ? r.data : null))
      .catch(() => setS(null));
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (s === null) notFound();
  if (!s) return null;

  const phase = sessionPhase(s);
  const full = s.booked >= s.capacity;
  const cancelBy = new Date(new Date(s.startsAt).getTime() - CANCEL_CUTOFF_MS);

  /**
   * Books, pays or cancels. Paying by card goes off to the payment page, which sends the member back here:
   * stay busy until the page goes. Anything else reloads the session, which then shows the booking.
   */
  async function run(call: Call) {
    setBusy(true);
    setError('');
    const r = await call();
    const checkoutUrl = r.ok && 'checkoutUrl' in r.data ? r.data.checkoutUrl : undefined;
    if (typeof checkoutUrl === 'string') return globalThis.location.assign(checkoutUrl);
    if (r.ok) await load();
    else setError(te(BOOK_ERRORS.find((c) => c === r.code) ?? 'generic'));
    setBusy(false);
  }
  const unbook = () => run(() => unbookSession(id));
  const send = (kind: 'book' | 'pay', method: PaymentMethod) => run(() => (kind === 'book' ? bookSession(id, method) : paySession(id, method)));
  // With a choice to make, Book opens the pay sheet first; with only one way (or nothing to pay) it goes straight on.
  const start = (kind: 'book' | 'pay') => {
    if (s.price > 0 && s.methods.length > 1) setAsking(kind);
    else void send(kind, s.methods[0] ?? 'card');
  };
  const confirm = (method: PaymentMethod) => {
    const kind = asking!;
    setAsking(null);
    void send(kind, method);
  };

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
  const image = bannerImage(s);

  return (
    <div className={`page detail ${styles.page} ${phase === 'upcoming' && !s.bookedByMe ? styles.withBar : ''}`}>
      <Back href={guest ? '/explore' : '/user/explore'} label={t('backToExplore')} />
      <div className={`hero-panel ${styles.hero} ${image ? styles.hasCover : ''}`}>
        {image && (
          // eslint-disable-next-line @next/next/no-img-element -- a Blob image
          <img src={image} alt='' className={styles.cover} />
        )}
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
            <output className={`${styles.notice} ${paymentNotice === 'paymentFailed' ? styles.noticeWarn : ''}`}>{t(paymentNotice)}</output>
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
              {s.payment?.method === 'cash' && s.payment.status === 'PENDING' && (
                <div className={`muted ${styles.note}`}>{t('cashDue', { price: l.price(s.payment.amount) })}</div>
              )}
              {s.type === 'PRIVATE' && <div className={`dim ${styles.fine}`}>{t('privateCancel')}</div>}
              {s.type === 'GROUP' && canMemberCancel(s.startsAt) && (
                <>
                  <button type='button' className={`linkbtn ${styles.cancel}`} disabled={busy} onClick={unbook}>
                    {t('cancel')}
                  </button>
                  <div className={`dim ${styles.fine}`}>{t('cancelUntil', { when: l.when(cancelBy) })}</div>
                </>
              )}
              {s.type === 'GROUP' && !canMemberCancel(s.startsAt) && <div className={`dim ${styles.fine}`}>{t('cancelClosed')}</div>}
            </>
          )}
          {open && s.payBy && (
            <>
              <div className={`muted ${styles.note}`}>{t('payBy', { when: l.when(s.payBy) })}</div>
              {s.type === 'GROUP' && (
                <button type='button' className={`linkbtn ${styles.cancel}`} disabled={busy} onClick={unbook}>
                  {t('releaseSpot')}
                </button>
              )}
              {cta(t('book'), () => start('pay'))}
            </>
          )}
          {open && !s.payBy && (
            <>
              <div className={`muted ${styles.note}`}>{l.spots(s)}</div>
              {!guest && full && <div className={`muted ${styles.note}`}>{t('full')}</div>}
              {s.price === 0 && <div className={`dim ${styles.fine}`}>{t('freeSession')}</div>}
              {guest && cta(t('logInToBook'), undefined, `/login?callbackUrl=/user/sessions/${s.id}`)}
              {!guest && !full && cta(t('book'), () => start('book'))}
            </>
          )}
          {error && <div className={onb.error}>{error}</div>}
          {asking && (
            <PaySheet
              methods={s.methods}
              price={l.price(s.price)}
              hold={asking === 'book'}
              busy={busy}
              onClose={() => setAsking(null)}
              onConfirm={confirm}
            />
          )}
        </div>
      </div>
    </div>
  );
}
