'use client';
import { useTranslations } from 'next-intl';
import { MyCoachesList } from '@/components/MyCoaches';

export default function MyCoachesPage() {
  const t = useTranslations('userCoaches');
  return (
    <div className='page'>
      <div className='title'>{t('mineTitle')}</div>
      <div className='sub'>{t('mineSub')}</div>
      <MyCoachesList />
    </div>
  );
}
