// עזרי תאריך בצד הלקוח – Asia/Jerusalem לכל ה"היום"

const ISRAEL_TZ = 'Asia/Jerusalem';

const israelFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: ISRAEL_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** ה"היום" לפי שעון ישראל – YYYY-MM-DD */
export function israelToday(): string {
  return israelFormatter.format(new Date());
}

/** תאריך ירושלים של רגע נתון (ISO) – YYYY-MM-DD */
export function israelDateOf(iso: string): string {
  return israelFormatter.format(new Date(iso));
}

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO timestamp לערך של input[type=datetime-local] בשעון המקומי */
export function isoToLocalInput(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "עכשיו" לערך של datetime-local */
export function nowLocalInput(): string {
  return isoToLocalInput(new Date().toISOString());
}

/** מערך מ‑datetime-local ל‑ISO UTC לשליחה לשרת */
export function localInputToISO(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error('תאריך לא תקין');
  return d.toISOString();
}

/**
 * יום סיום לפי "יום סיום קבוע בחודש" – זהה ל‑computeEndDate ב‑Worker.
 * משמש לתצוגה מקדימה בהגדרות.
 */
export function computeEndDate(startISO: string, endDayOfMonth: number): string {
  const [y, m, d] = startISO.split('-').map(Number);
  if (d <= endDayOfMonth) {
    return `${startISO.slice(0, 7)}-${String(endDayOfMonth).padStart(2, '0')}`;
  }
  const nextMonthStart =
    d === 1 ? startISO : new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const [ny, nm] = nextMonthStart.split('-').map(Number);
  return `${ny}-${String(nm).padStart(2, '0')}-${String(endDayOfMonth).padStart(2, '0')}`;
}

/** מספר ימים בין שתי תאריכי YYYY-MM-DD */
export function diffDays(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86_400_000);
}

/** רשימת ימי YYYY-MM-DD מ‑from עד to לכלול */
export function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  const n = diffDays(from, to);
  for (let i = 0; i <= n; i++) {
    out.push(new Date((Date.parse(from + 'T00:00:00Z') + i * 86_400_000)).toISOString().slice(0, 10));
  }
  return out;
}