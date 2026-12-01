import { assertValid } from '@/lib/server/api';
import { blobInfo } from '@/lib/server/blob';
import { ownsUpload, UPLOAD_RULES } from '@/lib/shared/coach-rules';
import { ERROR_CODES } from '@/lib/shared/error-codes';

/** A sport image path from a request body: null removes it; otherwise it must be an uploaded image in the sports folder. 400 invalid_upload otherwise. */
export async function readImage(adminId: string, value: unknown) {
  if (value === null) return null;
  const info = ownsUpload(adminId, 'sportImage', value) ? await blobInfo(value) : null;
  assertValid(!!info && UPLOAD_RULES.sportImage.types.includes(info.contentType), 'Invalid image', ERROR_CODES.INVALID_UPLOAD, {
    fields: ['imagePath'],
  });
  return value as string;
}
