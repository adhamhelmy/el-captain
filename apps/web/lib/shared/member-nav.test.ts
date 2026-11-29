import { describe, expect, it } from 'vitest';
import { DASHBOARD_STATS, exploreViewHref, exploreViewOf, MEMBER_TABS, memberTabFor, sessionsTabOf } from './member-nav';

describe('memberTabFor', () => {
  it.each([
    ['/user/dashboard', 'home'],
    ['/user/explore', 'explore'],
    ['/user/explore?view=coaches', 'explore'],
    ['/user/sessions', 'explore'],
    ['/user/sessions/abc123', 'explore'],
    ['/user/coaches', 'explore'],
    ['/user/coaches/abc123', 'explore'],
    ['/user/sessions/me', 'sessions'],
    ['/user/profile', 'profile'],
    ['/user/coaches/me', 'sessions'],
    ['/user/profile/', 'profile'],
  ])('%s lights %s', (path, tab) => {
    expect(memberTabFor(path)).toBe(tab);
  });

  it('lights nothing outside the member area', () => {
    expect(memberTabFor('/coach/dashboard')).toBeNull();
    expect(memberTabFor('/sessions/abc')).toBeNull();
    expect(memberTabFor('/user/sessions/abc/extra')).toBeNull();
  });

  it('every tab lights itself', () => {
    for (const tab of MEMBER_TABS) expect(memberTabFor(tab.href)).toBe(tab.key);
  });

  it('has exactly four tabs: Home, Explore, Sessions, Profile', () => {
    expect(MEMBER_TABS.map((t) => t.key)).toEqual(['home', 'explore', 'sessions', 'profile']);
  });
});

describe('explore view', () => {
  it('defaults to sessions', () => {
    expect(exploreViewOf(null)).toBe('sessions');
    expect(exploreViewOf('nonsense')).toBe('sessions');
    expect(exploreViewOf('coaches')).toBe('coaches');
  });
  it('links each view', () => {
    expect(exploreViewHref('/user', 'sessions')).toBe('/user/explore');
    expect(exploreViewHref('/user', 'coaches')).toBe('/user/explore?view=coaches');
  });
});

describe('dashboard stats', () => {
  it('link each tile to its tab of My sessions: Upcoming, Past, Coaches', () => {
    expect(DASHBOARD_STATS.map((s) => [s.key, s.href])).toEqual([
      ['upcoming', '/user/sessions/me'],
      ['completed', '/user/sessions/me?tab=past'],
      ['coaches', '/user/sessions/me?tab=coaches'],
    ]);
  });
  it('open My sessions on the tab each one counts', () => {
    const tabOf = (href: string) => sessionsTabOf(new URL(href, 'http://x').searchParams.get('tab'));
    expect(tabOf(DASHBOARD_STATS[0].href)).toBe('upcoming');
    expect(tabOf(DASHBOARD_STATS[1].href)).toBe('past');
    expect(tabOf(DASHBOARD_STATS[2].href)).toBe('coaches');
  });
  it('point at member routes the tab bar knows', () => {
    for (const s of DASHBOARD_STATS) expect(memberTabFor(s.href)).not.toBeNull();
  });
});

describe('sessionsTabOf', () => {
  it.each([
    [null, 'upcoming'],
    ['past', 'past'],
    ['requests', 'requests'],
    ['coaches', 'coaches'],
    ['bogus', 'upcoming'],
  ])('%s → %s', (tab, expected) => expect(sessionsTabOf(tab)).toBe(expected));
});
