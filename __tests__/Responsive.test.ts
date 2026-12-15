import { PixelRatio } from 'react-native';
import { fs, ms, s, vs } from '@/theme/Responsive';

describe('Responsive scaling utilities', () => {
  it('computes positive scaled values', () => {
    expect(s(16)).toBeGreaterThan(0);
    expect(vs(16)).toBeGreaterThan(0);
    expect(ms(16)).toBeGreaterThan(0);
    expect(fs(16)).toBeGreaterThan(0);
  });

  it('does not double-scale font size when system fontScale increases', () => {
    const spy = jest.spyOn(PixelRatio, 'getFontScale').mockReturnValue(2.0);
    const sizeAt2x = fs(16);
    spy.mockReturnValue(1.0);
    const sizeAt1x = fs(16);
    spy.mockRestore();

    expect(sizeAt2x).toBe(sizeAt1x);
  });
});
