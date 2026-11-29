import { sendSessionCancelled } from '@/lib/email/session-emails';
import { deleteBlob } from '@/lib/server/blob';
import { toSessionDTO } from '@/lib/server/dto';
import { refundBookings } from '@/lib/server/payments/checkout';
import { cancelMemberBookings, closeRequests, scrubAccount, upcomingCoachSessionIds } from '@/prisma/models/account';
import { cancelSession, findSession } from '@/prisma/models/session';

/** Cancels a coach's session like the coach would: every member is refunded and emailed. */
async function cancelCoachSession(id: string) {
  const cancelled = await cancelSession(id, 'COACH', null);
  if (!cancelled) return;
  await refundBookings(cancelled.bookingIds);
  const session = await findSession(id);
  if (session) await sendSessionCancelled(cancelled.members, toSessionDTO(session), null);
}

/**
 * Deletes the account: cancels what's still to come (refunding members), closes pending requests,
 * then wipes the personal details and stored files. Each step can run again, so a failure part way is retried by deleting again.
 * The caller checks hasSessionSoon first.
 */
export async function deleteAccount(userId: string, now = new Date()) {
  await refundBookings(await cancelMemberBookings(userId, now));
  for (const id of await upcomingCoachSessionIds(userId, now)) await cancelCoachSession(id);
  await closeRequests(userId, now);
  const files = await scrubAccount(userId, now);
  await Promise.all(files.map((f) => deleteBlob(f)));
}
