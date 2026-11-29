import { getLocale } from 'next-intl/server';
import { appLocale, isAppLocale } from '@/i18n/locale';
import { MESSAGES } from '@/i18n/messages';
import styles from './LegalPage.module.css';

export type LegalDoc = 'privacy' | 'terms' | 'refunds';
type Props = Readonly<{ params: Promise<unknown>; searchParams: Promise<{ lang?: string }> }>;

/** The page's language: ?lang= when the app opens it (the in-app browser has no locale cookie), else the site's. */
async function legalOf(searchParams: Props['searchParams']) {
  const { lang } = await searchParams;
  const locale = isAppLocale(lang) ? lang : appLocale(await getLocale());
  return { locale, legal: MESSAGES[locale].legal };
}

/** The generateMetadata and page of one policy page: the ones the stores and Paymob ask for. */
export function legalPage(doc: LegalDoc) {
  async function generateMetadata({ searchParams }: Props) {
    const { legal } = await legalOf(searchParams);
    return { title: legal[doc].metaTitle };
  }

  /**
   * The text lives in the `legal` messages as keyed sections and paragraphs (like every other message,
   * so the en/ar key check covers them), shown in order.
   */
  async function Page({ searchParams }: Props) {
    const { locale, legal } = await legalOf(searchParams);
    const { title, intro, sections } = legal[doc];
    return (
      <article lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className={`site-section ${styles.page}`}>
        <div className='eyebrow'>{legal.updated}</div>
        <h1 className={`display lh-90 ${styles.title}`}>{title}</h1>
        <p className={`muted ${styles.intro}`}>{intro}</p>
        {Object.entries(sections).map(([key, s]) => (
          <section key={key} className={styles.section}>
            <h2 className={styles.heading}>{s.title}</h2>
            {Object.entries(s.body).map(([p, line]) => (
              <p key={p} className={styles.line}>
                {line}
              </p>
            ))}
          </section>
        ))}
        <p className={`muted ${styles.contact}`}>{legal.contactLine}</p>
      </article>
    );
  }

  return { generateMetadata, Page };
}
