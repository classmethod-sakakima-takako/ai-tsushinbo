import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { PersonalData } from '../types'

const TASK_ICON: Record<string, string> = {
  '資料作成': 'description',
  'コード作成': 'code',
  'メール返信': 'mail',
  '調査・リサーチ': 'search',
  '議事録作成': 'record_voice_over',
  'その他': 'more_horiz',
}

export function Personal() {
  const [data, setData] = useState<PersonalData | null>(null)
  const [advice, setAdvice] = useState<string>('')
  const [metaphor, setMetaphor] = useState<{ expression: string; icon: string } | null>(null)

  useEffect(() => {
    api.getPersonal().then(setData).catch(console.error)
    api.getAdvice().then(r => setAdvice(r.advice)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!data || data.total_saved_hours <= 0) return
    const minutes = Math.round(data.total_saved_hours * 60)
    api.getMetaphor(minutes).then(setMetaphor).catch(() => {})
  }, [data?.total_saved_hours])

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64 text-on-surface-variant font-body">
        <span className="material-symbols-outlined animate-spin mr-2">progress_activity</span>読み込み中...
      </div>
    )
  }

  const maxSaved = Math.max(...(data.monthly_trend.map(t => t.saved_hours)), 1)
  const maxQuality = 100

  return (
    <div className="space-y-10">
      {/* Hero stats */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-8 bg-primary-container text-white rounded-xl p-8 flex flex-col justify-between relative overflow-hidden shadow-xl">
          <div className="relative z-10">
            <span className="text-on-primary-container text-sm font-label font-bold uppercase tracking-wider">今月の累計削減時間</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-7xl font-headline font-extrabold">{data.total_saved_hours}</span>
              <span className="text-2xl font-headline font-bold opacity-60">h</span>
            </div>
            <p className="text-primary-fixed text-sm font-body mt-2 opacity-80">{data.total_records}件の記録から積み上げ</p>
            <div className="mt-8 flex items-center gap-4 bg-white/10 backdrop-blur-md rounded-lg p-4 border border-white/5 inline-flex">
              <div className="w-12 h-12 rounded-full bg-secondary-fixed text-primary flex items-center justify-center">
                <span className={`material-symbols-outlined ${!metaphor && data.total_saved_hours > 0 ? 'animate-pulse opacity-40' : ''}`}>
                  {metaphor?.icon ?? 'local_cafe'}
                </span>
              </div>
              <div>
                <p className="text-xs font-label text-primary-fixed opacity-80">自由になった時間</p>
                {metaphor ? (
                  <p className="text-lg font-headline font-bold">{metaphor.expression}のゆとり</p>
                ) : data.total_saved_hours > 0 ? (
                  <p className="text-lg font-headline font-bold opacity-40 animate-pulse">生成中...</p>
                ) : (
                  <p className="text-lg font-headline font-bold">まだ記録がありません</p>
                )}
              </div>
            </div>
          </div>
          <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-secondary-fixed/10 rounded-full blur-[100px]" />
        </div>

        <div className="md:col-span-4 bg-surface-container-lowest rounded-xl p-8 flex flex-col items-center justify-center text-center shadow-ambient-sm">
          <span className="text-on-surface-variant text-sm font-label font-bold uppercase tracking-wider mb-6">品質スコア</span>
          <QualityCircle score={data.avg_quality_score} />
          <div className="mt-6 flex items-center gap-1 text-secondary font-bold font-body">
            <span className="material-symbols-outlined text-sm">trending_up</span>
            <span className="text-sm">前月比 +3pt</span>
          </div>
        </div>
      </section>

      {/* AI advice + recent records */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-surface-container-lowest rounded-xl p-8 shadow-ambient-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-tertiary-fixed flex items-center justify-center text-tertiary">
              <span className="material-symbols-outlined">auto_awesome</span>
            </div>
            <h3 className="text-xl font-headline font-bold text-primary">AI パーソナライズ助言</h3>
          </div>
          <div className="p-5 rounded-xl" style={{ background: 'rgba(0,104,118,0.07)' }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-[10px] font-label font-bold text-secondary uppercase tracking-widest px-2 py-0.5 bg-secondary/10 rounded-full">AI Insight</span>
            </div>
            {advice ? (
              <p className="text-on-surface font-body leading-relaxed text-sm">{advice}</p>
            ) : (
              <p className="text-on-surface-variant font-body text-sm italic">
                記録が2件以上たまると、あなたの傾向に合わせた個別アドバイスが表示されます。
              </p>
            )}
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-8 shadow-ambient-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-primary-fixed flex items-center justify-center text-primary">
              <span className="material-symbols-outlined">bolt</span>
            </div>
            <h3 className="text-xl font-headline font-bold text-primary">最近の記録</h3>
          </div>
          <div className="space-y-2">
            {data.recent_records.length === 0 && (
              <p className="text-sm text-on-surface-variant font-body">まだ記録がありません。作業記録タブから入力してください。</p>
            )}
            {data.recent_records.map((r, i) => (
              <div key={i} className="flex items-start gap-4 p-4 hover:bg-surface-container-low rounded-xl transition-colors">
                <div className="w-8 h-8 flex-shrink-0 flex items-center justify-center text-secondary bg-secondary/10 rounded-lg">
                  <span className="material-symbols-outlined text-sm">{TASK_ICON[r.task_type] ?? 'task'}</span>
                </div>
                <div>
                  <p className="text-sm font-body text-on-surface font-semibold">{r.task_type}</p>
                  <p className="text-xs text-on-surface-variant font-body mt-0.5">
                    {r.actual_time}分（想定{r.estimated_time}分） —{' '}
                    {r.saved_minutes > 0
                      ? <span className="text-secondary font-bold">削減{r.saved_minutes}分</span>
                      : <span>変化なし</span>}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Monthly trend chart */}
      {data.monthly_trend.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-8 shadow-ambient-sm">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h3 className="text-2xl font-headline font-bold text-primary">月別パフォーマンス推移</h3>
              <p className="text-on-surface-variant text-sm mt-1 font-body">削減時間と品質スコアの相関分析</p>
            </div>
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-secondary inline-block" />
                <span className="text-xs font-label">削減時間 (h)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-tertiary-fixed-dim inline-block" />
                <span className="text-xs font-label">品質スコア</span>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, height: 200 }}>
            <YAxis values={[`${Math.round(maxSaved)}h`, `${Math.round(maxSaved * 0.75)}h`, `${Math.round(maxSaved * 0.5)}h`, `${Math.round(maxSaved * 0.25)}h`, '0']} color="#006876" />
            <div style={{ flex: 1, position: 'relative' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 24, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', pointerEvents: 'none' }}>
                {[0, 1, 2, 3].map(i => <div key={i} style={{ width: '100%', borderTop: '1px solid rgba(198,197,209,0.25)' }} />)}
                <div style={{ width: '100%', borderTop: '1px solid rgba(198,197,209,0.45)' }} />
              </div>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 24, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6, padding: '0 4px' }}>
                {data.monthly_trend.map((t, i) => (
                  <div key={i} style={{ flex: 1, height: '100%', display: 'flex', alignItems: 'flex-end', gap: 2 }}>
                    <div style={{ flex: 1, height: `${(t.saved_hours / maxSaved) * 100}%`, background: '#006876', borderRadius: '3px 3px 0 0', opacity: 0.7 + (i / data.monthly_trend.length) * 0.3 }} />
                    <div style={{ flex: 1, height: `${(t.avg_quality / maxQuality) * 100}%`, background: '#ffb870', borderRadius: '3px 3px 0 0' }} />
                  </div>
                ))}
              </div>
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', padding: '0 4px' }}>
                {data.monthly_trend.map((t, i) => (
                  <div key={i} style={{ flex: 1, textAlign: 'center' }}>
                    <span style={{ fontSize: 10, color: '#464650', fontFamily: 'Inter' }}>{t.month.slice(5)}月</span>
                  </div>
                ))}
              </div>
            </div>
            <YAxis values={['100', '75', '50', '25', '0']} color="#d77f00" align="left" />
          </div>
        </div>
      )}
    </div>
  )
}

function QualityCircle({ score }: { score: number }) {
  const r = 70
  const circumference = 2 * Math.PI * r
  const offset = circumference - (score / 100) * circumference
  return (
    <div className="relative w-40 h-40 flex items-center justify-center">
      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
        <circle cx="80" cy="80" r={r} fill="transparent" stroke="#e6e6ff" strokeWidth="12" />
        <circle cx="80" cy="80" r={r} fill="transparent" stroke="#006876" strokeWidth="12"
          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-headline font-extrabold text-primary">{score}</span>
        <span className="text-xs font-label text-on-surface-variant">/ 100</span>
      </div>
    </div>
  )
}

function YAxis({ values, color, align = 'right' }: { values: string[]; color: string; align?: string }) {
  return (
    <div style={{ width: 32, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: align === 'right' ? 'flex-end' : 'flex-start', paddingBottom: 24, flexShrink: 0 }}>
      {values.map((v, i) => (
        <span key={i} style={{ fontSize: 10, color, opacity: i === 0 ? 1 : 0.7, fontFamily: 'Inter' }}>{v}</span>
      ))}
    </div>
  )
}
