import { Link, useLocation } from 'react-router-dom'
import { PeriodFilter } from './PeriodFilter'

const pageTitles: Record<string, string> = {
  '/': 'Дашборд',
  '/kanban': 'Канбан-доска',
  '/registry': 'Реестр долгов',
  '/deadlines': 'Дедлайны',
  '/upload': 'Загрузка из 1С',
  '/settings': 'Настройки',
  '/notifications': 'Уведомления',
  '/workload': 'Моя команда',
  '/my-work':  'Моя работа',
  '/debt': 'Карточка долга',
}

export function Topbar() {
  const location = useLocation()
  const pathname = location.pathname
  const isDebtCard = pathname.startsWith('/debt/')
  const title = isDebtCard ? 'Карточка долга' : pageTitles[pathname] ?? 'Уведомления'
  const isDashboard = pathname === '/'

  return (
    <header className="bg-white border-b border-sidebar-border py-3 px-6 flex items-center gap-4 flex-shrink-0">
      <h1 className="text-base font-medium flex-1">{title}</h1>

      {isDashboard && <PeriodFilter />}

      <div className="flex items-center gap-2 bg-card-bg border border-black/10 rounded-lg py-1.5 px-3 w-[260px]">
        <span className="text-[#aaa] text-sm">⌕</span>
        <input
          type="text"
          placeholder="Поиск по ИНН, названию, договору..."
          className="bg-transparent border-none outline-none text-[13px] text-[#1a1a1a] w-full placeholder:text-[#aaa]"
        />
      </div>
      <Link
        to="/notifications"
        className="inline-flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg text-[13px] cursor-pointer border border-primary bg-primary text-white hover:bg-primary-hover transition-all font-[inherit]"
      >
        <span className="text-sm">🔔</span>
        Уведомления
        <span className="bg-danger text-white text-[10px] px-1.5 py-0.5 rounded-full">5</span>
      </Link>
    </header>
  )
}
