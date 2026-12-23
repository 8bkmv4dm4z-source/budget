import { describe, expect, it } from 'vitest';
import {
  availableAgorot,
  computeBudgetState,
  dailyBaseAgorot,
  elapsedDays,
  totalDays,
  type BudgetPeriod,
  type ExpenseLike,
} from '../src/budget';

const p = (totalAgorot: number, startDate: string, endDate: string): BudgetPeriod => ({
  totalAgorot,
  startDate,
  endDate,
});

const charge = (amountAgorot: number, date: string): ExpenseLike => ({
  amountAgorot,
  type: 'charge',
  occurredAt: date + 'T10:00:00.000Z',
  occurredDate: date,
});

const credit = (amountAgorot: number, date: string): ExpenseLike => ({
  amountAgorot,
  type: 'credit',
  occurredAt: date + 'T10:00:00.000Z',
  occurredDate: date,
});

describe('Total Days / Elapsed Days', () => {
  it('כולל את יום ההתחלה ויום הסיום', () => {
    expect(totalDays(p(100000, '2026-12-21', '2027-01-09'))).toBe(20);
  });

  it('יום בודד = יום אחד', () => {
    expect(totalDays(p(100000, '2026-05-05', '2026-05-05'))).toBe(1);
  });

  it('מעבר שנה: 21.12 עד 09.01', () => {
    const period = p(200000, '2026-12-21', '2027-01-09');
    expect(totalDays(period)).toBe(20);
    expect(elapsedDays(period, '2026-12-21')).toBe(1); // יום ראשון נספר
    expect(elapsedDays(period, '2026-12-31')).toBe(11);
    expect(elapsedDays(period, '2027-01-01')).toBe(12);
    expect(elapsedDays(period, '2027-01-09')).toBe(20);
  });

  it('שנת מעוברת: 01.03 עד 31.03 כולל 29.02', () => {
    const period = p(100000, '2028-02-15', '2028-03-14');
    expect(totalDays(period)).toBe(29); // 2028 מעוברת
  });

  it('אחרי הסיום – elapsed חסום על total', () => {
    const period = p(100000, '2026-12-01', '2026-12-31');
    expect(elapsedDays(period, '2027-06-01')).toBe(31);
  });

  it('לפני ההתחלה – elapsed = 0', () => {
    const period = p(100000, '2027-01-01', '2027-01-31');
    expect(elapsedDays(period, '2026-12-21')).toBe(0);
  });
});

describe('הטבלה מהאפיון (100₪ ליום)', () => {
  // 3000 ₪ למשך 30 ימים – התחלה 01.01
  const period = p(300000, '2026-01-01', '2026-01-30');

  it('יום 1: 100 ₪ זמינים, אין הוצאות', () => {
    const state = computeBudgetState(period, [], '2026-01-01');
    expect(state.availableAgorot).toBe(10000);
    expect(state.spentAgorot).toBe(0);
  });

  it('יום 2: 200 ₪ זמינים, הוצאה של 250 ₪ – יתרה 50- ', () => {
    const exps = [charge(25000, '2026-01-02')];
    const state = computeBudgetState(period, exps, '2026-01-02');
    expect(state.availableAgorot).toBe(-5000); // 200 - 250
  });

  it('יום 3: 50 ₪ זמינים בתחילת היום', () => {
    const exps = [charge(25000, '2026-01-02')];
    const state = computeBudgetState(period, exps, '2026-01-03');
    // allowed(3) = 300, spent = 250 -> 50
    expect(state.availableAgorot).toBe(5000);
  });

  it('יום 6 לפי הטבלה: 240 זמינים בתחילת היום, אחרי 100 ₪ נשארות 140', () => {
    const exps = [charge(25000, '2026-01-02'), charge(3000, '2026-01-03'), charge(8000, '2026-01-04'), charge(10000, '2026-01-06')];
    const startOfDay6 = computeBudgetState(period, exps.slice(0, 3), '2026-01-06');
    expect(startOfDay6.availableAgorot).toBe(24000); // 600 - 360
    const endOfDay6 = computeBudgetState(period, exps, '2026-01-06');
    expect(endOfDay6.availableAgorot).toBe(14000); // 600 - 460
    expect(endOfDay6.spentTodayAgorot).toBe(10000);
  });

  it('כל הטבלה עוקב יום אחר יום', () => {
    const days: Array<{ day: string; startAvailable: number; expenses: number; end: number }> = [
      { day: '2026-01-01', startAvailable: 10000, expenses: 0, end: 10000 },
      { day: '2026-01-02', startAvailable: 20000, expenses: 25000, end: -5000 },
      { day: '2026-01-03', startAvailable: 5000, expenses: 3000, end: 2000 },
      { day: '2026-01-04', startAvailable: 12000, expenses: 8000, end: 4000 },
      { day: '2026-01-05', startAvailable: 14000, expenses: 0, end: 14000 },
      { day: '2026-01-06', startAvailable: 24000, expenses: 10000, end: 14000 },
    ];
    const all: ExpenseLike[] = [];
    for (const d of days) {
      if (d.expenses > 0) all.push(charge(d.expenses, d.day));
      const state = computeBudgetState(period, all, d.day);
      expect(state.availableAgorot).toBe(d.end);
      // begin-of-day balance = end of previous day + base daily budget (נוסף בחצות)
      if (d.day !== days[0].day) {
        const prev = computeBudgetState(period, all.filter((e) => (e.occurredDate ?? '') < d.day), addDay(d.day, -1));
        expect(prev.availableAgorot + dailyBaseAgorot(period)).toBe(d.startAvailable);
      }
    }
  });
});

