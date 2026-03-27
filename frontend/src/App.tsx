import { useEffect, useState } from 'react'
import type { Page } from './types'
import { Sidebar } from './components/Sidebar'
import { Header } from './components/Header'
import { Summary } from './pages/Summary'
import { Personal } from './pages/Personal'
import { Record } from './pages/Record'
import { Team } from './pages/Team'
import { api } from './api/client'

export default function App() {
  const [page, setPage] = useState<Page>('summary')
  const [userName, setUserName] = useState('ゲスト')

  useEffect(() => {
    // Fetch personal data to get the authenticated user's name
    api.getPersonal()
      .then(d => { if (d.user_name) setUserName(d.user_name) })
      .catch(() => {})
  }, [])

  return (
    <div className="bg-surface min-h-screen">
      <Sidebar current={page} onChange={setPage} userName={userName} />
      <Header current={page} />
      <main className="ml-64 pt-20 min-h-screen bg-surface">
        <div className="p-10 max-w-[1400px] mx-auto">
          {page === 'summary'  && <Summary />}
          {page === 'personal' && <Personal />}
          {page === 'record'   && <Record />}
          {page === 'team'     && <Team />}
        </div>
      </main>

      {/* FAB — 作業記録ページ以外で常時表示 */}
      {page !== 'record' && (
        <button
          onClick={() => setPage('record')}
          className="fixed bottom-8 right-8 w-16 h-16 bg-secondary-container text-on-secondary-container rounded-full shadow-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all z-50"
          aria-label="作業を記録する"
        >
          <span className="material-symbols-outlined text-2xl">add</span>
        </button>
      )}
    </div>
  )
}
