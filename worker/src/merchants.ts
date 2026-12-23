// נרמול ובחירת שם בית עסק + סיווג אוטומטי (סעיף 8).

/** נרמול לשם השוואה: lowercase, ללא רווחים כפולים, סופיים/פיסוק בעקבים */
export function normalizeMerchant(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[.,;:!?"'״׳]/g, '')
    .toLowerCase();
}

/**
 * סיווג אוטומטי: התאמה מדויקת לפי כלל קיים (נלמד או seed).
 * ללא AI חיצוני בגרסת ה-MVP, כפי שהוגדר באפיון.
 */
export async function lookupCategoryForMerchant(
  db: D1Database,
  merchantNorm: string,
): Promise<number | null> {
  const row = await db
    .prepare('SELECT category_id FROM merchant_rules WHERE merchant_norm = ?')
    .bind(merchantNorm)
    .first<{ category_id: number }>();
  return row?.category_id ?? null;
}

/** זכירת בחירה ידנית כדי לזהות בעתיד (נ קורא גם ביצירה עם קטגוריה וגם בעריכה) */
export async function learnMerchantCategory(
  db: D1Database,
  merchantNorm: string,
  categoryId: number | null,
): Promise<void> {
  if (!merchantNorm || categoryId == null) return;
  await db
    .prepare(
      `INSERT INTO merchant_rules (merchant_norm, category_id) VALUES (?, ?)
       ON CONFLICT(merchant_norm) DO UPDATE SET category_id = excluded.category_id`,
    )
    .bind(merchantNorm, categoryId)
    .run();
}
