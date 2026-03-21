import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { deadlinesApi, type DeadlineItem } from '../api/client'

export function DeadlinesPage() {
  const [items, setItems] = useState<DeadlineItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    deadlinesApi
      .upcoming(30)
      .then((r) => setItems(r.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="p-6 text-[#666]">Загрузка…</div>

  return (
    <div className="p-6 overflow-auto">
      <div className="space-y-2">
        {items.length === 0 && <p className="text-[#666]">Нет предстоящих дедлайнов.</p>}
        {items.map((item) => {
          const due = new Date(item.due_date)
          const today = new Date()
          today.setHours(0, 0, 0, 0)
          due.setHours(0, 0, 0, 0)
          const isOverdue = due < today
          return (
            <Link
              key={item.id}
              to={`/debt/${item.debt_id}`}
              className={`flex items-center gap-3 py-2.5 px-3.5 bg-white border border-sidebar-border rounded-lg cursor-pointer block ${
                isOverdue
                  ? 'border-l-[3px] border-l-danger bg-[#FCEBEB]'
                  : 'border-l-[3px] border-l-warning bg-[#FAEEDA]'
              }`}
            >
              <div className="flex-1">
                <div className="text-[13px] font-medium">
                  Долг #{item.debt_id} — {item.deadline_type}
                </div>
                <div className="text-[11px] text-[#888] mt-0.5">{item.contract_number} · {item.due_date}</div>
              </div>
              <span
                className={
                  isOverdue
                    ? 'text-[11px] text-danger-dark bg-[#FCEBEB] px-1.5 py-0.5 rounded'
                    : 'text-[11px] text-warning-dark bg-[#FAEEDA] px-1.5 py-0.5 rounded'
                }
              >
                {item.status}
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
