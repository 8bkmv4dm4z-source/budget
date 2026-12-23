// כל התאריכים במערכת מיוחסים לאזור זמן Asia/Jerusalem (סעיף 3 באפיון).
// ייצוג סטנדרטי לכל המקומות: "YYYY-MM-DD" ליום, ו-ISO timestamp מלא לרגע.

const ISRAEL_TZ = 'Asia/Jerusalem';

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: ISRAEL_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** מחזיר את התאריך בירושלים כ-YYYY-MM-DD מתעד לרגע נתון */
export function israelDate(d: Date = new Date()): string {
  return dateFormatter.format(d);
}

/** מספר ימים אבסולוטי (ימי אפוק) – לחישוב הפרשים בטוח גם עם החלפת שעון */
export function dayIndex(dateStr: string): number {
  return Math.round(Date.parse(dateStr + 'T00:00:00Z') / 86_400_000);
}

/** הפרש ימים של ב מתאריך a (יכול להיות שלילי) */
export function diffDays(a: string, b: string): number {
  return dayIndex(b) - dayIndex(a);
}

export function addDays(dateStr: string, days: number): string {
  return new Date((dayIndex(dateStr) + days) * 86_400_000).toISOString().slice(0, 10);
}

/** התאריך של ה"עכשיו" לפי שעון ישראל */
export function todayIsrael(): string {
  return israelDate(new Date());
}

/**
 * יום הסיום של תקופה לפי "יום סיום קבוע בחודש" (ברירת מחדל 9).
 * אם יום ההתחלה <= יום הסיום – הסיום הוא באותו חודש, אחרת החודש הבא.
 * דוגמה מהאפיון: התחלה 21.12.2026, יום סיום 9 => 09.01.2027.
 */
export function computeEndDate(startISO: string, endDayOfMonth: number): string {
  const [y, m, d] = startISO.split('-').map(Number);
  if (d <= endDayOfMonth) {
    return `${startISO.slice(0, 7)}-${String(endDayOfMonth).padStart(2, '0')}`;
  }
  // החודש הבא (טיפול עם מעבר שנה)
  const nextMonthStart = d === 1 ? startISO : new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const [ny, nm] = nextMonthStart.split('-').map(Number);
  return `${ny}-${String(nm).padStart(2, '0')}-${String(endDayOfMonth).padStart(2, '0')}`;
}

/** האם מחר זו שעת חלון "חצות" – לא נחוץ לחישוב; התקציב מתעדכן ריצתי לפי נוסחה */
