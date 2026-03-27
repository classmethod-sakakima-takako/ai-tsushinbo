import type { Page } from '../types'

interface Props {
  current: Page
  onChange: (p: Page) => void
  userName: string
}

const NAV: { id: Page; icon: string; label: string }[] = [
  { id: 'summary',  icon: 'dashboard',    label: '全社サマリー' },
  { id: 'personal', icon: 'person',       label: '個人ダッシュボード' },
  { id: 'record',   icon: 'history_edu',  label: '作業記録' },
  { id: 'team',     icon: 'group_work',   label: 'チーム比較' },
]

export function Sidebar({ current, onChange, userName }: Props) {
  const initial = userName.charAt(0).toUpperCase()

  return (
    <aside className="h-screen w-64 fixed left-0 top-0 bg-primary-container shadow-2xl flex flex-col py-6 px-4 z-50 font-headline">
      <div className="mb-10 px-2">
        <h1 className="text-xl font-bold tracking-tight text-white">AIの通信簿</h1>
        <p className="text-xs text-on-primary-container opacity-80 font-label mt-0.5">Editorial Intelligence</p>
      </div>

      <nav className="flex-1 space-y-1">
        {NAV.map(({ id, icon, label }) => (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-all duration-200 text-sm text-left ${
              current === id
                ? 'bg-white/10 text-white'
                : 'text-slate-300/70 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className={`material-symbols-outlined text-lg ${current === id ? 'text-secondary-fixed' : ''}`}>
              {icon}
            </span>
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-auto pt-6 border-t border-white/10 space-y-4">
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center text-primary font-bold font-headline text-sm flex-shrink-0">
            {initial}
          </div>
          <div>
            <p className="text-white text-sm font-bold">{userName}</p>
            <p className="text-slate-400 text-[10px]">classmethod.jp</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
