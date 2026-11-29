'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import styles from './ui.module.css';

/**
 * A round back arrow, as in phone apps: goes back to the page you came from, or to `href` when you landed here directly.
 * `label` names it for screen readers. The arrow points to the start side, so it flips in Arabic.
 */
export function Back({ href, label }: Readonly<{ href: string; label: string }>) {
  const router = useRouter();
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className={`plain ${styles.back}`}
      onClick={(e) => {
        if (globalThis.history.length <= 1) return;
        e.preventDefault();
        router.back();
      }}
    >
      <ArrowLeft size={20} aria-hidden className={styles.backIcon} />
    </Link>
  );
}
