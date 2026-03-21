import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { PeriodProvider } from '../../context/PeriodContext'

export function AppLayout() {
  return (
    <PeriodProvider>
      <div className="flex h-screen min-h-[600px] bg-bg-app text-[#1a1a1a] text-sm">
        <Sidebar />
        <main className="flex-1 overflow-auto flex flex-col">
          <Topbar />
          <Outlet />
        </main>
      </div>
    </PeriodProvider>
  )
}
