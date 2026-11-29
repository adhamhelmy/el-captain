import { ar, en } from '@el-captain/messages';
import { barFor, DASHBOARD_STATS, sessionsTabOf, TABLESS, TABS } from './tabs';

const lookup = (messages: object, key: string) => key.split('.').reduce<any>((o, k) => o?.[k], messages);

describe('TABS', () => {
  it('gives a member exactly four tabs, Home / Explore / Sessions / Profile (a coach reaches Locations from their profile)', () => {
    expect(TABS.user.map((t) => t.name)).toEqual(['dashboard', 'explore', 'sessions', 'profile']);
    expect(TABS.user.map((t) => t.labelKey)).toEqual(['nav.tab.home', 'nav.tab.explore', 'nav.tab.sessions', 'nav.tab.profile']);
    expect(TABS.coach.map((t) => t.name)).toEqual(['dashboard', 'sessions', 'clients', 'profile']);
    expect(TABS.guest.map((t) => t.name)).toEqual(['explore', 'sign-in']);
  });

  it('labels every tab with a string that exists in both languages', () => {
    for (const tab of Object.values(TABS).flat()) {
      expect(typeof lookup(en, tab.labelKey)).toBe('string');
      expect(typeof lookup(ar, tab.labelKey)).toBe('string');
    }
  });
});

describe('barFor', () => {
  it('lights Explore on session and coach pages for members and guests', () => {
    expect(barFor('/session/abc', '/user/dashboard')).toEqual({ audience: 'user', active: 'explore' });
    expect(barFor('/coach-profile/abc', '/user/dashboard')).toEqual({ audience: 'user', active: 'explore' });
    expect(barFor('/coach-profile/abc', '/guest/explore')).toEqual({ audience: 'guest', active: 'explore' });
  });

  it("keeps the bar on a coach's detail pages, with no tab lit", () => {
    expect(barFor('/client/abc', '/coach/dashboard')).toEqual({ audience: 'coach', active: null });
    expect(barFor('/coach-session/abc', '/coach/dashboard')).toEqual({ audience: 'coach', active: null });
  });

  it('keeps the guest bar on sign-up and password reset, lighting Log in', () => {
    expect(barFor('/register', '/guest/explore')).toEqual({ audience: 'guest', active: 'sign-in' });
  });

  it('shows none during onboarding or inside the tab groups, which draw their own', () => {
    expect(barFor('/session/abc', '/onboarding')).toBeNull();
    expect(barFor('/user/sessions', '/user/dashboard')).toBeNull();
  });
});

describe('DASHBOARD_STATS', () => {
  it('links each tile to its tab of My sessions: Upcoming, Past, Coaches', () => {
    expect(DASHBOARD_STATS.map((s) => [s.key, s.href])).toEqual([
      ['upcoming', '/user/sessions?tab=upcoming'],
      ['completed', '/user/sessions?tab=past'],
      ['coaches', '/user/sessions?tab=coaches'],
    ]);
  });

  it('opens screens that light the right tab', () => {
    expect(DASHBOARD_STATS.map((s) => s.href.split('?')[0])).toEqual(['/user/sessions', '/user/sessions', '/user/sessions']);
  });

  it('opens My sessions on the tab each one counts', () => {
    const tabOf = (href: string) => sessionsTabOf(new URLSearchParams(href.split('?')[1]).get('tab') ?? undefined);
    expect(DASHBOARD_STATS.map((s) => tabOf(s.href))).toEqual(['upcoming', 'past', 'coaches']);
    expect(sessionsTabOf(undefined)).toBe('upcoming');
    expect(sessionsTabOf('bogus')).toBe('upcoming');
  });

  it('labels each tile in both languages', () => {
    for (const s of DASHBOARD_STATS) {
      expect(typeof lookup(en, `userDashboard.stats.${s.key}`)).toBe('string');
      expect(typeof lookup(ar, `userDashboard.stats.${s.key}`)).toBe('string');
    }
  });
});

describe('TABLESS', () => {
  it('lists every route file in each tab group that has no tab, so the navigator registers it', () => {
    const fs = jest.requireActual<typeof import('fs')>('fs');
    const path = jest.requireActual<typeof import('path')>('path');
    for (const audience of ['user', 'coach', 'guest'] as const) {
      const files = fs
        .readdirSync(path.join(__dirname, '../app', audience))
        .filter((f) => f.endsWith('.tsx') && !f.startsWith('_'))
        .map((f) => f.replace(/\.tsx$/, ''));
      expect([...TABS[audience].map((t) => t.name), ...TABLESS[audience]].sort()).toEqual(files.sort());
    }
  });
});
