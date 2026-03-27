import type { Page } from '../types'

const PAGE_META: Record<Page, { subtitle: string; title: string }> = {
  summary:  { subtitle: '全社 / 2026年3月',   title: '全社 AI 活用サマリー' },
  personal: { subtitle: '個人 / 2026年3月',   title: '個人ダッシュボード' },
  record:   { subtitle: '作業記録 / 今日',     title: '作業記録を追加' },
  team:     { subtitle: 'チーム / 2026年3月', title: 'チーム比較' },
}

export function Header({ current }: { current: Page }) {
  const { subtitle, title } = PAGE_META[current]
  return (
    <header className="fixed top-0 right-0 w-[calc(100%-16rem)] z-40 glass-nav border-b border-slate-200/40 flex justify-between items-center px-8 h-20">
      <div className="flex flex-col">
        <span className="text-xs font-label uppercase tracking-widest text-on-surface-variant/60">{subtitle}</span>
        <h2 className="text-xl font-headline font-extrabold text-primary">{title}</h2>
      </div>
    </header>
  )
}
