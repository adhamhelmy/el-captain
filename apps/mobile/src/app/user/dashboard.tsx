import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';
import { load, peek } from '@/api/cache';
import { PATHS } from '@/api/paths';
import type { Member, MemberCoach, Session } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { openPage } from '@/nav/open';
import { DASHBOARD_STATS } from '@/nav/tabs';
import { useSessionLabels } from '@/sessions/labels';
import { pickedForYou } from '@/sessions/picked';
import { SessionCard } from '@/sessions/SessionCard';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, shadowHero } from '@/theme/tokens';
import { Empty } from '@/ui/Empty';
import { HeroPanel } from '@/ui/Gradient';
import { Screen } from '@/ui/Screen';
import { SectionHead } from '@/ui/SectionHead';
import { Bone, CardSkeleton, FadeIn, Loading, StatsSkeleton } from '@/ui/Skeleton';
import { Stats } from '@/ui/Stats';
import { Text } from '@/ui/Text';

/** Bookings listed under the next-session card; the rest are on My sessions (as the web's). */
const MORE_SHOWN = 6;
const isolate = (s: string) => `⁨${s}⁩`;
const list = <T,>(path: string) => load<T[]>(path).catch(() => [] as T[]);

/** Picks from what the last visit (or sign-in) already loaded, so the section opens filled in. */
function cachedPicks() {
  const [open, mine, me] = [peek<Session[]>(PATHS.openSessions), peek<Session[]>(PATHS.myUpcoming), peek<Member>(PATHS.me)];
  return open && mine ? pickedForYou(open, mine, me?.sports.map((s) => s.id) ?? []) : null;
}

/** The web's /user/dashboard. Reloads whenever the tab comes back into view, so a booking made elsewhere shows. */
export default function Dashboard() {
  const t = useTranslations('userDashboard');
  const l = useSessionLabels();
  const { colors } = useTheme();
  const { user } = useAuth();
  const [upcoming, setUpcoming] = useState(() => peek<Session[]>(PATHS.myUpcoming) ?? null);
  const [completed, setCompleted] = useState(() => peek<Session[]>(PATHS.myPast)?.length ?? null);
  const [coaches, setCoaches] = useState(() => peek<MemberCoach[]>(PATHS.myCoaches)?.length ?? null);
  const [picked, setPicked] = useState(cachedPicks);

  useFocusEffect(
    useCallback(() => {
      let stale = false;
      void list<Session>(PATHS.myPast).then((r) => !stale && setCompleted(r.length));
      void list<MemberCoach>(PATHS.myCoaches).then((r) => !stale && setCoaches(r.length));
      void Promise.all([list<Session>(PATHS.myUpcoming), load<Member>(PATHS.me).catch(() => null), list<Session>(PATHS.openSessions)]).then(([mine, me, open]) => {
        if (stale) return;
        setUpcoming(mine);
        setPicked(pickedForYou(open, mine, me?.sports.map((s) => s.id) ?? []));
      });
      return () => {
        stale = true;
      };
    }, []),
  );

  const [next, ...later] = upcoming ?? [];
  const toExplore = () => router.push('/user/explore');

  return (
    <Screen>
      <Text variant="label">{t('welcome')}</Text>
      <Text variant="display">{t('title', { name: isolate((user?.name ?? '').split(' ')[0]) })}</Text>
      {upcoming === null && <Bone height={150} round={radius.hero} />}
      {next && (
        <FadeIn>
          <Pressable accessibilityRole="link" onPress={() => openPage(`/session/${next.id}`)} style={[styles.nextShadow, shadowHero]}>
            <HeroPanel style={styles.next}>
              <Text variant="eyebrow" style={{ color: colors.accent }}>
                {t('nextSession')}
              </Text>
              <Text variant="display" style={[styles.nextTitle, { color: colors.onHero }]}>
                {l.title(next)}
              </Text>
              <Text style={{ color: colors.onHero2 }}>
                {next.coach.name} · {l.when(next.startsAt)}
              </Text>
              <View style={[styles.viewDetails, { backgroundColor: colors.accent }]}>
                <Text weight="extrabold" style={[styles.viewDetailsText, { color: colors.onAccent }]}>
                  {t('viewDetails')}
                </Text>
              </View>
            </HeroPanel>
          </Pressable>
        </FadeIn>
      )}
      {upcoming === null || completed === null || coaches === null ? (
        <StatsSkeleton />
      ) : (
        <FadeIn>
          <Stats
            oneLineLabels
            items={DASHBOARD_STATS.map(({ key }) => [{ upcoming: upcoming.length, completed, coaches }[key], t(`stats.${key}`)])}
            links={DASHBOARD_STATS.map(({ href }) => () => router.navigate(href as Href))}
          />
        </FadeIn>
      )}
      {upcoming && (upcoming.length === 0 || later.length > 0) && (
        <>
          <SectionHead title={t('comingUp')} link={t('mySessions')} onPress={() => router.navigate('/user/sessions')} />
          <FadeIn>
            {later.slice(0, MORE_SHOWN).map((s) => (
              <SessionCard key={s.id} s={s} />
            ))}
            {upcoming.length === 0 && <Empty text={(link) => t.rich('noUpcoming', { link })} link={toExplore} />}
          </FadeIn>
        </>
      )}
      <SectionHead title={t('picked')} link={t('exploreAll')} onPress={toExplore} />
      {picked === null ? (
        <Loading>
          <CardSkeleton />
          <CardSkeleton />
        </Loading>
      ) : (
        <FadeIn>
          {picked.map((s) => (
            <SessionCard key={s.id} s={s} />
          ))}
        </FadeIn>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  nextShadow: { borderRadius: radius.hero },
  next: { borderRadius: radius.hero, padding: 22, gap: 6 },
  nextTitle: { fontSize: 24, lineHeight: 28 },
  viewDetails: { alignSelf: 'flex-start', borderRadius: 100, paddingHorizontal: 18, paddingVertical: 10, marginTop: 10 },
  viewDetailsText: { fontSize: 14, lineHeight: 18 },
});
