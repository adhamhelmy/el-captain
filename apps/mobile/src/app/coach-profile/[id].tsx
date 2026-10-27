import { clockLength } from '@el-captain/rules/media';
import { socialHandle, sportName } from '@el-captain/rules/coach-rules';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Link as LinkIcon, MapPin, Play } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslations } from 'use-intl';
import { load, peek } from '@/api/cache';
import { DETAIL } from '@/api/paths';
import type { Media, PublicCoach, Session } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { languageName } from '@/coach/languages';
import { filterSports } from '@/coaches/profile';
import { RequestForm } from '@/coaches/RequestForm';
import { useLocale } from '@/i18n/IntlProvider';
import { openPage } from '@/nav/open';
import { useSessionLabels } from '@/sessions/labels';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, shadow, shadowHero } from '@/theme/tokens';
import { initialsOf } from '@/ui/Avatar';
import { BackLink } from '@/ui/BackLink';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Chip } from '@/ui/Chip';
import { HeroPanel } from '@/ui/Gradient';
import { LinkText } from '@/ui/LinkText';
import { Screen } from '@/ui/Screen';
import { DetailSkeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';

/** Few enough spots left that the row says so in accent (as the web's). */
const LOW_SPOTS = 3;

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

function SessionRow({ s }: Readonly<{ s: Session }>) {
  const t = useTranslations('coachProfile');
  const td = useTranslations('data');
  const l = useSessionLabels();
  const { colors } = useTheme();
  const left = Math.max(s.capacity - s.booked, 0);
  let spotsColor = colors.text2;
  if (left === 0) spotsColor = colors.warn;
  else if (left <= LOW_SPOTS) spotsColor = colors.accentText;
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => openPage(`/session/${s.id}`)}
      style={[styles.sessionRow, shadow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.date, { backgroundColor: colors.surface2 }]}>
        <Text variant="label">{l.day(s.startsAt)}</Text>
        <Text variant="title" style={styles.dayNum}>
          {l.dayNum(s.startsAt)}
        </Text>
      </View>
      <View style={styles.grow}>
        <Text weight="bold" style={styles.rowTitle}>
          {l.title(s)}
        </Text>
        <Text variant="label">{[l.sport(s.sport), s.level && l.level(s.level), s.venue.name].filter(Boolean).join(' · ')}</Text>
        <Text variant="label">
          {l.time(s.startsAt)} · {l.minutes(s.durationMin)}
        </Text>
        <Text variant="label" style={{ color: spotsColor }}>
          {left <= LOW_SPOTS ? td('spotsLeft', { count: left }) : t('spotsOf', { left, capacity: s.capacity })}
        </Text>
      </View>
      <View style={styles.buy}>
        <Text weight="bold" style={styles.rowTitle}>
          {l.price(s.price)}
        </Text>
        <View style={[styles.cta, left === 0 ? { borderColor: colors.border } : { backgroundColor: colors.accent, borderColor: colors.accent }]}>
          <Text variant="label" weight="bold" style={{ color: left === 0 ? colors.text2 : colors.onAccent }}>
            {left === 0 ? t('details') : t('book')}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

/** The web's CoachProfile for guests and members: who they are, upcoming sessions, media, private sessions, places, links. */
export default function CoachProfilePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTranslations('coachProfile');
  const tx = useTranslations('explore');
  const td = useTranslations('data');
  const to = useTranslations('onboarding');
  const te = useTranslations('errors');
  const { locale, isRTL } = useLocale();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const l = useSessionLabels();
  const { user, returnTo, setReturnTo } = useAuth();
  const [c, setC] = useState<PublicCoach | null | undefined>(() => peek<PublicCoach>(DETAIL.coach(id)));
  const [sessions, setSessions] = useState<Session[]>(() => peek<Session[]>(DETAIL.coachSessions(id)) ?? []);
  const [sport, setSport] = useState('all');
  const [asking, setAsking] = useState(false);
  const [sent, setSent] = useState(false);
  const [viewing, setViewing] = useState<Media | null>(null);
  const path = `/coach-profile/${id}`;

  useFocusEffect(
    useCallback(() => {
      if (user && returnTo === path) setReturnTo(null);
    }, [user, returnTo, path, setReturnTo]),
  );

  useEffect(() => {
    let stale = false;
    load<PublicCoach>(DETAIL.coach(id))
      .then((d) => !stale && setC(d))
      // Offline with this page already showing from the cache: keep it rather than swap in the error.
      .catch(() => !stale && setC((shown) => shown ?? null));
    void load<Session[]>(DETAIL.coachSessions(id))
      .catch(() => [])
      .then((list) => !stale && setSessions(list));
    return () => {
      stale = true;
    };
  }, [id]);

  if (c === null) {
    return (
      <Screen>
        <BackLink label={t('backToExplore')} />
        <Text variant="display">{te('generic')}</Text>
      </Screen>
    );
  }
  if (!c)
    return (
      <Screen>
        <DetailSkeleton cover />
      </Screen>
    );

  const firstName = c.name.trim().split(/\s+/)[0];
  const meta = [
    c.city,
    c.languages.length > 0 && c.languages.map((code) => languageName(code, locale)).join(', '),
    c.age !== null && t('age', { age: c.age }),
    c.gender && td(`gender.${c.gender}`),
  ].filter((m): m is string => !!m);
  const follows = [
    ...(c.instagram
      ? [
          {
            label: to('instagram'),
            sub: `@${socialHandle('instagram', c.instagram)}`,
            url: c.instagram,
          },
        ]
      : []),
    ...(c.tiktok
      ? [
          {
            label: to('tiktok'),
            sub: `@${socialHandle('tiktok', c.tiktok)}`,
            url: c.tiktok,
          },
        ]
      : []),
    ...c.links.map((k) => ({ label: k.label, sub: hostOf(k.url), url: k.url })),
  ];
  const takesRequests = c.privatePrice !== null && c.privateDuration !== null && c.venues.length > 0 && c.sports.length > 0;
  const sportsToFilter = filterSports(sessions, c.media);
  const shown = sport === 'all' ? sessions : sessions.filter((s) => s.sport.id === sport);
  const shownMedia = sport === 'all' ? c.media : c.media.filter((m) => m.sport?.id === sport);
  const photos = shownMedia.filter((m) => m.kind === 'PHOTO').length;
  const isMember = user?.role === 'USER';

  // Guests log in first and come back here; members open the form; coaches can't request, so no button.
  const request = () => {
    if (!user) {
      setReturnTo(path);
      router.replace('/guest/sign-in');
    } else setAsking(true);
  };
  const showRequest = !user || isMember;

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  // The 1:1 bar above the tab bar, as the web's on phones: price, and Request (or Log in) when this viewer can ask.
  const footer = takesRequests && (
    <View style={styles.bar}>
      <View style={styles.grow}>
        <Text variant="eyebrow">{t('privateSession')}</Text>
        <Text weight="bold">
          {l.price(c.privatePrice!)} <Text variant="label">{t('perSession', { minutes: c.privateDuration! })}</Text>
        </Text>
      </View>
      {showRequest && (
        <View style={styles.action}>
          <Button label={user ? t('requestSession') : t('logInShort')} onPress={request} />
        </View>
      )}
    </View>
  );

  return (
    <Screen fade footer={footer}>
      <View style={[styles.clip, shadowHero]}>
        <HeroPanel style={[styles.hero, c.coverUrl ? { backgroundColor: colors.navy } : null]}>
          {c.coverUrl && <Image source={{ uri: c.coverUrl }} style={[StyleSheet.absoluteFill, styles.coverImage]} contentFit="cover" />}
          <Pressable accessibilityRole="link" onPress={back} style={styles.back}>
            <Text weight="bold" style={{ color: colors.onHero }}>
              {isRTL ? '›' : '‹'} {t('backToExplore')}
            </Text>
          </Pressable>
          <View style={styles.head}>
            {c.photoUrl ? (
              <Image source={{ uri: c.photoUrl }} style={styles.face} />
            ) : (
              <View style={[styles.face, styles.initials, { backgroundColor: colors.navy }]}>
                <Text variant="display" style={[styles.initialsText, { color: colors.accent }]}>
                  {initialsOf(c.name)}
                </Text>
              </View>
            )}
            <View style={styles.grow}>
              <Text variant="display" style={[styles.name, { color: colors.onHero }]}>
                {c.name}
              </Text>
              <Text style={{ color: colors.onHero2 }}>
                {/* Reviews aren't built yet: say so, as the Explore card does, rather than a 0.0 rating. */}
                {[tx('noReviews'), ...meta].join(' · ')}
              </Text>
            </View>
          </View>
        </HeroPanel>
      </View>
      {sent && (
        <Pressable
          onPress={() => setSent(false)}
          style={[
            styles.notice,
            {
              borderColor: colors.accentText,
              backgroundColor: colors.accentTint,
            },
          ]}>
          <Text>{t('sent')}</Text>
        </Pressable>
      )}

      {(c.sports.length > 0 || c.bio) && (
        <Card style={styles.box}>
          {c.sports.length > 0 && (
            <View style={styles.wrap}>
              {c.sports.map((s) => (
                <View key={s.id} style={[styles.pill, { backgroundColor: colors.accentTag }]}>
                  <Text variant="label" weight="bold" style={{ color: colors.accentText }}>
                    {sportName(s, locale)}
                  </Text>
                </View>
              ))}
            </View>
          )}
          {c.bio && <Text muted>{c.bio}</Text>}
          {takesRequests && (
            <Text variant="label">
              {t('privateNote', {
                sports: c.sports.map((s) => sportName(s, locale)).join(' / '),
                name: firstName,
              })}
            </Text>
          )}
        </Card>
      )}

      <Text variant="title">{t('upcoming')}</Text>
      {sportsToFilter.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipRow}>
          <Chip label={`${td('all')} ${sessions.length}`} on={sport === 'all'} onPress={() => setSport('all')} />
          {sportsToFilter.map((s) => (
            <Chip
              key={s.id}
              label={`${sportName(s, locale)} ${sessions.filter((x) => x.sport.id === s.id).length}`}
              on={sport === s.id}
              onPress={() => setSport(s.id)}
            />
          ))}
        </ScrollView>
      )}
      {shown.length > 0 ? (
        shown.map((s) => <SessionRow key={s.id} s={s} />)
      ) : (
        <View style={[styles.empty, { borderColor: colors.border }]}>
          <Text style={styles.center}>{t('noGroup')}</Text>
          {takesRequests && (
            <Text variant="label" style={styles.center}>
              {t('noGroupPrivate', { name: firstName })}
            </Text>
          )}
        </View>
      )}

      {shownMedia.length > 0 && (
        <>
          <View style={styles.mediaHead}>
            <Text variant="title">{t('media')}</Text>
            <Text variant="label">{t('mediaCount', { photos, videos: shownMedia.length - photos })}</Text>
          </View>
          <View style={styles.grid}>
            {shownMedia.map((m) => (
              <Pressable
                key={m.id}
                accessibilityRole="button"
                accessibilityLabel={t('openMedia', {
                  caption: m.caption ?? t('untitled'),
                })}
                onPress={() => (m.kind === 'VIDEO' ? Linking.openURL(m.url) : setViewing(m))}
                style={[styles.tile, { backgroundColor: colors.surface2 }]}>
                {m.kind === 'PHOTO' ? (
                  <Image source={{ uri: m.url }} style={StyleSheet.absoluteFill} contentFit="cover" />
                ) : (
                  <View style={styles.play}>
                    <Play size={28} color={colors.text} />
                    {m.durationSec !== null && <Text variant="label">{clockLength(m.durationSec)}</Text>}
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </>
      )}

      {c.venues.length > 0 && (
        <Card>
          <Text variant="title">{t('trainsAt')}</Text>
          {c.venues.map((v) => (
            <View key={v.id} style={styles.item}>
              <MapPin size={20} color={colors.accentText} />
              <View style={styles.grow}>
                <Text>{v.name}</Text>
                <Text variant="label">{[v.address, v.city].filter(Boolean).join(', ')}</Text>
                {v.mapUrl && <LinkText label={t('map')} onPress={() => Linking.openURL(v.mapUrl!)} />}
              </View>
            </View>
          ))}
        </Card>
      )}
      {follows.length > 0 && (
        <Card>
          <Text variant="title">{t('follow', { name: firstName })}</Text>
          {follows.map((f) => (
            <View key={f.url} style={styles.item}>
              <LinkIcon size={20} color={colors.text2} />
              <View style={styles.grow}>
                <Text>{f.label}</Text>
                <Text variant="label">{f.sub}</Text>
              </View>
              <LinkText label={t('open')} onPress={() => Linking.openURL(f.url)} />
            </View>
          ))}
        </Card>
      )}
      {c.certifications.length > 0 && (
        <Card>
          <Text variant="title">{t('certs')}</Text>
          {c.certifications.map((cert) => (
            <Text key={cert.id}>{cert.title}</Text>
          ))}
        </Card>
      )}

      <Modal visible={asking} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAsking(false)}>
        <ScrollView
          style={{ backgroundColor: colors.bg }}
          contentContainerStyle={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets>
          <View style={styles.sheetHead}>
            <Text variant="title">{t('formTitle')}</Text>
            <LinkText label={t('close')} onPress={() => setAsking(false)} muted />
          </View>
          <RequestForm
            coach={c}
            onSent={() => {
              setAsking(false);
              setSent(true);
            }}
          />
        </ScrollView>
      </Modal>

      <Modal visible={!!viewing} animationType="fade" transparent onRequestClose={() => setViewing(null)}>
        <Pressable
          style={[styles.viewer, { backgroundColor: colors.viewerBackdrop }]}
          onPress={() => setViewing(null)}
          accessibilityLabel={t('close')}>
          {viewing && <Image source={{ uri: viewing.url }} style={styles.full} contentFit="contain" />}
          {viewing?.caption && <Text style={[styles.caption, { color: colors.onMedia }]}>{viewing.caption}</Text>}
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  clip: { borderRadius: radius.hero },
  hero: { borderRadius: radius.hero, overflow: 'hidden', padding: 18, gap: 16 },
  coverImage: { opacity: 0.4 },
  back: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  // Rounded square, lime initials on navy, as in the prototype.
  face: {
    width: 72,
    height: 72,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  initials: { alignItems: 'center', justifyContent: 'center' },
  initialsText: { fontSize: 26, lineHeight: 30 },
  name: { fontSize: 26, lineHeight: 30 },
  box: { gap: 12 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  action: { flexShrink: 0 },
  notice: { borderWidth: 1, borderRadius: 14, padding: 14 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { borderRadius: 100, paddingHorizontal: 14, paddingVertical: 7 },
  chipRow: { marginHorizontal: -16, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 16 },
  sessionRow: {
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderRadius: radius.row,
    padding: 12,
    alignItems: 'center',
  },
  date: {
    width: 52,
    borderRadius: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  dayNum: { fontSize: 22, lineHeight: 26 },
  grow: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15 },
  buy: { alignItems: 'flex-end', gap: 6 },
  cta: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  empty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.card,
    padding: 24,
    gap: 6,
  },
  center: { textAlign: 'center' },
  mediaHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tile: {
    width: '32%',
    aspectRatio: 1,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: { alignItems: 'center', gap: 4 },
  item: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  sheet: { padding: 20, gap: 16 },
  sheetHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewer: { flex: 1, justifyContent: 'center', padding: 16 },
  full: { width: '100%', height: '80%' },
  caption: { textAlign: 'center', marginTop: 12 },
});
