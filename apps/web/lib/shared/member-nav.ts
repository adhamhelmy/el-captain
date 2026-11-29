/**
 * Member navigation on phones: the 4-tab bottom bar, the Explore switch and the dashboard stat links.
 * Pure data and path matching, so it can be tested without a browser.
 */
export type MemberTab = 'home' | 'explore' | 'sessions' | 'profile';

/** The bottom-bar tabs in reading order (RTL mirrors them). `key` is the label in messages `nav.tab.*`. */
export const MEMBER_TABS: readonly { key: MemberTab; href: string }[] = [
  { key: 'home', href: '/user/dashboard' },
  { key: 'explore', href: '/user/explore' },
  { key: 'sessions', href: '/user/sessions/me' },
  { key: 'profile', href: '/user/profile' },
];

/** Drops trailing slashes (not the root's), without a regex that could backtrack. */
function strip(path: string) {
  let end = path.length;
  while (end > 1 && path[end - 1] === '/') end--;
  return path.slice(0, end);
}

/**
 * The tab lit for a member route. Explore covers browsing and every session or coach page;
 * Sessions covers My coaches, which is also its Coaches tab. Null for a path outside the member area.
 */
export function memberTabFor(pathname: string): MemberTab | null {
  const p = strip(pathname.split(/[?#]/)[0]);
  if (p === '/user/dashboard') return 'home';
  if (p === '/user/sessions/me' || p === '/user/coaches/me') return 'sessions';
  if (p === '/user/profile') return 'profile';
  if (p === '/user/explore' || /^\/user\/(sessions|coaches)(\/[^/]+)?$/.test(p)) return 'explore';
  return null;
}

/** Explore on phones shows one list at a time: sessions (the default) or coaches, picked by `?view=`. */
export type ExploreView = 'sessions' | 'coaches';
export const exploreViewOf = (view: string | null | undefined): ExploreView => (view === 'coaches' ? 'coaches' : 'sessions');
export const exploreViewHref = (area: string, view: ExploreView) => `${area}/explore${view === 'coaches' ? '?view=coaches' : ''}`;

/** My sessions opens on Upcoming, or on the tab named by `?tab=`. */
export type SessionsTab = 'upcoming' | 'past' | 'requests' | 'coaches';
const SESSIONS_TABS: ReadonlySet<string> = new Set(['upcoming', 'past', 'requests', 'coaches']);
export const sessionsTabOf = (tab: string | null | undefined): SessionsTab => (tab && SESSIONS_TABS.has(tab) ? (tab as SessionsTab) : 'upcoming');

/** Dashboard stat tiles: each one opens the list it counts. `key` is the label in `userDashboard.stats.*`. */
export const DASHBOARD_STATS = [
  { key: 'upcoming', href: '/user/sessions/me' },
  { key: 'completed', href: '/user/sessions/me?tab=past' },
  { key: 'coaches', href: '/user/sessions/me?tab=coaches' },
] as const;
