import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';
import type { Session } from '@/api/types';
import { openPage } from '@/nav/open';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, shadow } from '@/theme/tokens';
import { Banner } from '@/ui/Gradient';
import { Tag, typeTagKind } from '@/ui/Tag';
import { Text } from '@/ui/Text';
import { useSessionLabels } from './labels';

/** The picture behind a session's banner: its own cover, else its sport's image, else none (the plain navy banner). */
export const bannerImage = (s: Pick<Session, 'coverUrl' | 'sport'>) => s.coverUrl ?? s.sport.imageUrl ?? null;

/** The web's SessionCard: cover (or the sport's image) or navy banner with sport and type (or Booked), then title, coach · place, start and price. */
export function SessionCard({ s, booked = false }: Readonly<{ s: Session; booked?: boolean }>) {
  const { colors } = useTheme();
  const l = useSessionLabels();
  const td = useTranslations('data');
  const tst = useTranslations('status');
  const image = bannerImage(s);
  return (
    <Pressable
      accessibilityRole='link'
      onPress={() => openPage(`/session/${s.id}`)}
      style={[styles.card, shadow, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.head}>
        {image ? (
          <>
            <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit='cover' />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.mediaScrim }]} />
          </>
        ) : (
          <Banner />
        )}
        {/* The type tag sits top-end in a white pill so its colours stay readable on navy. */}
        <View style={[styles.tag, { backgroundColor: colors.surface }]}>
          {booked ? (
            <Tag kind='solid' label={tst('booked')} />
          ) : (
            <Tag kind={typeTagKind(s.type)} label={td(s.type === 'PRIVATE' ? 'type.private' : 'type.group')} />
          )}
        </View>
        <Text variant='title' style={[styles.cat, { color: colors.onHero }]}>
          {l.sport(s.sport)}
        </Text>
      </View>
      <View style={styles.body}>
        <Text weight='bold' style={styles.title}>
          {l.title(s)}
        </Text>
        <Text variant='label'>
          {s.coach.name} · {s.venue.name}
        </Text>
        <View style={[styles.foot, { borderTopColor: colors.borderSoft }]}>
          <Text variant='label'>{l.when(s.startsAt)}</Text>
          <Text variant='label' style={{ color: colors.text }}>
            {l.price(s.price)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.card },
  head: {
    height: 112,
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 16,
    overflow: 'hidden',
    borderTopLeftRadius: radius.card - 1,
    borderTopRightRadius: radius.card - 1,
  },
  tag: { alignSelf: 'flex-end', borderRadius: 100 },
  cat: { fontSize: 22, lineHeight: 26, alignSelf: 'flex-start' },
  body: { padding: 18, gap: 6 },
  title: { fontSize: 17 },
  foot: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, paddingTop: 12, marginTop: 6 },
});
