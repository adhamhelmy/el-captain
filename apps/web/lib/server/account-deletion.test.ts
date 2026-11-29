import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/email/session-emails', () => ({ sendSessionCancelled: vi.fn() }));
vi.mock('@/lib/server/blob', () => ({ deleteBlob: vi.fn(), blobUrlOrNull: (p: string | null) => p }));
vi.mock('@/lib/server/payments/checkout', () => ({ refundBookings: vi.fn() }));
vi.mock('@/prisma/models/account', () => ({
  cancelMemberBookings: vi.fn(async () => ['b1']),
  upcomingCoachSessionIds: vi.fn(async () => ['s1', 's2']),
  closeRequests: vi.fn(),
  scrubAccount: vi.fn(async () => ['p.jpg']),
}));
vi.mock('@/prisma/models/session', () => ({ cancelSession: vi.fn(), findSession: vi.fn() }));

import { deleteAccount } from './account-deletion';
import { sendSessionCancelled } from '@/lib/email/session-emails';
import { deleteBlob } from '@/lib/server/blob';
import { refundBookings } from '@/lib/server/payments/checkout';
import { closeRequests, scrubAccount } from '@/prisma/models/account';
import { cancelSession, findSession } from '@/prisma/models/session';
import { sessionRow } from '@/test/sessions';

const now = new Date('2026-11-29T10:00:00Z');
const members = [{ id: 'u2', email: 'm@x.com', locale: null }];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(cancelSession).mockImplementation(async (id) => (id === 's1' ? { members, bookingIds: ['b9'] } : null));
  vi.mocked(findSession).mockResolvedValue(sessionRow() as never);
});

describe('deleteAccount', () => {
  it('refunds the member, cancels the coach sessions, then wipes the account and its files', async () => {
    await deleteAccount('k1', now);
    expect(refundBookings).toHaveBeenCalledWith(['b1']);
    expect(cancelSession).toHaveBeenCalledWith('s1', 'COACH', null);
    expect(cancelSession).toHaveBeenCalledWith('s2', 'COACH', null);
    expect(refundBookings).toHaveBeenCalledWith(['b9']);
    expect(sendSessionCancelled).toHaveBeenCalledTimes(1);
    expect(sendSessionCancelled).toHaveBeenCalledWith(members, expect.objectContaining({ id: expect.any(String) }), null);
    expect(closeRequests).toHaveBeenCalledWith('k1', now);
    expect(scrubAccount).toHaveBeenCalledWith('k1', now);
    expect(deleteBlob).toHaveBeenCalledWith('p.jpg');
  });
});
