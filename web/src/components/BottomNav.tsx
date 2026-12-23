import { useApp, type Tab } from '../App';

const tabs: Array<{ id: Tab; label: string; icon: string }> = [
  { id: 'home', label: 'בית', icon: '🏠' },
  { id: 'expenses', label: 'עסקאות', icon: '🧾' },
  { id: 'add', label: 'הוספה', icon: '➕' },
  { id: 'stats', label: 'סטטיסטיקות', icon: '📊' },
  { id: 'settings', label: 'הגדרות', icon: '⚙️' },
];

export default function BottomNav({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map((t) => {
          const active = tab === t.id;
          if (t.id === 'add') {
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="flex flex-col items-center gap-0.5 py-2"
                aria-label={t.label}
              >
                <span className="-mt-4 flex h-13 w-13 items-center justify-center rounded-full bg-indigo-600 text-2xl text-white shadow-lg shadow-indigo-600/30 active:scale-95">
                  {t.icon}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">{t.label}</span>
              </button>
            );
          }
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-col items-center gap-0.5 py-2.5 ${
                active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              <span className="text-xl leading-none">{t.icon}</span>
              <span className="text-[11px] font-medium">{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}