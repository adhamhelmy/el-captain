import { NextResponse } from 'next/server';
import { assertFound, assertNoConflict, assertValid, protect, type AuthContext } from '@/lib/server/api';
import { deleteBlob } from '@/lib/server/blob';
import { readImage } from '@/lib/server/sport-image';
import { cleanSportName, isValidSportName, sportKey } from '@/lib/shared/coach-rules';
import { toSportDTO } from '@/lib/server/dto';
import { ERROR_CODES } from '@/lib/shared/error-codes';
import { findSport, findSportByKey, updateSport } from '@/prisma/models/sport';

/** Rename (either language), approve, and/or set or remove the sport's image (`imagePath: null`). */
async function edit({ req, user, params: { id } }: AuthContext<{ id: string }>) {
  const sport = await findSport(id);
  assertFound(sport);

  const body = await req.json();
  const data: Parameters<typeof updateSport>[1] = {};

  if (body.nameEn !== undefined) {
    const nameEn = cleanSportName(body.nameEn);
    assertValid(isValidSportName(nameEn), 'Invalid sport name', ERROR_CODES.INVALID_PROFILE);

    const clash = await findSportByKey(sportKey(nameEn));
    assertNoConflict(!clash || clash.id === id, 'Sport exists', ERROR_CODES.SPORT_EXISTS);
    data.nameEn = nameEn;
  }
  if (body.nameAr !== undefined) data.nameAr = cleanSportName(body.nameAr) || null;
  if (body.approve === true) data.status = 'APPROVED';
  if (body.imagePath !== undefined) data.imagePath = await readImage(user.id, body.imagePath);

  const updated = await updateSport(id, data);
  if (data.imagePath !== undefined && sport.imagePath !== data.imagePath) await deleteBlob(sport.imagePath);
  return NextResponse.json(toSportDTO(updated));
}

export const PATCH = protect(edit, ['ADMIN']);
