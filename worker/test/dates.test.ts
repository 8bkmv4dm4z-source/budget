import { describe, expect, it } from 'vitest';
import { computeEndDate, diffDays, israelDate } from '../src/lib/dates';

describe('israelDate (Asia/Jerusalem)', () => {
  it('חזקת לילה באירופה עדיין היום בארץ (+2 בחורף)', () => {
    // 2026-12-21 22:30 UTC = 00:30 ב-22.12 בארץ
    expect(israelDate(new Date('2026-12-21T22:30:00Z'))).toBe('2026-12-22');
  });

  it('בשעון קיץ (+3)', () => {
    // יוני 2026 – שעון קיץ בישראל
    expect(israelDate(new Date('2026-06-15T21:30:00Z'))).toBe('2026-06-16');
  });

  it('צהריים נשאר אותו יום', () => {
    expect(israelDate(new Date('2026-12-21T10:00:00Z'))).toBe('2026-12-21');
  });
});

describe('computeEndDate (יום סיום קבוע בחודש)', () => {
  it('הדוגמה מהאפיון: 21.12.2026 + יום 9 => 09.01.2027', () => {
    expect(computeEndDate('2026-12-21', 9)).toBe('2027-01-09');
  });

  it('התחלה לפני יום הסיום באותו חודש', () => {
    expect(computeEndDate('2027-01-03', 9)).toBe('2027-01-09');
  });

  it('התחלה ביום הסיום עצמו – יום אחד', () => {
    expect(computeEndDate('2027-01-09', 9)).toBe('2027-01-09');
  });

  it('מעבר שנה: דצמבר עם יום סיום 9', () => {
    expect(computeEndDate('2026-12-10', 9)).toBe('2027-01-09');
  });

  it('פברואר בשנה מעוברת', () => {
    expect(computeEndDate('2028-02-01', 28)).toBe('2028-02-28');
  });
});

describe('diffDays', () => {
  it('חיובי, שלילי ואפס', () => {
    expect(diffDays('2026-12-21', '2027-01-09')).toBe(19);
    expect(diffDays('2027-01-09', '2026-12-21')).toBe(-19);
    expect(diffDays('2026-12-21', '2026-12-21')).toBe(0);
  });
});
