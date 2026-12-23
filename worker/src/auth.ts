// אימות מכשירים ל-Shortcuts: Bearer Token -> SHA-256 -> חיפוש משתמש.
// מפתח כללית נשמר רק כהאש; אין שמירת פרטי כרטיס.

export async function hashKey(key: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateDeviceKey(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface DeviceAuthResult {
  ok: boolean;
  userId?: string;
  error?: string;
}

export async function authenticateDevice(
  req: Request,
  db: D1Database,
): Promise<DeviceAuthResult> {
  const auth = req.headers.get('authorization') ?? '';
  if (!auth.toLowerCase().startsWith('bearer ')) {
    return { ok: false, error: 'חובה לשלוח Authorization: Bearer <מפתח מכשיר>' };
  }
  const token = auth.slice(7).trim();
  if (!token) return { ok: false, error: 'מפתח ריק' };

  const hash = await hashKey(token);
  const row = await db
    .prepare('SELECT id FROM users WHERE device_key_hash = ?')
    .bind(hash)
    .first<{ id: string }>();

  if (!row) return { ok: false, error: 'מפתח מכשיר לא מוכר' };
  return { ok: true, userId: row.id };
}
