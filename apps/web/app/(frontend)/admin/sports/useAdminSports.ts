'use client';
import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { adminListSports, type AdminSport } from '@/lib/client/coach-api';

const KNOWN_ERRORS = ['sport_exists', 'invalid_profile'] as const;

/** The admin's sports, pending first (the API's order), and `reload` to fetch them again after a change. */
export function useAdminSports() {
  const [list, setList] = useState<AdminSport[] | null>(null);
  const reload = useCallback(async () => {
    const r = await adminListSports();
    if (r.ok) setList(r.data);
  }, []);
  useEffect(() => {
    void adminListSports().then((r) => r.ok && setList(r.data));
  }, []);
  return { list, reload };
}

/** The message for an error code from the sports API or an image upload. */
export function useSportError() {
  const te = useTranslations('errors');
  const t = useTranslations('adminSports');
  return useCallback(
    (code?: string) => (code === 'invalid_upload' ? t('invalid_image') : te(KNOWN_ERRORS.find((k) => k === code) ?? 'generic')),
    [t, te],
  );
}
