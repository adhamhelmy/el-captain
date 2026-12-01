import type { PaymentMethod } from '@el-captain/rules/payment-rules';
import { CANCEL_CUTOFF_MS } from '@el-captain/rules/session-rules';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Clock, Gauge, MapPin } from 'lucide-react-native';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';
import { forget, load, peek, remember } from '@/api/cache';
import { api, ApiError } from '@/api/client';
import { DETAIL, PATHS } from '@/api/paths';
import type { SessionDetail } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { openPage } from '@/nav/open';
import { bookingState, paymentOutcome, type PaymentOutcome } from '@/sessions/booking';
import { payInBrowser, sessionReturnUrl } from '@/sessions/checkout';
import { PaySheet } from '@/sessions/PaymentPanels';
import { useSessionLabels } from '@/sessions/labels';
import { bannerImage } from '@/sessions/SessionCard';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, shadowHero } from '@/theme/tokens';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { HeroPanel } from '@/ui/Gradient';
import { LinkText } from '@/ui/LinkText';
import { Screen } from '@/ui/Screen';
import { DetailSkeleton } from '@/ui/Skeleton';
import { Tag } from '@/ui/Tag';
import { Text } from '@/ui/Text';

const BOOK_ERRORS = [
  'session_full',
  'session_closed',
  'cancel_too_late',
  'payment_unavailable',
  'payment_closed',
  'payment_method_unavailable',
  'cash_limit',
  'network',
] as const;
/** The message for each payment outcome, as the web's session page. */
const PAYMENT_NOTICES = {
  paid: 'paymentPaid',
  pending: 'paymentPending',
  failed: 'paymentFailed',
  refunded: 'paymentRefunded',
} as const;
/** Wraps text whose direction may differ from the page (an email in Arabic), as the web's isolate. */
const isolate = (s: string) => `⁨${s}⁩`;

