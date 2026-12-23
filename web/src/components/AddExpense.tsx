import { useState } from 'react';
import { api, type ExpenseInput } from '../api';
import { useApp } from '../App';
import { localInputToISO, nowLocalInput } from '../lib/dates';
import { cleanAmountInput, formatAgorot, formatDateTime } from '../lib/format';
import type { DuplicateRow, ExpenseRow } from '../types';

interface Props {
  editing: ExpenseRow | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function AddExpense({ editing, onClose, onSaved }: Props) {
  const { state, userId, refresh } = useApp();

  const [merchant, setMerchant] = useState(editing?.merchant ?? '');
  const [amount, setAmount] = useState(
    editing ? (editing.amountAgorot / 100).toFixed(2) : '',
  );
  const [categoryId, setCategoryId] = useState<string>(
    editing?.categoryId != null ? String(editing.categoryId) : '',
  );
  const [paymentMethod, setPaymentMethod] = useState(editing?.paymentMethod ?? '');
  const [when, setWhen] = useState(editing ? isoToInput(editing.occurredAt) : nowLocalInput());
  const [isCredit, setIsCredit] = useState(editing?.type === 'credit');
  const [notes, setNotes] = useState(editing?.notes ?? '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateRow[] | null>(null);

  function isoToInput(iso: string): string {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function buildPayload(): ExpenseInput | null {
    const m = merchant.trim();
    const a = cleanAmountInput(amount);
    if (!m) {
      setError('צריך להזין בית עסק / תיאור');
      return null;
    }
    if (!a || Number(a.replace(',', '.')) <= 0) {
      setError('צריך להזין סכום תקין');
      return null;
    }
    if (!userId) {
      setError('בחרו משתמש (למעלה במסך הבית)');
      return null;
    }
    setError(null);
    return {
      merchant: m,
      amount: a,
      type: isCredit ? 'credit' : 'charge',
      userId,
      categoryId: categoryId === '' ? null : Number(categoryId),
      paymentMethod: paymentMethod.trim() || null,
      occurredAt: localInputToISO(when),
      notes: notes.trim() || null,
    };
  }

  async function save(force = false) {
    const payload = buildPayload();
    if (!payload) return;
    setSaving(true);
    try {
      // אזהרת כפילות לפני שמירה (לא במחיקה עצמה של אותה עסקה)
      if (!force) {
        const res = await api.checkDuplicate(payload.merchant, payload.amount);
        const others = res.duplicates.filter((d) => d.id !== editing?.id);
        if (others.length > 0) {
          setDuplicates(others);
          setSaving(false);
          return;
        }
      }
      if (editing) {
        await api.updateExpense(editing.id, payload);
      } else {
        await api.createExpense(payload);
      }
      await refresh();
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בשמירה');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!editing) return;
    if (!window.confirm('למחוק את העסקה? לא ניתן לשחזר.')) return;
    setSaving(true);
    try {
      await api.deleteExpense(editing.id);
      await refresh();
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה במחיקה');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="pb-safe relative max-h-[92dvh] overflow-y-auto rounded-t-3xl bg-white p-5 dark:bg-slate-900">
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-200 dark:bg-slate-700" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{editing ? 'עריכת עסקה' : 'הוספת הוצאה'}</h2>
          <button onClick={onClose} className="text-2xl leading-none text-slate-400" aria-label="סגירה">
            ×
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {/* סוג: חיוב / זיכוי */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setIsCredit(false)}
              className={`rounded-xl py-2.5 text-sm font-semibold ${
                !isCredit
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              הוצאה
            </button>
            <button
              onClick={() => setIsCredit(true)}
              className={`rounded-xl py-2.5 text-sm font-semibold ${
                isCredit
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              זיכוי / החזר ↩
            </button>
          </div>

          <Field label="סכום (₪) *">
            <input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="12.50"
              className={inputCls}
            />
          </Field>

          <Field label="בית עסק / תיאור *">
            <input
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              placeholder="לדוגמה: רמי לוי"
              className={inputCls}
            />
          </Field>

          <Field label="קטגוריה">
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputCls}>
              <option value="">ללא / לאסף אוטומטית</option>
              {state?.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="אמצעי תשלום">
            <input
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              placeholder="Apple Pay / אשראי / מזומן"
              className={inputCls}
            />
          </Field>

          <Field label="תאריך וშעה">
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={inputCls} />
          </Field>

          <Field label="הערות">
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="לא חובה"
              className={inputCls}
            />
          </Field>

          {/* אזהרת כפילות */}
          {duplicates && duplicates.length > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-700 dark:bg-amber-950/40">
              <div className="mb-1 text-sm font-semibold text-amber-800 dark:text-amber-300">
                ⚠️ נמצאו עסקאות דומות לאחרונה:
              </div>
              <ul className="mb-2 flex flex-col gap-1 text-xs text-amber-800 dark:text-amber-300">
                {duplicates.map((d) => (
                  <li key={d.id}>
                    {d.merchant} · {formatAgorot(d.amountAgorot)} · {d.userName ?? 'לא צוין'} ·{' '}
                    {formatDateTime(d.occurredAt)}
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setDuplicates(null);
                    void save(true);
                  }}
                  className="flex-1 rounded-xl bg-amber-600 py-2 text-sm font-semibold text-white"
                >
                  כן, זו עסקה אחרת – שמרו
                </button>
                <button
                  onClick={() => setDuplicates(null)}
                  className="flex-1 rounded-xl bg-white py-2 text-sm font-semibold text-amber-800 dark:bg-slate-800 dark:text-amber-300"
                >
                  ביטול
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            onClick={() => void save(false)}
            disabled={saving}
            className="mt-1 rounded-2xl bg-indigo-600 py-3 font-bold text-white active:scale-[0.98] disabled:opacity-50"
          >
            {saving ? 'שומר…' : editing ? 'שמירת שינויים' : 'הוספת עסקה'}
          </button>

          {editing && (
            <button
              onClick={() => void remove()}
              disabled={saving}
              className="rounded-2xl py-2.5 text-sm font-semibold text-rose-600 dark:text-rose-400"
            >
              מחיקת עסקה
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[15px] outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
      {children}
    </label>
  );
}