function addDay(date: string, n: number): string {
  return new Date(Date.parse(date + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
}

describe('מקרים קצה', () => {
  it('ימים ללא הוצאות – התקציב מצטבר', () => {
    const period = p(100000, '2026-03-01', '2026-03-10'); // 10 ימים, 100₪/יום
    const state = computeBudgetState(period, [], '2026-03-10');
    expect(state.availableAgorot).toBe(100000); // כל התקציב
  });

  it('זיכוי מחזיר כסף לתקציב', () => {
    const period = p(100000, '2026-03-01', '2026-03-10'); // 10 ימים, 10000 אג'/יום
    const exps = [charge(5000, '2026-03-02'), credit(2000, '2026-03-03')];
    const state = computeBudgetState(period, exps, '2026-03-03');
    // מותר(3) = 30000, הוצאות נטו = 5000-2000 = 3000 -> 27000
    expect(state.availableAgorot).toBe(27000);
  });

  it('עריכה בדיעבד משנה את הסכום הכולל (פונקציה טהורה)', () => {
    const period = p(100000, '2026-03-01', '2026-03-10'); // 10 ימים, 10000 אג'/יום
    const before = [charge(5000, '2026-03-02')];
    const edited = [charge(8000, '2026-03-02')]; // תוקן מסכום
    // יום 5: מותר = 50000
    expect(availableAgorot(period, before, '2026-03-05')).toBe(45000);
    expect(availableAgorot(period, edited, '2026-03-05')).toBe(42000);
  });

  it('מחיקת עסקה מחזירה יתרה', () => {
    const period = p(100000, '2026-03-01', '2026-03-10');
    const withTx = [charge(5000, '2026-03-02')];
    expect(availableAgorot(period, withTx, '2026-03-05')).toBe(45000);
    expect(availableAgorot(period, [], '2026-03-05')).toBe(50000);
  });

  it('הוצאה לפני תחילת התקופה לא נספרת', () => {
    const period = p(100000, '2026-03-01', '2026-03-10');
    const exps = [charge(5000, '2026-02-25')];
    const state = computeBudgetState(period, exps, '2026-03-05');
    expect(state.spentAgorot).toBe(0);
    expect(state.availableAgorot).toBe(50000); // 5 ימים × 10000
  });

  it('הוצאה אחרי סיום התקופה לא נספרת בתקופה זו', () => {
    const period = p(100000, '2026-03-01', '2026-03-10');
    const exps = [charge(5000, '2026-03-20')];
    const state = computeBudgetState(period, exps, '2026-03-10');
    expect(state.spentAgorot).toBe(0);
  });

  it('אחרי סיום התקופה – זמינות סופית = תקציב פחות הוצאות', () => {
    const period = p(100000, '2026-03-01', '2026-03-10');
    const exps = [charge(35000, '2026-03-05')];
    const state = computeBudgetState(period, exps, '2026-04-01');
    expect(state.availableAgorot).toBe(65000);
    expect(state.daysLeft).toBe(0);
  });

  it('חריגה שלילית עוברת הלאה ללא איפוס', () => {
    const period = p(30000, '2026-03-01', '2026-03-10'); // 30₪/יום
    const exps = [charge(10000, '2026-03-02')]; // 100₪ ביום 2
    const state = computeBudgetState(period, exps, '2026-03-03');
    // allowed(3)=90, spent=100 -> -10
    expect(state.availableAgorot).toBe(-1000);
    const state5 = computeBudgetState(period, exps, '2026-03-05');
    // allowed(5)=150 - 100 = 50
    expect(state5.availableAgorot).toBe(5000);
  });

  it('אין סחיפה של עיגול: תקציב לא לחלק ל-300', () => {
    // 1000 ₪ ל-7 ימים – התקציב היומי אינו שלם
    const period = p(100000, '2026-03-01', '2026-03-07');
    const state = computeBudgetState(period, [], '2026-03-07');
    expect(state.availableAgorot).toBe(100000); // בסיום – בדיוק התקציב
    const mid = computeBudgetState(period, [], '2026-03-04');
    expect(mid.availableAgorot).toBe(Math.floor((100000 * 4) / 7));
  });

  it('dailyBaseAgorot מעוגל להצגה בלבד', () => {
    expect(dailyBaseAgorot(p(100000, '2026-03-01', '2026-03-07'))).toBe(Math.round(100000 / 7));
  });

  it('carriedAgorot משקף את יתרת אתמול', () => {
    const period = p(30000, '2026-03-01', '2026-03-10');
    const exps = [charge(5000, '2026-03-01')];
    const state = computeBudgetState(period, exps, '2026-03-02');
    // אתמול הסתיים ב-30-50=-20 -> carried = -2000
    expect(state.carriedAgorot).toBe(-2000);
  });
});
