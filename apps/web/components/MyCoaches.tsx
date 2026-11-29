'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { exploreLink } from '@/components/rich';
import { CoachCard, initialsOf } from '@/components/ui';
import { myCoaches } from '@/lib/client/insights-api';
import type { MemberCoachDTO } from '@/lib/server/dto';

/** Coaches the member has trained with: on My coaches, and the Coaches tab of My sessions. */
export function MyCoachesList() {
  const t = useTranslations('userCoaches');
  const [list, setList] = useState<MemberCoachDTO[] | null>(null);
  useEffect(() => {
    myCoaches()
      .then((r) => setList(r.ok ? r.data : []))
      .catch(() => setList([]));
  }, []);
  return (
    <>
      <div className='grid-cards'>
        {list?.map((c) => (
          <CoachCard
            key={c.id}
            href={`/user/coaches/${c.id}`}
            name={c.name}
            initials={initialsOf(c.name)}
            photoUrl={c.photoUrl}
            sub={c.city && <bdi>{c.city}</bdi>}
            meta={t('together', { count: c.count })}
          />
        ))}
      </div>
      {list?.length === 0 && <div className='empty'>{t.rich('none', { link: exploreLink })}</div>}
    </>
  );
}
