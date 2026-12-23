import { RupiahPipe } from './rupiah.pipe';

describe('RupiahPipe', () => {
  const pipe = new RupiahPipe();

  it('formats integer amounts as Rp. xx.xxx,xx', () => {
    expect(pipe.transform(12500000)).toBe('Rp. 12.500.000,00');
    expect(pipe.transform(50000)).toBe('Rp. 50.000,00');
  });

  it('formats decimal amounts with comma separator and two decimal digits', () => {
    expect(pipe.transform(7500000.5)).toBe('Rp. 7.500.000,50');
    expect(pipe.transform(12345.67)).toBe('Rp. 12.345,67');
  });

  it('handles zero, empty, and invalid values gracefully', () => {
    expect(pipe.transform(0)).toBe('Rp. 0,00');
    expect(pipe.transform(null)).toBe('Rp. 0,00');
    expect(pipe.transform('')).toBe('Rp. 0,00');
    expect(pipe.transform('invalid')).toBe('Rp. 0,00');
  });
});
