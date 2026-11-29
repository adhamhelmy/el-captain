import { Calendar, CalendarCheck, House, LogIn, Search, UserRound, Users, type LucideIcon } from 'lucide-react-native';

/**
 * Tabs per audience. `name` is the route file in that group. A member has the web's phone tab bar: Home, Explore,
 * Sessions, Profile (My coaches opens from Profile). A coach has no Locations tab: their profile lists them, with a
 * link to manage them.
 */
export type Tab = { name: string; icon: LucideIcon; labelKey: string };
export type Audience = 'guest' | 'user' | 'coach';

export const TABS: Record<Audience, Tab[]> = {
  user: [
    { name: 'dashboard', icon: House, labelKey: 'nav.tab.home' },
    { name: 'explore', icon: Search, labelKey: 'nav.tab.explore' },
    { name: 'sessions', icon: Calendar, labelKey: 'nav.tab.sessions' },
    { name: 'profile', icon: UserRound, labelKey: 'nav.tab.profile' },
  ],
  coach: [
    { name: 'dashboard', icon: House, labelKey: 'nav.dashboard' },
    { name: 'sessions', icon: CalendarCheck, labelKey: 'nav.mySessions' },
    { name: 'clients', icon: Users, labelKey: 'nav.myClients' },
    { name: 'profile', icon: UserRound, labelKey: 'nav.profile' },
  ],
  guest: [
    { name: 'explore', icon: Search, labelKey: 'nav.explore' },
    { name: 'sign-in', icon: LogIn, labelKey: 'common.logIn' },
  ],
};

/** Routes in a tab group without a tab of their own: a coach's Locations. */
export const TABLESS: Record<Audience, string[]> = { user: [], coach: ['venues'], guest: [] };

/** Session and coach pages belong to Explore, for members and guests; a coach's detail pages light no tab. */
const EXPLORE_DETAIL = /^\/(session|coach-profile)\//;

/** Pages outside the tab groups that still show the bar: detail pages, and the guest's sign-up and reset pages. */
const DETAIL = /^\/(session|coach-profile|client|coach-session)\//;
const GUEST_PAGES: Record<string, string> = { '/register': 'sign-in', '/forgot-password': 'sign-in' };

/**
 * The tab bar a page outside the tab groups shows, so the bar never disappears: whose tabs, and which one is lit
 * (Explore on a session or coach page, none on a coach's client or session page). Null where there is no bar, such as onboarding.
 */
export function barFor(pathname: string, home: string): { audience: Audience; active: string | null } | null {
  const audience = (['user', 'coach', 'guest'] as const).find((a) => home.startsWith(`/${a}/`));
  if (!audience) return null;
  if (DETAIL.test(pathname)) return { audience, active: audience !== 'coach' && EXPLORE_DETAIL.test(pathname) ? 'explore' : null };
  if (audience === 'guest' && pathname in GUEST_PAGES) return { audience, active: GUEST_PAGES[pathname] };
  return null;
}

/** My sessions opens on Upcoming, or on the tab named by `?tab=`. */
export type SessionsTab = 'upcoming' | 'past' | 'requests' | 'coaches';
const SESSIONS_TABS: ReadonlySet<unknown> = new Set(['upcoming', 'past', 'requests', 'coaches']);
export const sessionsTabOf = (tab: string | string[] | undefined): SessionsTab => (SESSIONS_TABS.has(tab) ? (tab as SessionsTab) : 'upcoming');

/** The member dashboard's stat tiles, each opening the list it counts. `key` is the label in `userDashboard.stats.*`. */
export const DASHBOARD_STATS = [
  { key: 'upcoming', href: '/user/sessions?tab=upcoming' },
  { key: 'completed', href: '/user/sessions?tab=past' },
  { key: 'coaches', href: '/user/sessions?tab=coaches' },
] as const;
