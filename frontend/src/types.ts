export type Page = 'summary' | 'personal' | 'record' | 'team'

export interface SummaryData {
  total_saved_hours: number
  ai_usage_rate: number
  avg_quality_score: number
  cost_reduction_m_yen: number
  total_users: number
  total_records: number
  job_breakdown: { job_type: string; saved_minutes: number; index: number }[]
  matrix: { best: number; quality_gap: number; efficiency_gap: number; developing: number }
}

export interface PersonalData {
  user_name: string
  total_saved_hours: number
  avg_quality_score: number
  total_records: number
  recent_records: {
    task_type: string
    ai_tool: string
    actual_time: number
    estimated_time: number
    saved_minutes: number
    memo: string
  }[]
  monthly_trend: { month: string; saved_hours: number; avg_quality: number }[]
}

export interface TeamData {
  ranking: {
    email: string
    name: string
    saved_hours: number
    avg_quality: number
    is_me: boolean
  }[]
  task_utilization: { task_type: string; rate: number }[]
}

export interface RecordCreate {
  task_type: string
  ai_tool: string
  actual_time: number
  estimated_time: number
  redo_count: number
  quality: string
  memo: string
}

export interface SlackParseResult {
  task_type: string
  ai_tool: string
  actual_time: number
  estimated_time: number
  redo_count: number
  quality: string
  memo: string
}
