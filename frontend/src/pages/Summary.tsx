import { useEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import type { SummaryData } from '../types'

function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = useState(0)
  const rafRef = useRef<number>(0)
  useEffect(() => {
    if (target === 0) { setValue(0); return }
    cancelAnimationFrame(rafRef.current)
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3) // ease-out cubic
      setValue(target * eased)
      if (p < 1) rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [target, duration])
  return value
}

export function Summary() {
  const [data, setData] = useState<SummaryData | null>(null)

  useEffect(() => {
    api.getSummary().then(setData).catch(console.error)
  }, [])

  const animHours   = useCountUp(data?.total_saved_hours   ?? 0, 1000)
  const animRate    = useCountUp(data?.ai_usage_rate        ?? 0,  900)
  const animQuality = useCountUp(data?.avg_quality_score    ?? 0,  800)
  const animCost    = useCountUp(data?.cost_reduction_m_yen ?? 0, 1100)

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64 text-on-surface-variant font-body">
        <span className="material-symbols-outlined animate-spin mr-2">progress_activity</span>読み込み中...
      </div>
    )
  }

  const maxSaved = Math.max(...data.job_breakdown.map(j => j.saved_minutes), 1)

  // Bar width: longest bar = 88%, scale others proportionally (minimum 10% for visibility)
  const barWidth = (minutes: number) =>
    Math.round((minutes / maxSaved) * 78) + 10

  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="flex justify-between items-end">
        <div>
          <span className="text-secondary font-label font-semibold tracking-wider uppercase text-xs">
            Term: 2026 Q1 Overview
          </span>
          <h3 className="text-4xl font-headline font-bold text-primary mt-2">全社 AI 活用サマリー</h3>
          <p className="text-on-surface-variant font-body text-sm mt-1">
            対象：社員 {data.total_users} 名 ／ 2026年3月集計
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-surface-container-low rounded-lg text-sm font-body text-on-surface-variant shadow-ambient-sm">
          <span className="material-symbols-outlined text-sm">calendar_today</span>2026年3月1日 – 31日
        </div>
      </section>

      {/* KPI 4枚 */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-6">

        {/* 総削減時間 */}
        <div className="bg-surface-container-lowest p-8 rounded-xl shadow-ambient-sm hover:shadow-ambient transition-shadow relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined" style={{ fontSize: '4rem' }}>timer</span>
          </div>
          <p className="text-sm font-label text-on-surface-variant mb-1">総削減時間</p>
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-headline font-bold text-primary tracking-tight">
              {animHours.toFixed(1)}
            </span>
            <span className="text-lg font-headline font-bold text-primary-container">h</span>
          </div>
          <div className="mt-4 flex items-center gap-1 text-secondary font-semibold text-sm">
            <span className="material-symbols-outlined text-sm">trending_up</span>
            <span>先月比 +12.5%</span>
          </div>
        </div>

        {/* AI 活用率 */}
        <div className="bg-surface-container-lowest p-8 rounded-xl shadow-ambient-sm hover:shadow-ambient transition-shadow">
          <p className="text-sm font-label text-on-surface-variant mb-1">AI 活用率</p>
          <div className="flex items-baseline gap-1">
            <span className="text-5xl font-headline font-bold text-primary tracking-tight">
              {Math.round(animRate)}
            </span>
            <span className="text-lg font-headline font-bold text-primary-container">%</span>
          </div>
          <div className="mt-6 h-1.5 w-full bg-surface-container-high rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-secondary to-secondary-container rounded-full transition-all duration-700"
              style={{ width: `${data.ai_usage_rate}%` }}
            />
          </div>
          <div className="mt-3 flex items-center gap-1 text-secondary font-semibold text-sm">
            <span className="material-symbols-outlined text-sm">trending_up</span>
            <span>+5pt</span>
          </div>
        </div>

        {/* 平均品質スコア — HTML と同じ構造（ghost icon なし、unit は text-sm text-on-surface-variant） */}
        <div className="bg-surface-container-lowest p-8 rounded-xl shadow-ambient-sm hover:shadow-ambient transition-shadow">
          <p className="text-sm font-label text-on-surface-variant mb-1">平均品質スコア</p>
          <div className="flex items-baseline gap-1">
            <span className="text-5xl font-headline font-bold text-primary tracking-tight">
              {Math.round(animQuality)}
            </span>
            <span className="text-sm font-headline font-bold text-on-surface-variant">/ 100</span>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span className="px-2 py-0.5 bg-secondary/10 text-secondary text-xs font-bold rounded font-label">
              High Quality
            </span>
          </div>
        </div>

        {/* コスト削減試算 */}
        <div className="bg-primary-container p-8 rounded-xl shadow-xl relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 opacity-10">
            <span className="material-symbols-outlined text-white" style={{ fontSize: '8rem' }}>payments</span>
          </div>
          <p className="text-sm font-label text-on-primary-container mb-1">コスト削減試算</p>
          <div className="flex items-baseline gap-1">
            <span className="text-xs font-headline font-bold text-white">¥</span>
            <span className="text-5xl font-headline font-bold text-white tracking-tight">
              {animCost.toFixed(1)}
            </span>
            <span className="text-lg font-headline font-bold text-white">M</span>
          </div>
          <p className="mt-4 text-xs text-on-primary-container leading-relaxed font-body">
            AI導入による業務効率化を<br />人件費換算した推計値です。
          </p>
        </div>
      </section>

      {/* 職種別削減時間 + マトリクス */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-8">

        {/* 職種別削減時間バーチャート */}
        <div className="lg:col-span-3 bg-surface-container-lowest p-8 rounded-xl shadow-ambient-sm">
          <div className="flex justify-between items-center mb-8">
            <h4 className="text-lg font-headline font-semibold text-primary">
              職種別削減時間（月間合計）
            </h4>
            <button className="text-on-surface-variant hover:text-primary transition-colors">
              <span className="material-symbols-outlined">more_horiz</span>
            </button>
          </div>
          <div className="space-y-5">
            {data.job_breakdown.map(j => (
              <div key={j.job_type} className="space-y-2">
                <div className="flex justify-between text-sm font-body">
                  <span className="font-medium">{j.job_type}</span>
                  <span className="font-bold">{Math.round(j.saved_minutes / 60).toLocaleString()}h</span>
                </div>
                <div className="h-10 w-full bg-surface-container-low rounded-lg overflow-hidden">
                  <div
                    className="h-full bg-primary-container rounded-lg flex items-center px-4 transition-all duration-700"
                    style={{ width: `${barWidth(j.saved_minutes)}%` }}
                  >
                    <span className="text-[10px] text-white/60 font-label">
                      Index: {j.index}x
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 速さ × 質 マトリクス */}
        <div className="lg:col-span-2 bg-surface-container-lowest p-8 rounded-xl shadow-ambient-sm flex flex-col">
          <div className="mb-5">
            <h4 className="text-lg font-headline font-semibold text-primary">速さ × 質のマトリクス</h4>
            <p className="text-xs text-on-surface-variant mt-1 font-body">
              全社 {data.total_users} 名のパフォーマンス分布
            </p>
          </div>

          {/* 上段ラベル */}
          <div className="grid grid-cols-2 gap-3 mb-1">
            <div className="text-center">
              <span className="font-label text-on-surface-variant" style={{ fontSize: 8, opacity: 0.6 }}>
                質高・速さ低
              </span>
            </div>
            <div className="text-center">
              <span className="font-label font-bold" style={{ fontSize: 8, color: '#004e59' }}>
                質高・速さ高
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 flex-1">
            <MatrixCell bg="#dfe0ff" label="効率化の余地"    count={data.matrix.efficiency_gap} textColor="#39427d" />
            <MatrixCell bg="#a1efff" label="ベストプラクティス" count={data.matrix.best}          textColor="#004e59" />
            <MatrixCell bg="#edecff" label="活用途上"        count={data.matrix.developing}     textColor="#464650" />
            <MatrixCell bg="#ffb870" label="品質改善余地"    count={data.matrix.quality_gap}    textColor="#693c00" />
          </div>

          {/* 下段ラベル */}
          <div className="grid grid-cols-2 gap-3 mt-1">
            <div className="text-center">
              <span className="font-label text-on-surface-variant" style={{ fontSize: 8, opacity: 0.6 }}>
                質低・速さ低
              </span>
            </div>
            <div className="text-center">
              <span className="font-label text-on-surface-variant" style={{ fontSize: 8, opacity: 0.6 }}>
                質低・速さ高
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* AI Mentality Insight */}
      <section className="bg-surface-container-low rounded-xl p-8 relative overflow-hidden shadow-ambient-sm">
        <div className="flex items-start gap-6">
          <div className="bg-primary-container text-white p-4 rounded-xl shadow-lg flex-shrink-0">
            <span className="material-symbols-outlined text-3xl">lightbulb</span>
          </div>
          <div className="space-y-3">
            <h4 className="text-xl font-headline font-bold text-primary">AI Mentality Insight</h4>
            <p className="text-on-surface-variant leading-relaxed font-body max-w-3xl">
              エンジニア部門でのAI活用率が目標を15%上回り、全体のROIを牽引しています。一方で管理部門では速さは向上しているものの品質スコアが横ばいであり、
              <span className="font-bold text-primary underline decoration-secondary-container decoration-4">
                プロンプト・エンジニアリングの再研修
              </span>
              による品質の底上げがQ2の重要課題となります。
            </p>
            <button className="text-sm font-bold text-secondary hover:underline flex items-center gap-1 font-body">
              詳細な分析レポートを見る
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

function MatrixCell({ bg, label, count, textColor }: {
  bg: string; label: string; count: number; textColor: string
}) {
  return (
    <div className="rounded-xl p-4 flex flex-col" style={{ background: bg }}>
      <span className="font-label font-bold mb-1"
        style={{ fontSize: 8, color: textColor, letterSpacing: '0.04em' }}>
        {label}
      </span>
      <span className="font-headline font-bold"
        style={{ fontSize: 28, color: textColor, lineHeight: 1 }}>
        {count}
      </span>
      <span className="font-body mt-1" style={{ fontSize: 10, color: textColor }}>名</span>
    </div>
  )
}
