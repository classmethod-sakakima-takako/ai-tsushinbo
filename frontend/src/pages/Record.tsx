import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { RecordCreate, PersonalData, SlackParseResult } from '../types'

const TASK_TYPES = ['資料作成', 'コード作成', 'メール返信', '調査・リサーチ', '議事録作成', 'その他']
const AI_TOOLS = ['Claude', 'ChatGPT', 'GitHub Copilot', 'Gemini', '使用なし']
const QUALITY_OPTIONS = [
  { value: 'S', label: 'S — 期待以上' },
  { value: 'A', label: 'A — 良好' },
  { value: 'B', label: 'B — 普通' },
  { value: 'C', label: 'C — 改善が必要' },
]

const DEFAULT_FORM: RecordCreate = {
  task_type: '資料作成',
  ai_tool: 'Claude',
  actual_time: 0,
  estimated_time: 0,
  redo_count: 0,
  quality: 'A',
  memo: '',
}

export function Record() {
  const [slackText, setSlackText] = useState('')
  const [parsing, setParsing] = useState(false)
  const [parseError, setParseError] = useState('')
  const [form, setForm] = useState<RecordCreate>(DEFAULT_FORM)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [personalData, setPersonalData] = useState<PersonalData | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [taskQueue, setTaskQueue] = useState<SlackParseResult[]>([])
  const [queueIndex, setQueueIndex] = useState(0)
  const [taskAverages, setTaskAverages] = useState<Record<string, number>>({})

  useEffect(() => {
    api.getPersonal().then(setPersonalData).catch(console.error)
    api.getTaskAverages().then(setTaskAverages).catch(() => {})
  }, [refreshKey])

  const inQueue = taskQueue.length > 0
  const isLastTask = queueIndex === taskQueue.length - 1

  const applyTask = (task: SlackParseResult) =>
    setForm({
      task_type: task.task_type,
      ai_tool: task.ai_tool,
      actual_time: task.actual_time,
      estimated_time: task.estimated_time,
      redo_count: task.redo_count,
      quality: task.quality,
      memo: task.memo,
    })

  const handleParse = async () => {
    if (!slackText.trim()) return
    setParsing(true)
    setParseError('')
    try {
      const tasks = await api.parseSlack(slackText)
      if (tasks.length === 0) throw new Error('タスクを検出できませんでした')
      setTaskQueue(tasks)
      setQueueIndex(0)
      applyTask(tasks[0])
    } catch (e: unknown) {
      setParseError(e instanceof Error ? e.message : '解析に失敗しました')
    } finally {
      setParsing(false)
    }
  }

  const advanceQueue = () => {
    if (isLastTask) {
      setTaskQueue([])
      setQueueIndex(0)
      setForm(DEFAULT_FORM)
      setSlackText('')
    } else {
      const next = queueIndex + 1
      setQueueIndex(next)
      applyTask(taskQueue[next])
    }
  }

  const handleDiscard = () => advanceQueue()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    try {
      await api.createRecord(form)
      setSaved(true)
      setRefreshKey(k => k + 1)
      if (inQueue) {
        setTimeout(() => { setSaved(false); advanceQueue() }, 800)
      } else {
        setForm(DEFAULT_FORM)
        setTimeout(() => setSaved(false), 3000)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setSaving(false)
    }
  }

  const field = (key: keyof RecordCreate, val: string | number) =>
    setForm(f => ({ ...f, [key]: val }))

  const score = personalData?.avg_quality_score ?? 0
  const recentRecords = personalData?.recent_records ?? []

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Slack解析 */}
        <section className="lg:col-span-2 bg-surface-container-lowest rounded-2xl shadow-ambient-sm overflow-hidden relative">
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-secondary/60 via-secondary/20 to-transparent rounded-t-2xl" />
          <div className="p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>auto_fix_high</span>
                </div>
                <div>
                  <h3 className="text-lg font-headline font-bold text-primary">AI 自動解析アシスタント</h3>
                  <p className="text-sm text-on-surface-variant font-body">Slack の日報から作業内容を自動抽出します</p>
                </div>
              </div>
              <span className="bg-secondary-fixed text-on-secondary-container text-[10px] font-label font-bold px-2 py-1 rounded-full uppercase tracking-widest">Recommended</span>
            </div>
            <div className="space-y-4">
              <textarea
                className="w-full bg-surface-container-low border-none rounded-xl p-4 text-sm font-body placeholder:text-outline/50 focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all resize-none"
                placeholder={`Slackからコピーした日報テキストをここにペースト...\n\n例）Claudeを使って設計書レビュー資料を作成。45分で完了（通常2時間）。品質も高く一発OKでした。`}
                rows={4}
                value={slackText}
                onChange={e => setSlackText(e.target.value)}
              />
              {parseError && <p className="text-sm text-error font-body">{parseError}</p>}
              <button
                onClick={handleParse}
                disabled={parsing || !slackText.trim()}
                className="w-full py-4 bg-gradient-to-r from-primary to-primary-container text-white rounded-xl font-headline font-bold flex items-center justify-center gap-3 shadow-xl hover:shadow-primary/20 transition-all active:scale-[0.98] disabled:opacity-60"
              >
                {parsing ? (
                  <><span className="material-symbols-outlined animate-spin">progress_activity</span>解析中...</>
                ) : (
                  <><span className="material-symbols-outlined">bolt</span>AI で解析してフォームを埋める</>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Today's Focus */}
        <section className="bg-primary-container rounded-2xl p-8 text-white relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-3xl" />
          <div className="relative z-10 flex flex-col h-full">
            <h4 className="text-on-primary-container font-label text-xs uppercase tracking-widest mb-2">Today's Focus</h4>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="text-5xl font-extrabold font-headline">{score > 0 ? score : '—'}</span>
              <span className="text-xl text-on-primary-container">/ 100</span>
            </div>
            <p className="text-sm text-on-primary-container/80 font-body leading-relaxed mb-6">
              {score >= 80
                ? '今日の AI 活用品質は目標を上回っています。この調子で記録を続けましょう。'
                : score > 0
                ? '記録を積み重ねて品質スコアを向上させましょう。'
                : 'まだ記録がありません。最初の作業を記録してみましょう。'}
            </p>
            <div className="mt-auto">
              <div className="w-full bg-white/10 h-1.5 rounded-full mb-2">
                <div
                  className="bg-secondary-fixed-dim h-full rounded-full transition-all duration-700"
                  style={{ width: `${score}%`, boxShadow: score > 0 ? '0 0 12px rgba(68,216,241,0.5)' : 'none' }}
                />
              </div>
              <p className="text-[10px] text-on-primary-container font-label font-medium text-right">
                {score > 0 ? `${score}% PROGRESS` : '0% PROGRESS'}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* 手動入力フォーム */}
      <section className="bg-surface-container-lowest rounded-2xl p-8 shadow-ambient">
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-surface-container-high">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">edit_note</span>
            <h3 className="text-xl font-headline font-bold text-primary">手動入力フォーム</h3>
          </div>
          {inQueue && (
            <div className="flex items-center gap-3">
              <span className="text-xs font-label text-on-surface-variant">
                AIが <span className="font-bold text-primary">{taskQueue.length}件</span> のタスクを検出
              </span>
              <span className="px-3 py-1 bg-primary text-white text-xs font-label font-bold rounded-full">
                {queueIndex + 1} / {taskQueue.length}
              </span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-8">
          {/* Col 1 */}
          <div className="space-y-6">
            <FormField label="タスク種別" icon="category">
              <SelectField value={form.task_type} onChange={e => field('task_type', e.target.value)}>
                {TASK_TYPES.map(t => <option key={t}>{t}</option>)}
              </SelectField>
            </FormField>
            <FormField label="使用 AI ツール" icon="smart_toy">
              <SelectField value={form.ai_tool} onChange={e => field('ai_tool', e.target.value)}>
                {AI_TOOLS.map(t => <option key={t}>{t}</option>)}
              </SelectField>
            </FormField>
          </div>

          {/* Col 2 */}
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <FormField label="実時間（分）" icon="timer">
                <input type="number" min={0} value={form.actual_time || ''}
                  onChange={e => field('actual_time', parseInt(e.target.value) || 0)}
                  placeholder="例: 45"
                  className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 text-sm font-body focus:outline-none focus:ring-2 focus:ring-primary/10" />
              </FormField>
              <FormField
                label="想定時間（分）"
                icon="schedule"
                hint={
                  taskAverages[form.task_type] != null
                    ? `過去の記録から、${form.task_type}の想定時間の平均は約 ${taskAverages[form.task_type]} 分です。\n\nSlack日報から AI 解析した場合は自動で入力されます。日報に明記がない場合は実時間の2倍が目安として入ります。`
                    : '過去の稼働記録などを見て、AIなしだと何分かかるかを考えてみるといいかもしれません。\n\nSlack日報から AI 解析した場合は自動で入力されます。日報に明記がない場合は実時間の2倍が目安として入ります。'
                }
              >
                <input type="number" min={0} value={form.estimated_time || ''}
                  onChange={e => field('estimated_time', parseInt(e.target.value) || 0)}
                  placeholder="例: 120"
                  className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 text-sm font-body focus:outline-none focus:ring-2 focus:ring-primary/10" />
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="やり直し回数" icon="replay">
                <input type="number" min={0} value={form.redo_count}
                  onChange={e => field('redo_count', parseInt(e.target.value) || 0)}
                  className="w-full bg-surface-container-low border-none rounded-xl px-4 py-3 text-sm font-body focus:outline-none focus:ring-2 focus:ring-primary/10" />
              </FormField>
              <FormField label="品質感" icon="verified">
                <SelectField value={form.quality} onChange={e => field('quality', e.target.value)}>
                  {QUALITY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </SelectField>
              </FormField>
            </div>
          </div>

          {/* Col 3 */}
          <div className="space-y-2">
            <label className="text-xs font-label font-bold text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">notes</span>メモ・気づき
            </label>
            <textarea
              value={form.memo}
              onChange={e => field('memo', e.target.value)}
              className="w-full bg-surface-container-low border-none rounded-xl p-4 text-sm font-body focus:outline-none focus:ring-2 focus:ring-primary/10 resize-none"
              placeholder="AIへのプロンプト工夫点や、作業中の気づきを入力してください..."
              rows={5}
            />
          </div>

          <div className="lg:col-span-3 flex justify-end items-center gap-4 pt-4">
            {saved && (
              <span className="text-sm text-secondary font-body font-semibold flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">check_circle</span>記録しました
              </span>
            )}
            {inQueue ? (
              <>
                <span className="text-xs text-on-surface-variant font-body mr-auto">
                  残り {taskQueue.length - queueIndex - 1} 件
                </span>
                <button type="button" onClick={handleDiscard}
                  className="flex items-center gap-1 px-5 py-3 text-sm font-body font-semibold text-on-surface-variant hover:text-error transition-colors">
                  <span className="material-symbols-outlined text-sm">close</span>
                  棄却してスキップ
                </button>
                <button type="submit" disabled={saving}
                  className="bg-gradient-to-r from-primary to-primary-container text-white px-8 py-3 rounded-xl font-headline font-bold shadow-lg hover:shadow-primary/30 active:scale-95 transition-all disabled:opacity-60 flex items-center gap-2">
                  {saving ? (
                    <><span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>保存中...</>
                  ) : isLastTask ? (
                    <><span className="material-symbols-outlined text-sm">check</span>保存して完了</>
                  ) : (
                    <><span className="material-symbols-outlined text-sm">arrow_forward</span>保存して次へ</>
                  )}
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => setForm(DEFAULT_FORM)}
                  className="px-6 py-3 text-sm font-body font-semibold text-on-surface-variant hover:text-primary transition-colors">
                  内容をリセット
                </button>
                <button type="submit" disabled={saving}
                  className="bg-gradient-to-r from-primary to-primary-container text-white px-10 py-3 rounded-xl font-headline font-bold shadow-lg hover:shadow-primary/30 active:scale-95 transition-all disabled:opacity-60">
                  {saving ? '保存中...' : '記録を保存する'}
                </button>
              </>
            )}
          </div>
        </form>
      </section>

      {/* 最近の記録 */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">history</span>
            <h3 className="text-xl font-headline font-bold text-primary">最近の記録</h3>
          </div>
          <span className="text-sm font-body font-semibold text-primary flex items-center gap-1">
            直近 {recentRecords.length} 件を表示
          </span>
        </div>
        {recentRecords.length === 0 ? (
          <div className="text-center text-on-surface-variant font-body text-sm py-12 bg-surface-container-lowest rounded-2xl">
            まだ記録がありません。上のフォームから最初の記録を追加しましょう。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentRecords.map((r, i) => (
              <div key={i} className="bg-surface-container-lowest rounded-2xl p-6 shadow-ambient-sm hover:shadow-ambient transition-shadow group">
                <div className="flex justify-between items-start mb-4">
                  <span className="bg-surface-container-high text-primary text-[10px] font-label font-bold px-2 py-1 rounded-lg uppercase">
                    {r.task_type}
                  </span>
                  <span className="text-xs text-on-surface-variant font-label">
                    実{r.actual_time}分 / 想{r.estimated_time}分
                  </span>
                </div>
                <h4 className="font-headline font-bold text-on-surface mb-2 group-hover:text-primary transition-colors">
                  {r.task_type}の作業
                </h4>
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex items-center gap-1 text-xs text-on-surface-variant font-body">
                    <span className="material-symbols-outlined text-sm">smart_toy</span>{r.ai_tool}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-secondary font-bold font-body">
                    <span className="material-symbols-outlined text-sm">trending_up</span>
                    -{r.saved_minutes}min
                  </div>
                </div>
                {r.memo && (
                  <p className="text-xs text-on-surface-variant font-body leading-relaxed italic">
                    「{r.memo}」
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function FormField({ label, icon, hint, children }: {
  label: string; icon: string; hint?: string; children: React.ReactNode
}) {
  const [showHint, setShowHint] = useState(false)
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1 h-5">
        <label className="text-xs font-label font-bold text-on-surface-variant flex items-center gap-1 leading-none">
          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>{icon}</span>{label}
        </label>
        {hint && (
          <div className="relative flex items-center">
            <button
              type="button"
              onClick={() => setShowHint(v => !v)}
              className={`flex items-center transition-colors ${showHint ? 'text-secondary' : 'text-on-surface-variant/40 hover:text-secondary'}`}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>info</span>
            </button>
            {showHint && (
              <div className="absolute left-0 top-6 z-30 w-56 bg-surface-container-highest rounded-xl p-3 shadow-xl text-xs font-body text-on-surface leading-relaxed border border-surface-container-high whitespace-pre-line">
                {hint}
              </div>
            )}
          </div>
        )}
      </div>
      {children}
    </div>
  )
}

function SelectField({ value, onChange, children, className }: {
  value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void
  children: React.ReactNode; className?: string
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={onChange}
        className={`w-full appearance-none bg-surface-container-low border-none rounded-xl px-4 py-3 pr-9 text-sm font-body focus:outline-none focus:ring-2 focus:ring-primary/10 ${className ?? ''}`}
      >
        {children}
      </select>
      <span
        className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
        style={{ fontSize: '16px' }}
      >
        expand_more
      </span>
    </div>
  )
}
