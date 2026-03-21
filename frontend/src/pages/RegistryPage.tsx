import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { debtsApi, type DebtListItem } from '../api/client'
import { useRole } from '../context/RoleContext'

function formatAmount(b: number | string): string {
  const n = typeof b === 'string' ? parseFloat(b) : b
  return isNaN(n) ? '0' : new Intl.NumberFormat('ru-RU').format(n)
}

const STAGE_KEY_MAP: Record<string, string> = {
  new:       'Новый',
  overdue:   'Принято в работу',
  claim:     'Претензия',
  court:     'Суд',
  execution: 'Исполнение',
  completed: 'Завершено',
}

function resolveStage(raw: string | null | undefined): string {
  if (!raw) return 'Принято в работу'
  return STAGE_KEY_MAP[raw] ?? raw
}

// badge-стили по этапу
function stageBadgeClass(label: string): string {
  if (label === 'Новый')     return 'bg-danger/15 text-danger-dark'
  if (label === 'Завершено') return 'bg-[#f0f0f0] text-[#777]'
  return 'bg-primary-tint text-primary'
}

const LAWYER_MAP: Record<number, string> = {
  1: 'Administrator',
  2: 'Иванов Д.С.',
  3: 'Смирнова Е.А.',
  4: 'Хватов И.С.',
  5: 'Фролова И.В.',
  6: 'Иванова М.К.',
}
function lawyerName(id: number | null | undefined): string {
  if (id == null) return '—'
  return LAWYER_MAP[id] ?? `ID ${id}`
}

function formatDue(d: string | null): string {
  if (!d) return '—'
  const date = new Date(d)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  date.setHours(0, 0, 0, 0)
  const days = Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (days < 0) return `${Math.abs(days)} дн просрочки`
  return `${days} дн`
}

const STAGE_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: '',          label: 'Все статусы' },
  { value: 'new',       label: 'Новый' },
  { value: 'overdue',   label: 'Принято в работу' },
  { value: 'claim',     label: 'Претензия' },
  { value: 'court',     label: 'Суд' },
  { value: 'execution', label: 'Исполнение' },
  { value: 'completed', label: 'Завершено' },
]

// Нормализует stage_name к ключу бэкенда для фильтрации
const LABEL_TO_KEY: Record<string, string> = {
  'Новый':            'new',
  'Принято в работу': 'overdue',
  'Просрочка':        'overdue',
  'Претензия':        'claim',
  'Суд':              'court',
  'Исполнение':       'execution',
  'Завершено':        'completed',
}
const VALID_KEYS = new Set(STAGE_FILTER_OPTIONS.slice(1).map((o) => o.value))

function normalizeStageKey(raw: string | null | undefined): string {
  if (!raw) return 'overdue'
  if (VALID_KEYS.has(raw)) return raw
  return LABEL_TO_KEY[raw] ?? 'overdue'
}

const MANAGER_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: '',  label: 'Все менеджеры' },
  { value: '4', label: 'Хватов И.С.' },
  { value: '5', label: 'Фролова И.В.' },
]

