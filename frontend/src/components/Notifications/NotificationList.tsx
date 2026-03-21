import { useState } from 'react'
import { Link } from 'react-router-dom'

type NotifVariant = 'critical' | 'warning' | 'info'

type NotifItem = {
  id: string
  variant: NotifVariant
  title: string
  desc: string
  debtorTag?: string
  time: string
  debtId?: string
  debtorName?: string
}

const initialNotifs: NotifItem[] = [
  {
    id: '1',
    variant: 'critical',
    title: 'Критично: СИД истекает через 1 день!',
    desc: 'Долг 2 840 000 ₽ · Договор №124-А · Дата истечения: 15.04.2026',
    debtorTag: 'ООО «Альфа-Строй»',
    time: 'Сегодня, 09:00',
    debtId: '1',
    debtorName: 'ООО «Альфа-Строй»',
  },
  {
    id: '2',
    variant: 'critical',
    title: 'Просрочен дедлайн: подготовить возражения',
    desc: 'Дело А40-12345/2025 · Суд · Просрочка 5 дней',
    debtorTag: 'ООО «ТехИнвест»',
    time: 'Сегодня, 09:00',
    debtId: '3',
    debtorName: 'ООО «ТехИнвест»',
  },
  {
    id: '3',
    variant: 'warning',
    title: 'СИД истекает через 28 дней — подайте претензию',
    desc: 'Долг 2 840 000 ₽ · Дата истечения СИД: 15.04.2026',
    debtorTag: 'ООО «Альфа-Строй»',
    time: '14.03.2026',
    debtId: '1',
    debtorName: 'ООО «Альфа-Строй»',
  },
  {
    id: '4',
    variant: 'info',
    title: 'Синхронизация с 1С завершена',
    desc: 'Добавлено 3 новых долга · Обновлено 7 записей · Ошибок нет',
    time: '15.03.2026, 07:00',
  },
]

const variantStyles: Record<NotifVariant, string> = {
  critical: 'border-l-[3px] border-l-danger',
  warning: 'border-l-[3px] border-l-warning',
  info: 'border-l-[3px] border-l-black/15',
}

const iconBg: Record<NotifVariant, string> = {
  critical: 'bg-[#FCEBEB]',
  warning: 'bg-[#FAEEDA]',
  info: 'bg-card-bg',
}

export function NotificationList() {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())

  const markDismissed = (id: string) => setDismissed((s) => new Set(s).add(id))
  const ackAll = () => setDismissed(new Set(initialNotifs.filter((n) => n.variant !== 'info').map((n) => n.id)))

  const unreadCount = initialNotifs.filter((n) => n.variant !== 'info' && !dismissed.has(n.id)).length

  const critical = initialNotifs.filter((n) => n.variant === 'critical')
  const warning = initialNotifs.filter((n) => n.variant === 'warning')
  const info = initialNotifs.filter((n) => n.variant === 'info')

  const renderItem = (n: NotifItem) => (
    <div
      key={n.id}
      className={`bg-white border border-sidebar-border rounded-xl overflow-hidden transition-all ${variantStyles[n.variant]} ${dismissed.has(n.id) ? 'opacity-45' : ''}`}
    >
      <div className="flex items-start gap-3.5 py-3.5 px-4">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm flex-shrink-0 mt-0.5 ${iconBg[n.variant]}`}>
          {n.variant === 'critical' ? '🔴' : n.variant === 'warning' ? '🟡' : 'ℹ'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-medium mb-1">{n.title}</div>
          <div className="text-xs text-[#666] mb-1">{n.desc}</div>
          <div className="flex items-center gap-2 flex-wrap">
            {n.debtorTag && (
              <span className="text-[11px] bg-card-bg border border-sidebar-border rounded px-1.5 py-0.5 text-[#555]">
                {n.debtorTag}
              </span>
            )}
            <span className="text-[11px] text-[#aaa]">{n.time}</span>
          </div>
        </div>
      </div>
      {n.variant !== 'info' && (
        <div className="flex items-center gap-2 py-2.5 px-4 border-t border-black/07 bg-[#fafafa]">
          {n.debtId && n.debtorName && (
            <Link
              to={`/debt/${n.debtId}`}
              className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]"
            >
              Открыть дело
            </Link>
          )}
          <button
            type="button"
            onClick={() => markDismissed(n.id)}
            className="text-xs py-1.5 px-3 rounded-lg border border-black/15 text-[#666] font-[inherit]"
          >
            Принято к сведению
          </button>
          {dismissed.has(n.id) && (
            <span className="text-[11px] text-[#aaa] italic ml-auto">Прочитано</span>
          )}
        </div>
      )}
    </div>
  )

  return (
    <div className="p-6 overflow-auto">
      <div className="flex items-center justify-between mb-5">
        <div className="text-[13px] text-[#666]">
          Непрочитанных: <span className="font-medium text-[#1a1a1a]">{unreadCount}</span>
        </div>
        <button
          type="button"
          onClick={ackAll}
          className="py-1 px-2.5 rounded-lg text-xs border border-black/20 bg-white hover:bg-card-bg font-[inherit]"
        >
          Отметить все как прочитанные
        </button>
      </div>
      <div className="text-[11px] font-medium text-danger-dark uppercase tracking-wider mb-2">
        Критичные
      </div>
      <div className="flex flex-col gap-2.5 mb-5">
        {critical.map(renderItem)}
      </div>
      <div className="text-[11px] font-medium text-warning-dark uppercase tracking-wider mb-2">
        Предупреждения
      </div>
      <div className="flex flex-col gap-2.5 mb-5">
        {warning.map(renderItem)}
      </div>
      <div className="text-[11px] font-medium text-[#aaa] uppercase tracking-wider mb-2">
        Информационные
      </div>
      <div className="flex flex-col gap-2.5">
        {info.map(renderItem)}
      </div>
    </div>
  )
}
