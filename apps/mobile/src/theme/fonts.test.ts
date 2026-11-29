import { displayFont, uiFont } from './tokens';

describe('fonts', () => {
  it('uses DM Sans in English and Cairo in Arabic', () => {
    expect(uiFont(false, 'semibold')).toBe('DMSans_600SemiBold');
    expect(uiFont(true, 'semibold')).toBe('Cairo_700Bold');
    expect(uiFont(false, 'regular')).toBe('DMSans_400Regular');
    expect(uiFont(true, 'regular')).toBe('Cairo_500Medium');
  });

  it('uses Outfit for display text, Cairo in Arabic', () => {
    expect(displayFont(false)).toBe('Outfit_800ExtraBold');
    expect(displayFont(true)).toBe('Cairo_700Bold');
  });
});
