import type { SummaryData, PersonalData, TeamData, RecordCreate, SlackParseResult } from '../types'

const BASE = '/api'

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail ?? res.statusText)
  }
  return res.json()
}

export const api = {
  getSummary: () => request<SummaryData>('/summary'),
  getTaskAverages: () => request<Record<string, number>>('/task-averages'),
  getPersonal: () => request<PersonalData>('/personal'),
  getTeam: () => request<TeamData>('/team'),
  createRecord: (body: RecordCreate) =>
    request('/records', { method: 'POST', body: JSON.stringify(body) }),
  parseSlack: (text: string) =>
    request<SlackParseResult[]>('/parse-slack', { method: 'POST', body: JSON.stringify({ text }) }),
  getMetaphor: (minutes: number) =>
    request<{ expression: string; icon: string }>(`/metaphor?minutes=${minutes}`),
  getAdvice: () => request<{ advice: string; insight_type: string }>('/advice'),
}
