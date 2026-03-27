import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { TeamData } from '../types'

const TASK_CONFIG: Record<string, { icon: string; iconBg: string; iconText: string; barClass: string; subtitle: string }> = {
  '議事録作成': { icon: 'record_voice_over', iconBg: 'bg-secondary/10',        iconText: 'text-secondary',                    barClass: 'bg-secondary',          subtitle: 'チーム全体で高い普及率です' },
  '資料作成':   { icon: 'description',       iconBg: 'bg-tertiary-fixed-dim/20', iconText: 'text-on-tertiary-container',         barClass: 'bg-tertiary-fixed-dim', subtitle: 'さらなる伸びしろがあります' },
  'メール返信': { icon: 'mail',              iconBg: 'bg-primary-fixed-dim/40',  iconText: 'text-on-primary-fixed-variant',      barClass: 'bg-primary-container',  subtitle: '活用の余地が大きいタスクです' },
  '調査・リサーチ': { icon: 'travel_explore', iconBg: 'bg-secondary-fixed/50',  iconText: 'text-on-secondary-fixed-variant',    barClass: 'bg-secondary-fixed-dim',subtitle: '専門的な活用が進んでいます' },
  'コード作成': { icon: 'code',              iconBg: 'bg-secondary/10',          iconText: 'text-secondary',                    barClass: 'bg-secondary',          subtitle: 'エンジニアで活発に活用中です' },
}
const DEFAULT_TASK_CONFIG = { icon: 'task_alt', iconBg: 'bg-secondary/10', iconText: 'text-secondary', barClass: 'bg-secondary', subtitle: '' }

function scoreToGrade(score: number): string {
  if (score >= 90) return 'A+'
  if (score >= 80) return 'A'
  if (score >= 70) return 'B'
  return 'C'
}