/** The web's SessionDetail. Guests see everything and are sent to log in to book, then brought back here. */
export default function SessionPage() {
  // `payment` is set when the checkout's return link opened this page rather than the in-app browser catching it.
  const { id, payment } = useLocalSearchParams<{
    id: string;
    payment?: string;
  }>();
  const t = useTranslations('session');
  const te = useTranslations('errors');
  const l = useSessionLabels();
  const { colors } = useTheme();
  const { user, returnTo, setReturnTo } = useAuth();
  const [s, setS] = useState<SessionDetail | null | undefined>(() => peek<SessionDetail>(DETAIL.session(id)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<PaymentOutcome | null>(() => paymentOutcome(payment));
  // Which pay sheet is open: for a new booking, or for paying a spot already held.
  const [asking, setAsking] = useState<'book' | 'pay' | null>(null);
  const path = `/session/${id}`;

  // Back on screen after logging in to book: the detour is done. Only while focused, so a copy that isn't
  // showing can't clear it before the redirect back here reads it.
  useFocusEffect(
    useCallback(() => {
      if (user && returnTo === path) setReturnTo(null);
    }, [user, returnTo, path, setReturnTo]),
  );

  useEffect(() => {
    let stale = false;
    load<SessionDetail>(DETAIL.session(id))
      .then((d) => !stale && setS(d))
      // Offline with this page already showing from the cache: keep it rather than swap in the error.
      .catch(() => !stale && setS((shown) => shown ?? null));
    return () => {
      stale = true;
    };
  }, [id, user]);

  if (s === null) {
    return (
      <Screen back>
        <Text variant='display'>{te('generic')}</Text>
      </Screen>
    );
  }
  if (!s)
    return (
      <Screen back>
        <DetailSkeleton />
      </Screen>
    );

  const state = bookingState(s, !!user, new Date(), user?.role);
  const cancelBy = new Date(new Date(s.startsAt).getTime() - CANCEL_CUTOFF_MS);
  // An older server sends no methods: card is all it takes.
  const methods: PaymentMethod[] = s.methods ?? (s.price > 0 ? ['card'] : []);

  /** Runs one booking action and shows its error, if any. */
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    setOutcome(null);
    try {
      await action();
    } catch (e) {
      const code = e instanceof ApiError ? e.code : undefined;
      setError(te(BOOK_ERRORS.find((c) => c === code) ?? 'generic'));
    } finally {
      setBusy(false);
    }
  }

  /** The session as it is now, after booking or paying without a card. */
  async function reload() {
    forget(PATHS.myUpcoming);
    forget(PATHS.myRequests);
    setS(await load<SessionDetail>(DETAIL.session(id)));
  }

  const act = (action: 'book' | 'unbook', method: PaymentMethod = 'card') =>
    run(async () => {
      const next = await api<SessionDetail>(`/api/sessions/${id}/${action}`, {
        method: 'POST',
        json: action === 'book' ? { method, returnUrl: sessionReturnUrl(id) } : {},
      });
      setS(next);
      // The next visit opens on the booking as it is now, not as it was before this tap.
      remember(DETAIL.session(id), next);
      if (next.checkoutUrl) await checkout(next.checkoutUrl);
      else await reload();
    });

  const pay = (method: PaymentMethod) =>
    run(async () => {
      const r = await api<{ checkoutUrl?: string }>(`/api/sessions/${id}/pay`, {
        method: 'POST',
        json: { method, returnUrl: sessionReturnUrl(id) },
      });
      if (r.checkoutUrl) await checkout(r.checkoutUrl);
      else await reload();
    });

  // With a choice to make, Book opens the pay sheet first; with only one way (or nothing to pay) it goes straight on.
  const send = (kind: 'book' | 'pay', method: PaymentMethod) => (kind === 'book' ? act('book', method) : pay(method));
  const start = (kind: 'book' | 'pay') => {
    if (s.price > 0 && methods.length > 1) setAsking(kind);
    else void send(kind, methods[0] ?? 'card');
  };
  const confirm = (method: PaymentMethod) => {
    const kind = asking!;
    setAsking(null);
    void send(kind, method);
  };

  /** Pays in the in-app browser, then shows the session as it is now: closing the browser early may still have paid. */
  async function checkout(url: string) {
    setOutcome(await payInBrowser(url, sessionReturnUrl(id)));
    forget(PATHS.myUpcoming);
    forget(PATHS.myRequests);
    setS(await load<SessionDetail>(DETAIL.session(id)));
  }

  // Replace rather than push: after sign-in the redirect opens this page fresh, so the old copy must not stay underneath.
  const logInToBook = () => {
    setReturnTo(path);
    router.replace('/guest/sign-in');
  };

  const chips: [typeof Clock, string][] = [
    [Clock, l.minutes(s.durationMin)],
    ...(s.level ? [[Gauge, l.level(s.level)] as [typeof Clock, string]] : []),
    [MapPin, s.venue.name],
  ];
  // The price bar's button: the next step for this member. No bar once booked, or on a past, cancelled or full session.
  let action: { label: string; onPress: () => void } | null = null;
  if (state === 'pay') action = { label: t('book'), onPress: () => start('pay') };
  else if (state === 'logIn') action = { label: t('logInToBook'), onPress: logInToBook };
  else if (state === 'reserve') action = { label: t('book'), onPress: () => start('book') };
  const footer = action && (
    <View style={styles.footer}>
      <View style={styles.grow}>
        <Text variant='label'>{t('priceLabel')}</Text>
        <Text variant='display' style={styles.price}>
          {l.price(s.price)}
        </Text>
      </View>
      <View style={styles.action}>
        <Button label={action.label} onPress={action.onPress} busy={busy && !state.startsWith('booked')} />
      </View>
    </View>
  );

  return (
    <Screen back fade footer={footer}>
      <SessionHero s={s} state={state} />

      {(outcome || error || state !== 'logIn') && (
        <Card style={styles.box}>
          {outcome && (
            <Text
              accessibilityRole='alert'
              style={{
                color: outcome === 'failed' ? colors.warn : colors.accentText,
              }}
            >
              {t(PAYMENT_NOTICES[outcome])}
            </Text>
          )}
          {state === 'cancelled' && (
            <>
              <Text muted>{t('cancelled')}</Text>
              {s.cancelReason && <Text muted>{t('reason', { reason: s.cancelReason })}</Text>}
            </>
          )}
          {state === 'past' && <Text muted>{t('ended')}</Text>}
          {state.startsWith('booked') && (
            <>
              <Text variant='title' style={{ color: colors.accentText }}>
                {t('booked')}
              </Text>
              {user && <Text variant='label'>{t('confirmation', { email: isolate(user.email) })}</Text>}
              {s.payment?.method === 'cash' && s.payment.status === 'PENDING' && (
                <Text muted>{t('cashDue', { price: l.price(s.payment.amount) })}</Text>
              )}
              {state === 'bookedPrivate' && <Text variant='label'>{t('privateCancel')}</Text>}
              {state === 'bookedCanCancel' && (
                <>
                  <LinkText label={t('cancel')} onPress={() => !busy && act('unbook')} />
                  <Text variant='label'>{t('cancelUntil', { when: l.when(cancelBy) })}</Text>
                </>
              )}
              {state === 'bookedTooLate' && <Text variant='label'>{t('cancelClosed')}</Text>}
            </>
          )}
          {state === 'pay' && (
            <>
              <Text muted>{t('payBy', { when: l.when(s.payBy!) })}</Text>
              {s.type === 'GROUP' && <LinkText label={t('releaseSpot')} onPress={() => !busy && act('unbook')} />}
            </>
          )}
          {(state === 'notMember' || state === 'full' || state === 'reserve') && (
            <>
              <Text muted>{l.spots(s)}</Text>
              {state === 'full' && <Text muted>{t('full')}</Text>}
              {s.price === 0 && <Text variant='label'>{t('freeSession')}</Text>}
            </>
          )}
          {error && <Text style={{ color: colors.warn }}>{error}</Text>}
        </Card>
      )}

      <Card style={styles.box}>
        <Text variant='title'>{t('details')}</Text>
        {s.description && <Text muted>{s.description}</Text>}
        <View style={styles.row}>
          {chips.map(([Icon, label]) => (
            <View key={label} style={[styles.chip, { backgroundColor: colors.surface2 }]}>
              <Icon size={14} color={colors.navy} />
              <Text weight='bold' style={[styles.chipText, { color: colors.navy }]}>
                {label}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.box}>
        <Text variant='title'>{t('coach')}</Text>
        <Pressable accessibilityRole='link' onPress={() => openPage(`/coach-profile/${s.coach.id}`)} style={styles.coach}>
          {s.coach.photoUrl ? <Image source={{ uri: s.coach.photoUrl }} style={styles.photo} /> : <Avatar name={s.coach.name} size={44} />}
          <Text weight='bold' style={styles.grow}>
            {s.coach.name}
          </Text>
          <Text weight='bold' style={{ color: colors.accentText }}>
            {t('profileLink')}
          </Text>
        </Pressable>
      </Card>

      <Card style={styles.box}>
        <Text variant='title'>{t('where')}</Text>
        <Text weight='bold'>{s.venue.name}</Text>
        <Text muted>
          {s.venue.address} · {s.venue.city}
        </Text>
        {s.venue.mapUrl && <LinkText label={t('map')} onPress={() => Linking.openURL(s.venue.mapUrl!)} />}
      </Card>
      <PaySheet
        // Opened fresh each time, so it starts on the first method again.
        key={asking ?? 'closed'}
        visible={!!asking}
        methods={methods}
        price={l.price(s.price)}
        hold={asking === 'book'}
        onClose={() => setAsking(null)}
        onConfirm={confirm}
      />
    </Screen>
  );
}

/** The navy panel on top: back, sport and type, title, start and, once it's over, how it ended. */
function SessionHero({ s, state }: Readonly<{ s: SessionDetail; state: ReturnType<typeof bookingState> }>) {
  const td = useTranslations('data');
  const tst = useTranslations('status');
  const l = useSessionLabels();
  const { colors } = useTheme();
  const hero = (
    <>
      <Text variant='eyebrow' style={{ color: colors.accent }}>
        {l.sport(s.sport)} · {td(s.type === 'PRIVATE' ? 'type.private' : 'type.group')}
      </Text>
      <Text variant='display' style={[styles.title, { color: colors.onHero }]}>
        {l.title(s)}
      </Text>
      <Text style={{ color: colors.onHero2 }}>{l.when(s.startsAt)}</Text>
      {(state === 'past' || state === 'cancelled') && (
        <View style={styles.row}>
          <Tag kind={state === 'cancelled' ? 'warn' : 'past'} label={tst(state)} />
        </View>
      )}
    </>
  );
  const image = bannerImage(s);
  if (image)
    return (
      <View style={[styles.hero, styles.clip, shadowHero, { backgroundColor: colors.navy }]}>
        <Image source={{ uri: image }} style={[StyleSheet.absoluteFill, styles.coverImage]} contentFit='cover' />
        {hero}
      </View>
    );
  return (
    <View style={[styles.clip, shadowHero]}>
      <HeroPanel style={styles.hero}>{hero}</HeroPanel>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { borderRadius: radius.hero },
  hero: {
    borderRadius: radius.hero,
    overflow: 'hidden',
    padding: 18,
    minHeight: 185,
    justifyContent: 'flex-end',
    gap: 6,
  },
  coverImage: { opacity: 0.45 },
  title: { fontSize: 26, lineHeight: 30 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  box: { gap: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  chipText: { fontSize: 13 },
  coach: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photo: { width: 44, height: 44, borderRadius: 22 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1 },
  price: { fontSize: 24, lineHeight: 28 },
  action: { flexShrink: 0 },
});
