/**
 * The two accounts App Store and Google Play reviewers sign in with: a member and an approved coach
 * who has open sessions, a free one and paid ones, for the next few weeks. Run again before each submission
 * to top the sessions up. The password comes from REVIEW_PASSWORD and is never stored in the repo (it's public).
 *
 * Run: REVIEW_PASSWORD=... npx tsx prisma/seed-review.ts
 */
import bcrypt from 'bcryptjs';
import { prisma } from './client';

export const REVIEW_MEMBER = 'appreview.member@el-captain.app';
export const REVIEW_COACH = 'appreview.coach@el-captain.app';
const DAY = 86_400_000;
/** Enough to outlast a review, even a slow one. */
const OPEN_SESSIONS = 16;

/** A Cairo wall-clock time `days` from today (Cairo is UTC+2 in winter, +3 in summer; an hour's drift is fine here). */
function cairo(days: number, hour: number) {
  const d = new Date(Date.now() + days * DAY);
  d.setUTCHours(hour - 2, 0, 0, 0);
  return d;
}

async function upsertAccounts(passwordHash: string) {
  const [yoga, circuit] = await Promise.all(['yoga', 'circuit'].map((key) => prisma.sport.findUniqueOrThrow({ where: { key } })));
  const member = await prisma.user.upsert({
    where: { email: REVIEW_MEMBER },
    update: { passwordHash },
    create: { email: REVIEW_MEMBER, name: 'App Review', passwordHash, emailVerified: new Date(), role: 'USER' },
  });
  const coach = await prisma.user.upsert({
    where: { email: REVIEW_COACH },
    update: { passwordHash },
    create: {
      email: REVIEW_COACH,
      name: 'Captain Demo',
      passwordHash,
      emailVerified: new Date(),
      role: 'COACH',
      coachProfile: {
        create: {
          status: 'ACTIVE',
          submittedAt: new Date(),
          bio: 'Demo coach for app review. Yoga and circuit training for every level.',
          city: 'Zamalek, Cairo',
          languages: ['en', 'ar'],
          privatePrice: 400,
          privateDuration: 60,
          sports: { create: [{ sportId: yoga.id }, { sportId: circuit.id }] },
        },
      },
      venues: { create: { name: 'Demo Studio', address: '26 July St', city: 'Cairo' } },
    },
  });
  return { member, coach, yoga, circuit };
}

async function topUpSessions(coachId: string, yogaId: string, circuitId: string) {
  const venue = await prisma.venue.findFirstOrThrow({ where: { coachId, archivedAt: null } });
  const last = await prisma.session.findFirst({ where: { coachId, status: 'SCHEDULED' }, orderBy: { startsAt: 'desc' } });
  const open = await prisma.session.count({ where: { coachId, status: 'SCHEDULED', startsAt: { gt: new Date() } } });
  const kinds = [
    { title: 'Morning Yoga', sportId: yogaId, hour: 8, price: 0 },
    { title: 'Evening Circuit', sportId: circuitId, hour: 19, price: 200 },
  ];
  // Start the day after the last one, so running again never doubles a day up.
  const firstDay = last && last.startsAt > new Date() ? Math.ceil((last.startsAt.getTime() - Date.now()) / DAY) + 1 : 1;
  for (let i = 0; i < OPEN_SESSIONS - open; i++) {
    const k = kinds[i % kinds.length];
    await prisma.session.create({
      data: {
        coachId,
        sportId: k.sportId,
        venueId: venue.id,
        type: 'GROUP',
        level: 'ALL_LEVELS',
        title: k.title,
        description: 'A demo session for app review.',
        startsAt: cairo(firstDay + i, k.hour),
        durationMin: 60,
        price: k.price,
        capacity: 20,
      },
    });
  }
  return Math.max(0, OPEN_SESSIONS - open);
}

async function main() {
  const password = process.env.REVIEW_PASSWORD;
  if (!password || password.length < 10) throw new Error('Set REVIEW_PASSWORD (10+ characters).');
  const { coach, yoga, circuit } = await upsertAccounts(await bcrypt.hash(password, 10));
  const added = await topUpSessions(coach.id, yoga.id, circuit.id);
  console.log(`Review accounts ready: ${REVIEW_MEMBER}, ${REVIEW_COACH}. Sessions added: ${added}.`);
}

void main().finally(() => prisma.$disconnect());
