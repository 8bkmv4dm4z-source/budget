// מנוע התקציב – הלב של האפליקציה (סעיף 3).
// פונקציות טהורות, כולן באגורות (שלמים), כדי למנוע שגיאות עיגול מצטברות.
//
// הנוסחה מהאפיון:
//   Available Today = Daily Base Budget × Elapsed Days - Total Expenses
// כאשר Elapsed Days כולל את היום הנוכחי.
// לצורך דיוק, מחשבים ישירות:
//   allowed(elapsed) = floor(total_agorot × elapsed / total_days)
// פעולה שקולה לנוסחה, אך ללא עיגול ביניים של התקציב היומי.

import { addDays, diffDays, israelDate } from './lib/dates';

export interface BudgetPeriod {
  totalAgorot: number;
  startDate: string; // YYYY-MM-DD (Asia/Jerusalem)
  endDate: string;   // YYYY-MM-DD
}

export interface ExpenseLike {
  amountAgorot: number;
  type: 'charge' | 'credit';
  occurredAt: string; // ISO timestamp
  /** אופציונלי: תאריך ירושלים קבוע מראש (חוסך המרה) */
  occurredDate?: string;
}

export interface BudgetState {
  totalAgorot: number;
  totalDays: number;
  elapsedDays: number;
  daysLeft: number;          // ימים שלאחר היום הנוכחי עד הסיום
  dailyBaseAgorot: number;   // תקציב בסיסי להצגה (מעוגל)
  allowedAgorot: number;     // מה שהיה מותר לנצל עד סוף היום הנוכחי
  spentAgorot: number;       // הוצאות נטו מתחילת התקופה עד היום
  spentTodayAgorot: number;  // הוצאות נטו של היום בלבד
  availableAgorot: number;   // המספר המרכזי – תקציב יומי מצטבר זמין
  carriedAgorot: number;     // יתרה שהועברה מסוף היום הקודם
  remainingAgorot: number;   // יתרה כוללית שנותרה בתקופה
}

/** סה"כ ימי התקופה, כולל יום ההתחלה ויום הסיום */
export function totalDays(p: BudgetPeriod): number {
  return Math.max(1, diffDays(p.startDate, p.endDate) + 1);
}

/** ימים שחלפו מתחילת התקופה, כולל היום – חסום בין 0 לסה"כ הימים */
export function elapsedDays(p: BudgetPeriod, today: string): number {
  const d = diffDays(p.startDate, today) + 1;
  return Math.min(totalDays(p), Math.max(0, d));
}

/** התקציב הבסיסי ליום (להצגה בלבד – החישוב המדויק מבצע floor סופי) */
export function dailyBaseAgorot(p: BudgetPeriod): number {
  return Math.round(p.totalAgorot / totalDays(p));
}

/** מה שמותר לנצל נכון לרגע זה: floor(total × elapsed / days) */
export function allowedAgorot(p: BudgetPeriod, elapsed: number): number {
  return Math.floor((p.totalAgorot * elapsed) / totalDays(p));
}

function expenseDate(e: ExpenseLike): string {
  return e.occurredDate ?? israelDate(new Date(e.occurredAt));
}

function expenseNet(e: ExpenseLike): number {
  return e.type === 'credit' ? -e.amountAgorot : e.amountAgorot;
}

/**
 * הוצאות נטו (חיוב פחות זיכוי) בתוך התקופה, עד תאריך מסוים (כלול).
 * הוצאות מחוץ לתקופה (לפני התחלה / אחרי סיום) אינן נספרות.
 */
export function spentAgorot(p: BudgetPeriod, expenses: ExpenseLike[], untilInclusive?: string): number {
  let sum = 0;
  for (const e of expenses) {
    const d = expenseDate(e);
    if (d < p.startDate || d > p.endDate) continue;
    if (untilInclusive && d > untilInclusive) continue;
    sum += expenseNet(e);
  }
  return sum;
}

/** התקציב הזמין בפועל ביום נתון – המספר המרכזי בדשבורד */
export function availableAgorot(p: BudgetPeriod, expenses: ExpenseLike[], today: string): number {
  return allowedAgorot(p, elapsedDays(p, today)) - spentAgorot(p, expenses, today);
}

/** בניית מצב התקציב המלא לדשבורד/סטטיסטיקה */
export function computeBudgetState(p: BudgetPeriod, expenses: ExpenseLike[], today: string): BudgetState {
  const total = totalDays(p);
  const elapsed = elapsedDays(p, today);
  const allowed = allowedAgorot(p, elapsed);
  const spent = spentAgorot(p, expenses, today);
  const base = dailyBaseAgorot(p);

  // carriedAgorot: allowed budget up to yesterday, minus expenses up to yesterday
  const yesterday = addDays(today, -1);
  const carried = elapsed >= 1 ? allowedAgorot(p, Math.max(0, elapsed - 1)) - spentAgorot(p, expenses, yesterday) : 0;

  const spentTodayAgorot = expenses
    .filter((e) => expenseDate(e) === today)
    .reduce((s, e) => s + expenseNet(e), 0);

  // ימים שנותרו: לפני התקופה – כל הימים; ב/אחרי הסיום – 0
  const daysLeft = today < p.startDate ? total : Math.max(0, diffDays(today, p.endDate));

  return {
    totalAgorot: p.totalAgorot,
    totalDays: total,
    elapsedDays: elapsed,
    daysLeft,
    dailyBaseAgorot: base,
    allowedAgorot: allowed,
    spentAgorot: spent,
    spentTodayAgorot,
    availableAgorot: allowed - spent,
    carriedAgorot: carried,
    remainingAgorot: p.totalAgorot - spent,
  };
}