export function Team() {
  const [data, setData] = useState<TeamData | null>(null)

  useEffect(() => {
    api.getTeam().then(setData).catch(console.error)
  }, [])

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64 text-on-surface-variant font-body">
        <span className="material-symbols-outlined animate-spin mr-2">progress_activity</span>読み込み中...
      </div>
    )
  }

  const myRank = data.ranking.findIndex(r => r.is_me) + 1
  const topQuality = data.ranking.reduce((max, r) => r.avg_quality > max ? r.avg_quality : max, 0)
  const grade = scoreToGrade(topQuality)

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="flex flex-col md:flex-row items-end justify-between gap-8 mb-4">
        <div className="max-w-2xl">
          <h3 className="text-4xl font-headline font-extrabold tracking-tight mb-4 text-primary leading-tight">
            共創が生み出す<br /><span className="text-secondary">新しいスタンダード</span>
          </h3>
          <p className="text-on-surface-variant font-body leading-relaxed">
            チーム内でのAI活用ナレッジを共有し、全体の品質を底上げしましょう。
            {myRank > 0
              ? `あなたの今月の削減時間はチーム内${myRank}位です。`
              : 'まず1件記録してランキングに参加しましょう。'}
          </p>
        </div>
        <div className="bg-primary text-white p-6 rounded-2xl shadow-xl flex flex-col min-w-[180px] flex-shrink-0">
          <span className="text-xs font-label text-primary-fixed opacity-70">今月のチーム最高品質</span>
          <span className="text-4xl font-headline font-bold mt-2">{topQuality > 0 ? grade : '—'}</span>
          <div className="mt-4 flex items-center gap-1 text-secondary-fixed text-sm font-bold font-body">
            <span className="material-symbols-outlined text-sm">trending_up</span>
            <span>{topQuality > 0 ? `スコア ${topQuality}` : 'データなし'}</span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-12 gap-6">
        {/* Ranking */}
        <div className="col-span-12 lg:col-span-5 bg-surface-container-lowest p-8 rounded-2xl shadow-ambient-sm">
          <div className="flex justify-between items-center mb-8">
            <h4 className="text-xl font-headline font-bold">チーム内ランキング</h4>
            <span className="text-xs font-label text-on-surface-variant bg-surface-container-high px-3 py-1 rounded-full uppercase">Monthly</span>
          </div>
          <div className="space-y-1">
            {data.ranking.map((member, idx) => {
              const rank = idx + 1
              const maxScore = data.ranking[0] ? data.ranking[0].saved_hours + data.ranking[0].avg_quality / 10 : 1
              const myScore = member.saved_hours + member.avg_quality / 10
              const barWidth = Math.round((myScore / maxScore) * 100)
              const initial = member.name.charAt(0)

              return (
                <div key={member.email}
                  className={`flex items-center gap-4 p-4 rounded-xl transition-colors ${
                    member.is_me
                      ? 'bg-primary text-white shadow-xl scale-[1.02] relative overflow-hidden'
                      : 'hover:bg-surface-container-low'
                  }`}
                >
                  {member.is_me && (
                    <div className="absolute right-0 top-0 w-32 h-32 bg-white/5 rounded-full -translate-y-16 translate-x-16" />
                  )}
                  <span className={`w-8 text-2xl font-headline font-extrabold ${member.is_me ? 'text-secondary-fixed' : 'text-on-surface-variant/40'}`}>
                    {String(rank).padStart(2, '0')}
                  </span>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold font-headline text-sm ${
                    member.is_me ? 'bg-secondary-fixed text-primary' : 'bg-surface-container-high'
                  }`}>
                    {initial}
                  </div>
                  <div className="flex-1">
                    <p className={`font-bold font-body text-sm ${member.is_me ? 'text-white' : ''}`}>
                      {member.name}{member.is_me ? '（あなた）' : ''}
                    </p>
                    <p className={`text-[10px] font-label ${member.is_me ? 'text-primary-fixed-dim' : 'text-on-surface-variant'}`}>
                      削減時間: {member.saved_hours}h ／ 品質: {member.avg_quality}
                    </p>
                  </div>
                  <div className={`w-24 h-2 rounded-full overflow-hidden ${member.is_me ? 'bg-white/20' : 'bg-surface-container-high'}`}>
                    <div className={`h-full rounded-full ${member.is_me ? 'bg-secondary-fixed' : 'bg-secondary'}`}
                      style={{ width: `${barWidth}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Task utilization */}
        <div className="col-span-12 lg:col-span-7 bg-surface-container-low p-8 rounded-2xl relative overflow-hidden">
          <div className="relative z-10">
            <h4 className="text-xl font-headline font-bold mb-8">タスク別 AI 活用率</h4>
            <div className="grid grid-cols-2 gap-6">
              {data.task_utilization.map(t => {
                const cfg = TASK_CONFIG[t.task_type] ?? DEFAULT_TASK_CONFIG
                return (
                  <div key={t.task_type} className="bg-surface-container-lowest p-6 rounded-xl shadow-ambient-sm">
                    <div className="flex justify-between items-start mb-4">
                      <div className={`p-2 ${cfg.iconBg} ${cfg.iconText} rounded-lg`}>
                        <span className="material-symbols-outlined">{cfg.icon}</span>
                      </div>
                      <span className="text-2xl font-headline font-bold">{t.rate}%</span>
                    </div>
                    <p className="font-bold font-body text-sm mb-1">{t.task_type}</p>
                    {cfg.subtitle && (
                      <p className="text-[10px] text-on-surface-variant font-body mb-4">{cfg.subtitle}</p>
                    )}
                    <div className="h-1.5 w-full bg-surface-container-high rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${cfg.barClass}`} style={{ width: `${t.rate}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="absolute bottom-0 right-0 w-64 h-64 bg-secondary/5 rounded-full blur-3xl -mr-32 -mb-32" />
        </div>

        {/* Knowledge Horizon */}
        <div className="col-span-12 mt-2">
          <div className="bg-gradient-to-br from-primary-container to-primary p-10 rounded-3xl relative overflow-hidden shadow-2xl">
            <div className="relative z-10 flex flex-col lg:flex-row items-center gap-12">
              <div className="lg:w-1/2">
                <h4 className="text-3xl font-headline font-bold text-white mb-6">Knowledge Horizon</h4>
                <p className="text-primary-fixed text-lg font-body leading-relaxed mb-8">
                  チームのナレッジを共有することで、AI活用の質を組織全体で向上させましょう。ベストプラクティスのプロンプト集が全社展開の鍵になります。
                </p>
                <div className="flex gap-4 flex-wrap">
                  <button className="px-8 py-3 bg-secondary-container text-on-secondary-container rounded-full font-headline font-bold shadow-lg transition-transform active:scale-95">
                    ナレッジを共有する
                  </button>
                  <button className="px-8 py-3 bg-white/10 text-white border border-white/20 rounded-full font-headline font-bold hover:bg-white/20 transition-all">
                    全ナレッジを見る
                  </button>
                </div>
              </div>
              <div className="lg:w-1/2 grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                <div className="bg-white/10 backdrop-blur-md p-5 rounded-2xl border border-white/10">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="material-symbols-outlined text-secondary-fixed">auto_awesome</span>
                    <span className="text-xs font-label font-bold text-white uppercase tracking-tighter">New Insight</span>
                  </div>
                  <p className="text-white text-sm font-headline font-bold mb-1">社内Wiki 自動更新ボット</p>
                  <p className="text-white/60 text-[10px] font-body">作成者: 田中 一郎</p>
                </div>
                <div className="bg-white/10 backdrop-blur-md p-5 rounded-2xl border border-white/10">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="material-symbols-outlined text-tertiary-fixed-dim">tips_and_updates</span>
                    <span className="text-xs font-label font-bold text-white uppercase tracking-tighter">Top Rated</span>
                  </div>
                  <p className="text-white text-sm font-headline font-bold mb-1">議事録構造化プロンプト</p>
                  <p className="text-white/60 text-[10px] font-body">作成者: 佐藤 美咲</p>
                </div>
              </div>
            </div>
            <div className="absolute top-0 right-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl -mr-48 -mt-48" />
          </div>
        </div>
      </div>

    </div>
  )
}
