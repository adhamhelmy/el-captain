import { beforeEach, describe, expect, it, vi } from 'vitest';

const model = () => ({ findMany: vi.fn(async () => []), findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn(), deleteMany: vi.fn(), create: vi.fn(), count: vi.fn() });
const db = vi.hoisted(() => ({}) as Record<string, ReturnType<typeof model>>);
vi.mock('../client', () => ({ prisma: new Proxy(db, { get: (t, k: string) => (k === '$transaction' ? (fn: (x: unknown) => unknown) => fn(db) : t[k]) }) }));

import { cancelMemberBookings, closeRequests, DELETED_NAME, hasSessionSoon, scrubAccount, upcomingCoachSessionIds } from './account';

const now = new Date('2026-11-29T10:00:00Z');
const MODELS = ['booking', 'session', 'privateRequest', 'user', 'authToken', 'favouriteSport', 'clientProfile', 'venue', 'coachProfile', 'coachLink', 'certification', 'coachMedia', 'coachSport', 'coachStatusEvent'];

beforeEach(() => {
  for (const m of MODELS) db[m] = model();
});

describe('hasSessionSoon', () => {
  it('looks for a confirmed booking in the next 2 hours, as member or coach', async () => {
    db.booking.count.mockResolvedValue(1);
    expect(await hasSessionSoon('u1', now)).toBe(true);
    const where = db.booking.count.mock.calls[0][0].where;
    expect(where.status).toBe('CONFIRMED');
    expect(where.session.startsAt).toEqual({ gt: now, lte: new Date('2026-11-29T12:00:00Z') });
    expect(where.OR).toEqual([{ memberId: 'u1' }, { session: { coachId: 'u1' } }]);
  });

  it('is false with none', async () => {
    db.booking.count.mockResolvedValue(0);
    expect(await hasSessionSoon('u1', now)).toBe(false);
  });
});

describe('cancelMemberBookings', () => {
  it('cancels upcoming bookings and the private sessions made for the member', async () => {
    db.booking.findMany.mockResolvedValue([
      { id: 'b1', sessionId: 's1', session: { type: 'GROUP' } },
      { id: 'b2', sessionId: 's2', session: { type: 'PRIVATE' } },
    ] as never);
    expect(await cancelMemberBookings('u1', now)).toEqual(['b1', 'b2']);
    expect(db.booking.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['b1', 'b2'] } },
      data: { status: 'CANCELLED', cancelledAt: now, cancelledBy: 'MEMBER', holdUntil: null },
    });
    expect(db.session.updateMany).toHaveBeenCalledWith({ where: { id: { in: ['s2'] } }, data: { status: 'CANCELLED', cancelledAt: now } });
  });

  it('does nothing without bookings', async () => {
    expect(await cancelMemberBookings('u1', now)).toEqual([]);
    expect(db.booking.updateMany).not.toHaveBeenCalled();
  });
});

describe('upcomingCoachSessionIds', () => {
  it('lists scheduled sessions still to come', async () => {
    db.session.findMany.mockResolvedValue([{ id: 's1' }] as never);
    expect(await upcomingCoachSessionIds('k1', now)).toEqual(['s1']);
  });
});

describe('closeRequests', () => {
  it('withdraws sent requests and turns down received ones', async () => {
    await closeRequests('u1', now);
    expect(db.privateRequest.updateMany).toHaveBeenCalledWith({ where: { memberId: 'u1', status: 'PENDING' }, data: { status: 'CANCELLED', respondedAt: now } });
    expect(db.privateRequest.updateMany).toHaveBeenCalledWith({ where: { coachId: 'u1', status: 'PENDING' }, data: { status: 'REJECTED', respondedAt: now } });
  });
});

describe('scrubAccount', () => {
  it('wipes a member and signs out every device', async () => {
    db.coachProfile.findUnique.mockResolvedValue(null);
    expect(await scrubAccount('u1', now)).toEqual([]);
    const data = db.user.update.mock.calls[0][0].data;
    expect(data).toMatchObject({ email: 'deleted-u1@deleted.invalid', name: DELETED_NAME, phone: null, birthDate: null, passwordChangedAt: now, deletedAt: now });
    expect(data.passwordHash).not.toBe('');
    expect(db.authToken.deleteMany).toHaveBeenCalled();
    expect(db.favouriteSport.deleteMany).toHaveBeenCalled();
    expect(db.coachProfile.update).not.toHaveBeenCalled();
  });

  it('empties a coach profile, hides it, and returns its files', async () => {
    db.coachProfile.findUnique.mockResolvedValue({
      id: 'cp1',
      status: 'ACTIVE',
      photoPath: 'p.jpg',
      coverPath: null,
      certifications: [{ filePath: 'c.pdf' }],
      media: [{ filePath: 'm.jpg' }],
    } as never);
    db.session.findMany.mockResolvedValue([{ coverPath: 'm.jpg' }] as never);
    expect(await scrubAccount('k1', now)).toEqual(['p.jpg', 'c.pdf', 'm.jpg']);
    expect(db.coachProfile.update.mock.calls[0][0].data).toMatchObject({ status: 'SUSPENDED', bio: null, photoPath: null });
    expect(db.coachStatusEvent.create).toHaveBeenCalledWith({ data: { coachProfileId: 'cp1', from: 'ACTIVE', to: 'SUSPENDED', actorId: 'k1', reason: 'Account deleted' } });
    expect(db.venue.updateMany).toHaveBeenCalledWith({ where: { coachId: 'k1', archivedAt: null }, data: { archivedAt: now } });
  });
});
