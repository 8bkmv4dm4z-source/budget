// כל הכסף במערכת נשמר באגורות (שלמים שלמים) – מניעת שגיאות עיגול מצטברות (סעיף 3).

export class MoneyError extends Error {}

/**
 * ניתוח סכום מכל פורמט סביר לסניסכום שמכשיר/משתמש עשוי לשלוח:
   מספר 12.5, מחרוזת "12.50", "12,50", "₪12.5", "1,234.56", "12.5 ₪"
 מחזיר אגורות (שלם).
 */
export function parseAmountAgorot(input: unknown): number {
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input <= 0) throw new MoneyError('סכום לא תקין');
    if (input > 10_000_000) throw new MoneyError('סכום חריג מדי');
    return Math.round(input * 100);
  }
  if (typeof input !== 'string') throw new MoneyError('סכום לא תקין');

  // שומרים רק ספרות, נקודה, פסיק ומינוס
  let s = input.replace(/[^\d.,-]/g, '');
  if (!s) throw new MoneyError('סכום ריק');

  const hasDot = s.includes('.');
  const hasComma = s.includes(',');
  if (hasComma && !hasDot && /^\d{1,3}(,\d{3})+$/.test(s)) {
    // פסיק כמפריד אלפים בלבד: 1,234 או 12,345,678
    s = s.replace(/,/g, '');
  } else if (hasDot && hasComma) {
    // פסיק = מפריד אלפים, נקודה = עשרוניים (1,234.56)
    s = s.replace(/,/g, '');
  } else if (hasComma) {
    // פסיק = עשרוניים (12,50)
    s = s.replace(/,/g, '.');
  }

  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0) throw new MoneyError('סכום לא תקין');
  if (n > 10_000_000) throw new MoneyError('סכום חריג מדי');
  return Math.round(n * 100);
}

/** המרה הפוכה להצגה/CSV: אגורות -> "12.50" */
export function agorotToDecimal(agorot: number): string {
  return (agorot / 100).toFixed(2);
}

/** המרת מטבע: נתמך ILS בלבד במנגנון הקליטה (ארץ ישראל). ערך ריק = ILS. */
export function normalizeCurrency(input: unknown): string {
  if (input == null || input === '') return 'ILS';
  const c = String(input).trim().toUpperCase();
  if (c === 'ILS' || c === '₪' || c === 'ש״ח' || c === 'שח') return 'ILS';
  throw new MoneyError(`מטבע לא נתמך: ${c}`);
}