export function RegistryPage() {
  const { role } = useRole()
  const [rows, setRows] = useState<DebtListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchParams, setSearchParams] = useSearchParams()

  // Читаем stage из URL, используем как начальное значение фильтра
  const [stageFilter, setStageFilter] = useState<string>(
    () => searchParams.get('stage') ?? ''
  )
  const [managerFilter, setManagerFilter] = useState<string>(
    () => searchParams.get('manager_id') ?? (role === 'manager' ? '4' : '')
  )

  // При переключении на роль менеджера — автоматически фильтр по его долгам
  useEffect(() => {
    if (role === 'manager') {
      setManagerFilter('4')
    }
  }, [role])

  useEffect(() => {
    const params: { is_active: boolean; manager_id?: number } = { is_active: true }
    if (managerFilter) params.manager_id = Number(managerFilter)
    debtsApi
      .list(params)
      .then((r) => setRows(r.data))
      .catch(() => setRows([]))
      .finally(() => setLoading(false))
  }, [managerFilter])

  function updateSearchParams(stage: string, manager: string) {
    const p: Record<string, string> = {}
    if (stage) p.stage = stage
    if (manager) p.manager_id = manager
    setSearchParams(p)
  }

  function handleStageChange(value: string) {
    setStageFilter(value)
    updateSearchParams(value, managerFilter)
  }

  function handleManagerChange(value: string) {
    setManagerFilter(value)
    updateSearchParams(stageFilter, value)
  }

  const roleRows = role === 'lawyer' ? rows.filter((r) => r.lawyer_id === 2) : rows
  const filtered = stageFilter
    ? roleRows.filter((r) => normalizeStageKey(r.stage_name) === stageFilter)
    : roleRows

  if (loading) return <div className="p-6 text-[#666]">Загрузка…</div>

  return (
    <div className="p-6 overflow-auto">
      {/* Панель фильтров */}
      <div className="flex items-center gap-3 mb-4">
        <select
          value={stageFilter}
          onChange={(e) => handleStageChange(e.target.value)}
          className="py-1.5 px-2.5 border border-black/15 rounded-lg text-[13px] bg-white font-[inherit] outline-none hover:border-black/30 transition-colors cursor-pointer"
        >
          {STAGE_FILTER_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <select
          value={managerFilter}
          onChange={(e) => handleManagerChange(e.target.value)}
          className="py-1.5 px-2.5 border border-black/15 rounded-lg text-[13px] bg-white font-[inherit] outline-none hover:border-black/30 transition-colors cursor-pointer"
        >
          {MANAGER_FILTER_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        {(stageFilter || managerFilter) && (
          <span className="text-[12px] text-[#888]">
            Найдено: {filtered.length}
          </span>
        )}
      </div>

      <div className="bg-white border border-sidebar-border rounded-xl overflow-hidden">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="text-[11px] text-[#aaa] text-left py-2 px-3 border-b border-sidebar-border font-medium">
                Должник
              </th>
              <th className="text-[11px] text-[#aaa] text-left py-2 px-3 border-b border-sidebar-border font-medium">
                Договор
              </th>
              <th className="text-[11px] text-[#aaa] text-left py-2 px-3 border-b border-sidebar-border font-medium">
                Долг, ₽
              </th>
              <th className="text-[11px] text-[#aaa] text-left py-2 px-3 border-b border-sidebar-border font-medium">
                Просрочка
              </th>
              <th className="text-[11px] text-[#aaa] text-left py-2 px-3 border-b border-sidebar-border font-medium">
                Статус
              </th>
              <th className="text-[11px] text-[#aaa] text-left py-2 px-3 border-b border-sidebar-border font-medium">
                Юрист
              </th>
              <th className="text-[11px] text-[#aaa] text-left py-2 px-3 border-b border-sidebar-border font-medium">
                Менеджер
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[13px] text-[#aaa]">
                  Нет записей с выбранным статусом
                </td>
              </tr>
            ) : null}
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-[#f9f9f7]">
                <td className="py-2.5 px-3 text-[13px] border-b border-black/07">
                  <Link to={`/debt/${r.id}`} className="block">
                    <div className="font-medium">{r.contragent_name}</div>
                    <div className="text-[11px] text-[#aaa]">ИНН {r.contragent_inn}</div>
                  </Link>
                </td>
                <td className="py-2.5 px-3 text-[13px] border-b border-black/07">{r.contract_number}</td>
                <td className="py-2.5 px-3 text-[13px] font-medium text-primary border-b border-black/07">
                  {formatAmount(r.balance)}
                </td>
                <td className="py-2.5 px-3 text-[13px] border-b border-black/07">{formatDue(r.due_date)}</td>
                <td className="py-2.5 px-3 border-b border-black/07">
                  {(() => {
                    const label = resolveStage(r.stage_name)
                    return (
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${stageBadgeClass(label)}`}>
                        {label}
                      </span>
                    )
                  })()}
                </td>
                <td className="py-2.5 px-3 text-[13px] text-[#555] border-b border-black/07">
                  {lawyerName(r.lawyer_id)}
                </td>
                <td className="py-2.5 px-3 text-[13px] text-[#555] border-b border-black/07">
                  {r.manager_name ?? '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
