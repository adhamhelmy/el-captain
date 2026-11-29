import { colors, radius } from './tokens';

describe('colors', () => {
  it('uses the new light palette from the web', () => {
    expect(colors.bg).toBe('#f3f6fa');
    expect(colors.surface).toBe('#ffffff');
    expect(colors.text).toBe('#102b4d');
    expect(colors.accent).toBe('#d7ff3d');
    expect(colors.onAccent).toBe('#20380b');
    expect(colors.accentText).toBe('#0759ad');
    expect(colors.navy).toBe('#073b78');
  });

  it('has no dark palette left', () => {
    expect(Object.values(colors)).not.toContain('#131417');
  });

  it('rounds cards more than inputs', () => {
    expect(radius.card).toBeGreaterThan(radius.input);
  });
});
