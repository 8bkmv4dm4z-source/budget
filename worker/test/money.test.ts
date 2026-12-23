import { describe, expect, it } from 'vitest';
import { MoneyError, agorotToDecimal, normalizeCurrency, parseAmountAgorot } from '../src/lib/money';

describe('parseAmountAgorot', () => {
  it('מספר רגיל', () => {
    expect(parseAmountAgorot(12.5)).toBe(1250);
    expect(parseAmountAgorot(0.01)).toBe(1);
  });

  it('מחרוזת עם נקודה עשרונית', () => {
    expect(parseAmountAgorot('12.50')).toBe(1250);
    expect(parseAmountAgorot('123.456')).toBe(12346); // עיגול לאגורה
  });

  it('מחרוזת עם פסיק עשרוני (מקף אירופי)', () => {
    expect(parseAmountAgorot('12,50')).toBe(1250);
  });

  it('מפריד אלפים עם נקודה עשרונית', () => {
    expect(parseAmountAgorot('1,234.56')).toBe(123456);
  });

  it('מפריד אלפים בלי נקודה', () => {
    expect(parseAmountAgorot('1,234')).toBe(123400);
    expect(parseAmountAgorot('2,500.75')).toBe(250075);
    expect(parseAmountAgorot('1,000,000')).toBe(100000000);
  });

  it('סימני מטבע ורווחים', () => {
    expect(parseAmountAgorot('₪12.5')).toBe(1250);
    expect(parseAmountAgorot('12.5 ₪')).toBe(1250);
    expect(parseAmountAgorot(' 12.50 ')).toBe(1250);
  });

  it('דוחה ערכים לא תקינים', () => {
    expect(() => parseAmountAgorot('abc')).toThrow(MoneyError);
    expect(() => parseAmountAgorot('')).toThrow(MoneyError);
    expect(() => parseAmountAgorot(0)).toThrow(MoneyError);
    expect(() => parseAmountAgorot(-5)).toThrow(MoneyError);
    expect(() => parseAmountAgorot(null)).toThrow(MoneyError);
    expect(() => parseAmountAgorot(99999999)).toThrow(MoneyError); // חריג
  });

  it('אגורה אחת מדויקת – ללא סחיפה', () => {
    expect(parseAmountAgorot('0.07')).toBe(7);
    expect(parseAmountAgorot('19.99')).toBe(1999);
    // 33.33 * 3 = 99.99 בלי שגיאת עיגול
    const sum = parseAmountAgorot('33.33') * 3;
    expect(sum).toBe(9999);
  });
});

describe('agorotToDecimal', () => {
  it('הופך חזרה', () => {
    expect(agorotToDecimal(1250)).toBe('12.50');
    expect(agorotToDecimal(1)).toBe('0.01');
    expect(agorotToDecimal(0)).toBe('0.00');
  });
});

describe('normalizeCurrency', () => {
  it('מקבל ILS בלבד', () => {
    expect(normalizeCurrency('ILS')).toBe('ILS');
    expect(normalizeCurrency('ils')).toBe('ILS');
    expect(normalizeCurrency('₪')).toBe('ILS');
    expect(normalizeCurrency('')).toBe('ILS');
    expect(normalizeCurrency(null)).toBe('ILS');
    expect(() => normalizeCurrency('USD')).toThrow(MoneyError);
    expect(() => normalizeCurrency('EUR')).toThrow(MoneyError);
  });
});
