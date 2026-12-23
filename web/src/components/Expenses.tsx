import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useApp } from '../App';
import UserBadge from './UserBadge';
import { formatAgorot, formatAgorotSigned, formatDate, formatDateTime } from '../lib/format';
import type { ExpenseRow } from '../types';

interface Filters {
  userId: string;
  categoryId: string;
  source: string;
  type: string;
  from: string;
  to: string;
  q: string;
}

const emptyFilters: Filters = { userId: '', categoryId: '', source: '', type: '', from: '', to: '', q: '' };

export default function Expenses() {
  const { state, openAdd } = useApp();
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [rows, setRows] = useState<ExpenseRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.expenses({
        userId: filters.userId,
        categoryId: filters.categoryId,
        source: filters.source,
        type: filters.type,
        from: filters.from,
        to: filters.to,
        q: filters.q,
      });
      setRows(res.expenses);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בטעינה');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    // debounce קטן בשביל חיפוש
    const t = setTimeout(() => void load(), 200);
    return () => clearTimeout(t);
  }, [load]);

  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));

  const anyFilter = Object.values(filters).some((v) => v !== '');

  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-xl font-bold">עסקאות</h1>

      {/* חיפוש */}
      <input
        value={filters.q}
        onChange={(e) => set({ q: e.target.value })}
        placeholder="🔍 חיפוש בית עסק או הערה…"
        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[15px] outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900"
      />

      {/* סינונים */}
      <div className="flex flex-wrap gap-1.5 text-xs">
        <select value={filters.userId} onChange={(e) => set({ userId: e.target.value })} className={selectCls}>
          <option value="">כל המשתמשים</option>
          {state?.users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <select
          value={filters.categoryId}
          onChange={(e) => set({ categoryId: e.target.value })}
          className={selectCls}
        >
          <option value="">כל הקטגוריות</option>
          {state?.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.emoji} {c.name}
            </option>
          ))}
        </select>
        <select value={filters.source} onChange={(e) => set({ source: e.target.value })} className={selectCls}>
          <option value="">כל המקורות</option>
          <option value="apple_pay">אוטומטי (Apple Pay)</option>
          <option value="manual">ידני</option>
        </select>
        <select value={filters.type} onChange={(e) => set({ type: e.target.value })} className={selectCls}>
          <option value="">הכל</option>
          <option value="charge">הוצאות</option>
          <option value="credit">זיכויים</option>
        </select>
        <input
          type="date"
          value={filters.from}
          onChange={(e) => set({ from: e.target.value })}
          className={selectCls}
          aria-label="מתאריך"
        />
        <input
          type="date"
          value={filters.to}
          onChange={(e) => set({ to: e.target.value })}
          className={selectCls}
          aria-label="עד תאריך"
        />
        {anyFilter && (
          <button
            onClick={() => setFilters(emptyFilters)}
            className="rounded-full bg-slate-200 px-3 py-1.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
          >
            ניקוי ✕
          </button>
        )}
      </div>

      {/* רשימה */}
      {error && (
        <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading && !rows ? (
        <div className="py-10 text-center text-slate-400">טוען…</div>
      ) : rows && rows.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-400">לא נמצאו עסקאות תואמות</div>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows?.map((tx) => (
            <li key={tx.id} className="rounded-2xl bg-white p-3 shadow-sm dark:bg-slate-900">
              <button
                className="flex w-full items-center gap-3 text-right active:opacity-70"
                onClick={() => openAdd(tx)}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl dark:bg-slate-800">
                  {tx.categoryEmoji ?? '🧾'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-[15px] font-medium">{tx.merchant}</span>
                    <UserBadge name={tx.userName} />
                  </span>
                  <span className="block text-[11px] text-slate-400">
                    {formatDateTime(tx.occurredAt)}
                    {tx.categoryName ? ` · ${tx.categoryName}` : ''} ·{' '}
                    {tx.source === 'apple_pay' ? 'אוטומטי' : 'ידני'}
                    {tx.paymentMethod ? ` · ${tx.paymentMethod}` : ''}
                  </span>
                  {tx.notes && <span className="block truncate text-[11px] text-slate-400">💬 {tx.notes}</span>}
                </span>
                <span className="flex shrink-0 flex-col items-end">
                  <span
                    className={`text-[15px] font-bold ${
                      tx.type === 'credit' ? 'text-emerald-600 dark:text-emerald-400' : ''
                    }`}
                    style={{ direction: 'ltr' }}
                  >
                    {tx.type === 'credit' ? formatAgorotSigned(tx.amountAgorot) : formatAgorot(tx.amountAgorot)}
                  </span>
                  <span className="text-[10px] text-slate-300 dark:text-slate-600">
                    עריכה ›
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {rows && rows.length >= 500 && (
        <div className="py-2 text-center text-xs text-slate-400">מוצגות עד 500 העסקאות האחרונות</div>
      )}
    </div>
  );
}

const selectCls =
  'rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300';