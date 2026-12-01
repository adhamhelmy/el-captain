import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/server/auth', () => ({ authOptions: {} }));
vi.mock('@/prisma/models/sport', () => ({ findSport: vi.fn(), findSportByKey: vi.fn(), updateSport: vi.fn() }));
vi.mock('@/lib/server/blob', () => ({ blobInfo: vi.fn(), deleteBlob: vi.fn(), blobUrlOrNull: (p: string | null) => p }));

import { PATCH } from './route';
import { findSport, findSportByKey, updateSport } from '@/prisma/models/sport';
import { blobInfo, deleteBlob } from '@/lib/server/blob';
import { call, signInAs } from '@/test/api';

const params = { id: 's9' };
const padel = { id: 's9', nameEn: 'Paddel', nameAr: null, key: 'paddel', status: 'PENDING', imagePath: 'sports/old.jpg' };

beforeEach(() => {
  vi.clearAllMocks();
  signInAs('a1', 'ADMIN');
  vi.mocked(findSport).mockResolvedValue(padel as any);
  vi.mocked(updateSport).mockResolvedValue({ ...padel, nameEn: 'Padel', status: 'APPROVED' } as any);
});

describe('PATCH /api/admin/sports/[id]', () => {
  it('renames, adds the Arabic name and approves', async () => {
    vi.mocked(findSportByKey).mockResolvedValue(null);
    const res = await call(PATCH, { params, body: { nameEn: ' Padel ', nameAr: 'بادل', approve: true } });
    expect(res.status).toBe(200);
    expect(updateSport).toHaveBeenCalledWith('s9', { nameEn: 'Padel', nameAr: 'بادل', status: 'APPROVED' });
  });

  it('refuses a rename onto another sport’s name', async () => {
    vi.mocked(findSportByKey).mockResolvedValue({ id: 's1', key: 'yoga' } as any);
    const res = await call(PATCH, { params, body: { nameEn: 'YOGA' } });
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe('sport_exists');
  });

  it('allows changing only the case of its own name', async () => {
    vi.mocked(findSportByKey).mockResolvedValue(padel as any);
    expect((await call(PATCH, { params, body: { nameEn: 'PADDEL' } })).status).toBe(200);
  });

  it('returns 404 for an unknown sport', async () => {
    vi.mocked(findSport).mockResolvedValue(null);
    expect((await call(PATCH, { params, body: { approve: true } })).status).toBe(404);
  });

  it('sets a new image and deletes the one it replaces', async () => {
    vi.mocked(blobInfo).mockResolvedValue({ contentType: 'image/png', size: 10 });
    const res = await call(PATCH, { params, body: { imagePath: 'sports/new.png' } });
    expect(res.status).toBe(200);
    expect(updateSport).toHaveBeenCalledWith('s9', { imagePath: 'sports/new.png' });
    expect(deleteBlob).toHaveBeenCalledWith('sports/old.jpg');
  });

  it('removes the image with null', async () => {
    expect((await call(PATCH, { params, body: { imagePath: null } })).status).toBe(200);
    expect(updateSport).toHaveBeenCalledWith('s9', { imagePath: null });
    expect(deleteBlob).toHaveBeenCalledWith('sports/old.jpg');
  });

  it.each([['coaches/a1/photo/x.jpg'], ['sports/../x.jpg'], [42]])('refuses %j as an image', async (imagePath) => {
    vi.mocked(blobInfo).mockResolvedValue({ contentType: 'image/png', size: 10 });
    const res = await call(PATCH, { params, body: { imagePath } });
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe('invalid_upload');
    expect(updateSport).not.toHaveBeenCalled();
  });

  it('refuses an upload that is missing or not an image', async () => {
    vi.mocked(blobInfo).mockResolvedValue(null);
    expect((await call(PATCH, { params, body: { imagePath: 'sports/gone.jpg' } })).status).toBe(400);
    vi.mocked(blobInfo).mockResolvedValue({ contentType: 'application/pdf', size: 10 });
    expect((await call(PATCH, { params, body: { imagePath: 'sports/doc.pdf' } })).status).toBe(400);
  });

  it('leaves the image alone on a rename', async () => {
    vi.mocked(findSportByKey).mockResolvedValue(null);
    await call(PATCH, { params, body: { nameEn: 'Padel' } });
    expect(deleteBlob).not.toHaveBeenCalled();
  });
});
