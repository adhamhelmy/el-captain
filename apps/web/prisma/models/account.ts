import { randomUUID } from 'node:crypto';
import { CANCEL_CUTOFF_MS } from '@/lib/shared/session-rules';
import { prisma } from '../client';

/** What a deleted account is called wherever it still shows, e.g. on a coach's past attendee lists. */
export const DELETED_NAME = 'Deleted user';

const ACTIVE = ['CONFIRMED', 'PENDING_PAYMENT'] as const;

/**
 * True when the user has a confirmed session in the next 2 hours, as a member or as its coach.
 * Deleting then would cancel it too late for the other side, so the account waits until it's over.
 */
export async function hasSessionSoon(userId: string, now = new Date()) {
  const startsAt = { gt: now, lte: new Date(now.getTime() + CANCEL_CUTOFF_MS) };
  const count = await prisma.booking.count({
    where: {
      status: 'CONFIRMED',
      session: { status: 'SCHEDULED', startsAt },
      OR: [{ memberId: userId }, { session: { coachId: userId } }],
    },
  });
  return count > 0;
}

/**
 * Cancels the member's bookings on sessions still to come, and the private sessions made for them.
 * Returns the booking ids, so what was paid can be refunded.
 */
export function cancelMemberBookings(memberId: string, now = new Date()) {
  return prisma.$transaction(async (tx) => {
    const where = { memberId, status: { in: [...ACTIVE] }, session: { status: 'SCHEDULED' as const, startsAt: { gt: now } } };
    const bookings = await tx.booking.findMany({ where, select: { id: true, sessionId: true, session: { select: { type: true } } } });
    if (bookings.length === 0) return [];
    await tx.booking.updateMany({
      where: { id: { in: bookings.map((b) => b.id) } },
      data: { status: 'CANCELLED', cancelledAt: now, cancelledBy: 'MEMBER', holdUntil: null },
    });
    const privates = bookings.filter((b) => b.session.type === 'PRIVATE').map((b) => b.sessionId);
    if (privates.length > 0) {
      await tx.session.updateMany({ where: { id: { in: privates } }, data: { status: 'CANCELLED', cancelledAt: now } });
    }
    return bookings.map((b) => b.id);
  });
}

/** The coach's sessions still to come, which deleting the account cancels. */
export async function upcomingCoachSessionIds(coachId: string, now = new Date()) {
  const rows = await prisma.session.findMany({ where: { coachId, status: 'SCHEDULED', startsAt: { gt: now } }, select: { id: true } });
  return rows.map((r) => r.id);
}

/** Withdraws the requests the user sent and turns down the ones sent to them, while still pending. */
export async function closeRequests(userId: string, now = new Date()) {
  await prisma.privateRequest.updateMany({ where: { memberId: userId, status: 'PENDING' }, data: { status: 'CANCELLED', respondedAt: now } });
  await prisma.privateRequest.updateMany({ where: { coachId: userId, status: 'PENDING' }, data: { status: 'REJECTED', respondedAt: now } });
}

/**
 * Wipes the user's personal details and everything on their coach or studio profile. The row stays, with its
 * bookings, sessions and payments, because those records belong to the other people in them too.
 * The new email and password can't sign in, and signing out every device is done by marking the password changed.
 * Returns the stored files to remove.
 */
export function scrubAccount(userId: string, now = new Date()) {
  return prisma.$transaction(async (tx) => {
    const profile = await tx.coachProfile.findUnique({
      where: { userId },
      select: { id: true, status: true, photoPath: true, coverPath: true, certifications: { select: { filePath: true } }, media: { select: { filePath: true } } },
    });
    const covers = await tx.session.findMany({ where: { coachId: userId, coverPath: { not: null } }, select: { coverPath: true } });

    await tx.user.update({
      where: { id: userId },
      data: {
        email: `deleted-${userId}@deleted.invalid`,
        passwordHash: randomUUID(),
        name: DELETED_NAME,
        phone: null,
        birthDate: null,
        gender: null,
        locale: null,
        emailVerified: null,
        passwordChangedAt: now,
        deletedAt: now,
      },
    });
    await tx.authToken.deleteMany({ where: { userId } });
    await tx.favouriteSport.deleteMany({ where: { userId } });
    await tx.clientProfile.deleteMany({ where: { userId } });
    await tx.venue.updateMany({ where: { coachId: userId, archivedAt: null }, data: { archivedAt: now } });
    await tx.session.updateMany({ where: { coachId: userId, coverPath: { not: null } }, data: { coverPath: null } });

    if (profile) {
      const id = profile.id;
      await tx.coachLink.deleteMany({ where: { coachProfileId: id } });
      await tx.certification.deleteMany({ where: { coachProfileId: id } });
      await tx.coachMedia.deleteMany({ where: { coachProfileId: id } });
      await tx.coachSport.deleteMany({ where: { coachProfileId: id } });
      await tx.coachProfile.update({
        where: { id },
        data: {
          status: 'SUSPENDED',
          bio: null,
          city: null,
          photoPath: null,
          coverPath: null,
          instagram: null,
          tiktok: null,
          phone: null,
          locale: null,
          privatePrice: null,
          privateDuration: null,
          languages: [],
        },
      });
      await tx.coachStatusEvent.create({ data: { coachProfileId: id, from: profile.status, to: 'SUSPENDED', actorId: userId, reason: 'Account deleted' } });
    }

    const files = [
      profile?.photoPath,
      profile?.coverPath,
      ...(profile?.certifications.map((c) => c.filePath) ?? []),
      ...(profile?.media.map((m) => m.filePath) ?? []),
      ...covers.map((c) => c.coverPath),
    ];
    return [...new Set(files.filter((f): f is string => !!f))];
  });
}
