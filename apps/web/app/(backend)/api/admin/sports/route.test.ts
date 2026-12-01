import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/server/auth', () => ({ authOptions: {} }));
vi.mock('@/prisma/models/sport', () => ({ listSportsForAdmin: vi.fn(), findSportByKey: vi.fn(), createSport: vi.fn() }));
vi.mock('@/lib/server/blob', () => ({ blobInfo: vi.fn(), blobUrlOrNull: (p?: string | null) => p ?? null }));

import { GET, POST } from './route';
import { createSport, findSportByKey, listSportsForAdmin } from '@/prisma/models/sport';
import { blobInfo } from '@/lib/server/blob';
import { call, signInAs } from '@/test/api';

beforeEach(() => {
  vi.clearAllMocks();
  signInAs('a1', 'ADMIN');
});

describe('/api/admin/sports', () => {
  it('lists with coach counts', async () => {
    vi.mocked(listSportsForAdmin).mockResolvedValue([{ id: 's1', nameEn: 'Yoga', nameAr: null, status: 'APPROVED', _count: { coaches: 3 } }] as any);
    expect(await (await call(GET)).json()).toEqual([{ id: 's1', nameEn: 'Yoga', nameAr: null, status: 'APPROVED', imageUrl: null, coachCount: 3 }]);
  });

  it('creates an approved sport', async () => {
    vi.mocked(findSportByKey).mockResolvedValue(null);
    vi.mocked(createSport).mockResolvedValue({ id: 's2', nameEn: 'Padel', nameAr: 'بادل', status: 'APPROVED' } as any);
    expect((await call(POST, { body: { nameEn: 'Padel', nameAr: 'بادل' } })).status).toBe(201);
    expect(createSport).toHaveBeenCalledWith({ nameEn: 'Padel', nameAr: 'بادل', imagePath: null, status: 'APPROVED' });
  });

  it('creates it with an uploaded image, and refuses one outside the sports folder', async () => {
    vi.mocked(findSportByKey).mockResolvedValue(null);
    vi.mocked(blobInfo).mockResolvedValue({ contentType: 'image/webp', size: 10 });
    vi.mocked(createSport).mockResolvedValue({ id: 's2', nameEn: 'Padel', nameAr: null, status: 'APPROVED', imagePath: 'sports/p.webp' } as any);
    expect((await call(POST, { body: { nameEn: 'Padel', imagePath: 'sports/p.webp' } })).status).toBe(201);
    expect(createSport).toHaveBeenCalledWith({ nameEn: 'Padel', nameAr: null, imagePath: 'sports/p.webp', status: 'APPROVED' });
    expect((await call(POST, { body: { nameEn: 'Padel', imagePath: 'coaches/k1/photo/p.webp' } })).status).toBe(400);
  });

  it('refuses a duplicate', async () => {
    vi.mocked(findSportByKey).mockResolvedValue({ id: 's1' } as any);
    expect((await call(POST, { body: { nameEn: 'yoga' } })).status).toBe(409);
  });

  it('is admin only', async () => {
    signInAs('k1', 'COACH');
    expect((await call(GET)).status).toBe(403);
  });
});
