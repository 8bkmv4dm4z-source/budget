import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useApp } from '../App';
import { daysBetween } from '../lib/dates';
import { formatAgorot, formatDate, formatPeriod } from '../lib/format';
import type { StatsResponse } from '../types';

export default function Stats() {
  const { state } = useApp();
  const budget = state?.budget ?? null;

  const [from, setFrom] = useState<string>(budget?.startDate ?? '');
  const [to, setTo] = useState<string>(budget?.endDate ?? '');
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (budget && !from) {
      setFrom(budget.startDate);
      setTo(budget.endDate);
    }
  }, [budget]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const s = await api.stats(from || undefined, to || undefined);
      setStats(s);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בטעינת הסטטיסטיקות');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!budget && !stats) {
    return <div className="py-10 text-center text-sm text-slate-400">אין עדיין נתונים להצגה</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">סטטיסטיקות</h1>

      {/* טווח תאריכים */}
      <div className="flex items-center gap-2 text-xs">
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={dateCls} aria-label="מתאריך" />
        <span className="text-slate-400">→</span>
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={dateCls} aria-label="עד תאריך" />
        {budget && (
          <button
            onClick={() => {
              setFrom(budget.startDate);
              setTo(budget.endDate);
            }}
            className="rounded-full bg-slate-200 px-3 py-1.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
          >
            תקופת התקציב
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}
      {loading && !stats ? (
        <div className="py-10 text-center text-slate-400">טוען…</div>
      ) : stats ? (
        <>
          {/* תחזית */}
          {stats.forecast && budget?.state && (
            <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-900">
              <div className="mb-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
                תחזית לסוף התקופה ({budget.state.daysLeft} ימים נותרו)
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <ForecastCell label="ממוצע יומי" value={formatAgorot(stats.forecast.avgPerDayAgorot)} />
                <ForecastCell label="צריכה משוערת" value={formatAgorot(stats.forecast.projectedSpendAgorot)} />
                <ForecastCell
                  label="יתרה צפויה"
                  value={formatAgorot(stats.forecast.projectedEndBalanceAgorot)}
                  tone={stats.forecast.projectedEndBalanceAgorot >= 0 ? 'good' : 'bad'}
                />
              </div>
            </section>
          )}

          {/* גרף תקציב מצטבר: תוכנן מול בפועל */}
          {budget && <CumulativeSection stats={stats} />}

          {/* השוואה לתקופה הקודמת */}
          {stats.previousPeriod && (
            <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-900">
              <div className="mb-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
                השוואה לתקופה הקודמת
              </div>
              <div className="text-[11px] text-slate-400">
                {formatPeriod(stats.previousPeriod.startDate, stats.previousPeriod.endDate)}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 py-2 dark:bg-slate-800/60">
                  <div className="text-[11px] text-slate-400">בתקופה הקודמת</div>
                  <div className="text-sm font-bold">{formatAgorot(stats.previousPeriod.spentAgorot)}</div>
                </div>
                <div className="rounded-xl bg-slate-50 py-2 dark:bg-slate-800/60">
                  <div className="text-[11px] text-slate-400">בתקופה הנוכחית</div>
                  <div className="text-sm font-bold">
                    {formatAgorot(budget?.state?.spentAgorot ?? stats.totals.charge - stats.totals.credit)}
                  </div>
                </div>
              </div>
              <DeltaLine current={budget?.state?.spentAgorot ?? stats.totals.charge - stats.totals.credit} previous={stats.previousPeriod.spentAgorot} />
            </section>
          )}

          {/* גרף הוצאה יומית */}
          <DailyBarsSection stats={stats} />

          {/* פילוחים */}
          <BarList
            title="לפי קטגוריה"
            rows={stats.byCategory.map((r) => ({
              key: String(r.categoryId ?? 'none'),
              label: `${r.emoji ?? '🏷️'} ${r.name ?? 'לא מסווג'}`,
              total: r.total,
            }))}
          />
          <BarList
            title="לפי משתמש"
            rows={stats.byUser.map((r) => ({ key: r.userId ?? 'x', label: r.name ?? 'לא צוין', total: r.total }))}
          />
          <BarList
            title="לפי אמצעי תשלום"
            rows={stats.byPayment.map((r) => ({
              key: r.paymentMethod ?? 'x',
              label: r.paymentMethod ?? 'לא צוין',
              total: r.total,
            }))}
          />
          <BarList
            title="לפי מקור"
            rows={stats.bySource.map((r) => ({
              key: r.source ?? 'x',
              label: r.source === 'apple_pay' ? '📱 אוטומטי (Apple Pay)' : '✍️ ידני',
              total: r.total,
            }))}
          />

          {/* סיכום טווח */}
          <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-900 text-center">
            <div className="text-[11px] text-slate-400">
              סה"כ בתקופה {formatDate(stats.from)} – {formatDate(stats.to)}
            </div>
            <div className="mt-1 flex items-center justify-center gap-6">
              <div>
                <div className="text-[11px] text-slate-400">הוצאות</div>
                <div className="text-lg font-bold">{formatAgorot(stats.totals.charge)}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">זיכויים</div>
                <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {formatAgorot(stats.totals.credit)}
                </div>
              </div>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}

function ForecastCell({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="rounded-xl bg-slate-50 px-2 py-2 dark:bg-slate-800/60">
      <div className="text-[11px] text-slate-400">{label}</div>
      <div
        className={`mt-0.5 text-sm font-bold ${
          tone === 'good'
            ? 'text-emerald-600 dark:text-emerald-400'
            : tone === 'bad'
              ? 'text-rose-600 dark:text-rose-400'
              : ''
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function DeltaLine({ current, previous }: { current: number; previous: number }) {
  if (previous === 0) return null;
  const diff = current - previous;
  const pct = Math.round((diff / Math.abs(previous)) * 100);
  const better = diff <= 0;
  return (
    <div
      className={`mt-2 rounded-xl px-3 py-2 text-center text-xs font-semibold ${
        better
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
      }`}
    >
      {better ? '📉' : '📈'} {Math.abs(pct)}% {better ? 'פחות' : 'יותר'} מתקופה קודמת
    </div>
  );
}

/** גרף קווי: תקציב מצטבר מתוכנן מול צריכה בפועל */
function CumulativeSection({ stats }: { stats: StatsResponse }) {
  const { state } = useApp();
  const budget = state?.budget;
  if (!budget?.state) return null;

  const st = budget.state;
  const totalDays = st.totalDays;
  const days = daysBetween(budget.startDate, budget.endDate);
  const todayIdx = Math.min(totalDays - 1, st.elapsedDays - 1);

  // מסלול מתוכנן: קו ישר מ‑0 עד התקציב המלא
  const planned: number[] = [];
  for (let i = 0; i < totalDays; i++) {
    planned.push(Math.floor((st.totalAgorot * (i + 1)) / totalDays));
  }

  // צריכה מצטברת בפועל (עד היום בלבד)
  const netByDay = new Map<string, number>();
  for (const d of stats.byDay) netByDay.set(d.date, d.charge - d.credit);
  let acc = 0;
  const actual: Array<number | null> = [];
  for (let i = 0; i < totalDays; i++) {
    if (i > todayIdx) {
      actual.push(null);
      continue;
    }
    acc += netByDay.get(days[i]) ?? 0;
    actual.push(acc);
  }

  const W = 320;
  const H = 150;
  const PAD = 10;
  const maxY = Math.max(st.totalAgorot, ...actual.map((v) => v ?? 0), 1);
  const x = (i: number) => PAD + (i / Math.max(1, totalDays - 1)) * (W - 2 * PAD);
  const y = (v: number) => H - PAD - (v / maxY) * (H - 2 * PAD);

  const plannedPts = planned.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const actualPts = actual
    .map((v, i) => (v == null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`))
    .filter((p): p is string => p != null)
    .join(' ');

  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-900">
      <div className="mb-1 text-sm font-semibold text-slate-500 dark:text-slate-400">
        תקציב מצטבר: מתוכנן מול בפועל
      </div>
      <div className="mb-2 flex gap-4 text-[11px] text-slate-400">
        <span>— סרגל חותך = תוכנן</span>
        <span className="text-indigo-500">— קו רציף = בפועל</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="גרף תקציב מצטבר">
        {/* קו אפס */}
        <line x1={PAD} y1={y(0)} x2={W - PAD} y2={y(0)} stroke="#cbd5e1" strokeWidth="1" />
        <polyline points={plannedPts} fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 4" />
        <polyline points={actualPts} fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinejoin="round" />
        {/* נקודת "היום" */}
        {actual[todayIdx] != null && (
          <circle cx={x(todayIdx)} cy={y(actual[todayIdx] as number)} r="3.5" fill="#6366f1" />
        )}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400">
        <span>{formatDate(budget.startDate)}</span>
        <span>{formatDate(budget.endDate)}</span>
      </div>
    </section>
  );
}

/** גרף עמודות הוצאה יומית */
function DailyBarsSection({ stats }: { stats: StatsResponse }) {
  if (stats.byDay.length === 0) return null;

  const W = 320;
  const H = 120;
  const PAD = 6;
  const values = stats.byDay.map((d) => d.charge - d.credit);
  const maxV = Math.max(1, ...values.map((v) => Math.abs(v)));
  const slot = (W - 2 * PAD) / values.length;
  const barW = Math.max(3, slot * 0.62);

  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-900">
      <div className="mb-2 text-sm font-semibold text-slate-500 dark:text-slate-400">הוצאה יומית</div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="גרף הוצאות יומיות">
        <line x1={PAD} y1={H / 2} x2={W - PAD} y2={H / 2} stroke="#cbd5e1" strokeWidth="1" />
        {values.map((v, i) => {
          const cx = PAD + i * slot + slot / 2;
          const h = (Math.abs(v) / maxV) * (H / 2 - PAD);
          const neg = v < 0;
          return (
            <rect
              key={stats.byDay[i].date}
              x={cx - barW / 2}
              y={neg ? H / 2 : H / 2 - h}
              width={barW}
              height={Math.max(1.5, h)}
              rx={2}
              fill={neg ? '#10b981' : '#f43f5e'}
              opacity={0.85}
            >
              <title>
                {formatDate(stats.byDay[i].date)}: {formatAgorot(v)}
              </title>
            </rect>
          );
        })}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400">
        <span>{formatDate(stats.byDay[0].date)}</span>
        <span>{formatDate(stats.byDay[stats.byDay.length - 1].date)}</span>
      </div>
    </section>
  );
}

function BarList({ title, rows }: { title: string; rows: Array<{ key: string; label: string; total: number }> }) {
  const visible = rows.filter((r) => r.total !== 0);
  if (visible.length === 0) return null;
  const max = Math.max(...visible.map((r) => r.total));
  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-900">
      <div className="mb-2 text-sm font-semibold text-slate-500 dark:text-slate-400">{title}</div>
      <div className="flex flex-col gap-2">
        {visible.map((r) => (
          <div key={r.key} className="flex items-center gap-2">
            <div className="w-28 shrink-0 truncate text-xs">{r.label}</div>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-indigo-500"
                style={{ width: `${Math.max(3, Math.round((r.total / max) * 100))}%` }}
              />
            </div>
            <div className="w-20 shrink-0 text-left text-xs font-semibold" style={{ direction: 'ltr' }}>
              {formatAgorot(r.total)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const dateCls =
  'rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300';