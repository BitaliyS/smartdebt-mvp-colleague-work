import { useEffect, useRef, useState } from 'react'
import { DebtCard } from './DebtCard'
import type { DebtCardVariant } from './DebtCard'
import { debtsApi, usersApi, workflowApi, type DebtListItem, type LawyerItem } from '../../api/client'
import { useRole } from '../../context/RoleContext'

const LAWYER_MAP: Record<number, string> = {
  1: 'Administrator',
  2: 'Иванов Д.С.',
  3: 'Смирнова Е.А.',
  4: 'Хватов И.С.',
  5: 'Фролова И.В.',
  6: 'Иванова М.К.',
}

// Колонки канбана: ключ бэкенда → отображаемое название + цвет
const COLUMNS: { key: string; label: string; color: string }[] = [
  { key: 'new',        label: 'Новый',      color: '#E24B4A' },
  { key: 'overdue',    label: 'Принято в работу', color: '#378ADD' },
  { key: 'claim',      label: 'Претензия',  color: '#EF9F27' },
  { key: 'court',      label: 'Суд',        color: '#E24B4A' },
  { key: 'execution',  label: 'Исполнение', color: '#639922' },
  { key: 'completed',  label: 'Завершено',  color: '#9E9E9E' },
]

// Нормализует любое значение stage/stage_name к ключу бэкенда
const LABEL_TO_KEY: Record<string, string> = {
  'Новый':      'new',
  'Просрочка':        'overdue',
  'Принято в работу': 'overdue',
  'Претензия':  'claim',
  'Суд':        'court',
  'Исполнение': 'execution',
  'Завершено':  'completed',
}
const VALID_KEYS = new Set(COLUMNS.map((c) => c.key))

function normalizeStage(raw: string | null | undefined): string {
  if (!raw) return 'overdue'
  if (VALID_KEYS.has(raw)) return raw
  return LABEL_TO_KEY[raw] ?? 'overdue'
}

function formatAmount(b: number | string): string {
  const n = typeof b === 'string' ? parseFloat(b) : b
  return isNaN(n) ? '0' : new Intl.NumberFormat('ru-RU').format(n) + ' ₽'
}

function debtToCard(d: DebtListItem): {
  name: string
  contract: string
  amount: string
  tag?: string
  tagVariant?: 'red' | 'yellow' | 'green'
  lawyer?: string
  variant: DebtCardVariant
  debtId: string
} {
  const due = d.due_date ? new Date(d.due_date) : null
  const daysLeft = due ? Math.ceil((due.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : null
  let tag: string | undefined
  let tagVariant: 'red' | 'yellow' | 'green' = 'green'
  if (daysLeft != null) {
    if (daysLeft <= 1) {
      tag = daysLeft <= 0 ? 'СИД истёк!' : 'СИД через 1 дн!'
      tagVariant = 'red'
    } else if (daysLeft <= 30) {
      tag = `через ${daysLeft} дн`
      tagVariant = 'yellow'
    } else {
      tag = `${daysLeft} дн`
      tagVariant = 'green'
    }
  }
  const variant: DebtCardVariant = tagVariant === 'red' ? 'urgent' : tagVariant === 'yellow' ? 'warn' : 'ok'
  return {
    name: d.contragent_name,
    contract: d.contract_number,
    amount: formatAmount(d.balance),
    tag,
    tagVariant,
    lawyer: d.lawyer_id ? (LAWYER_MAP[d.lawyer_id] ?? `Юрист #${d.lawyer_id}`) : undefined,
    variant,
    debtId: String(d.id),
  }
}

// ── AssignLawyerPopover ────────────────────────────────────────────────────────

interface AssignPopoverProps {
  debt: DebtListItem
  lawyers: LawyerItem[]
  onClose: () => void
  onSaved: () => void
}

function AssignLawyerPopover({ debt, lawyers, onClose, onSaved }: AssignPopoverProps) {
  const [selectedId, setSelectedId] = useState<number | ''>(debt.lawyer_id ?? '')
  const [saving, setSaving] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [onClose])

  async function handleSave() {
    setSaving(true)
    try {
      await workflowApi.assignLawyer(debt.id, selectedId === '' ? null : Number(selectedId))
      onSaved()
      onClose()
    } catch {
      alert('Не удалось назначить юриста')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      ref={ref}
      className="absolute left-0 right-0 z-50 mt-1 bg-white border border-sidebar-border rounded-xl shadow-lg p-3"
    >
      <div className="text-[12px] font-medium mb-2 text-[#333]">Назначить юриста</div>
      <select
        value={selectedId}
        onChange={(e) => setSelectedId(e.target.value === '' ? '' : Number(e.target.value))}
        className="w-full py-1.5 px-2 border border-black/20 rounded-lg text-[12px] bg-white font-[inherit] outline-none mb-2"
      >
        <option value="">— Не назначен —</option>
        {lawyers.map((l) => (
          <option key={l.id} value={l.id}>{l.full_name}</option>
        ))}
      </select>
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex-1 py-1.5 rounded-lg text-[12px] bg-primary text-white font-[inherit] disabled:opacity-60"
        >
          {saving ? '…' : 'Сохранить'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="flex-1 py-1.5 rounded-lg text-[12px] border border-black/20 bg-white font-[inherit]"
        >
          Отмена
        </button>
      </div>
    </div>
  )
}

// ── KanbanBoard ────────────────────────────────────────────────────────────────

export function KanbanBoard() {
  const [debts, setDebts] = useState<DebtListItem[]>([])
  const [loading, setLoading] = useState(true)
  const { role } = useRole()
  const isHead = role === 'lawyer-head'

  // for lawyer-head: list of lawyers to assign
  const [lawyers, setLawyers] = useState<LawyerItem[]>([])
  // id of debt whose assign-popover is open
  const [assignOpenId, setAssignOpenId] = useState<number | null>(null)

  const loadDebts = () => {
    debtsApi
      .list({ is_active: true })
      .then((r) => {
        console.log('[Kanban] raw debts from API:', r.data)
        r.data.forEach((d) =>
          console.log(
            `[Kanban] id=${d.id}`,
            `stage_name="${d.stage_name}" → normalised="${normalizeStage(d.stage_name)}"`,
            `lawyer_id=${JSON.stringify((d as Record<string, unknown>).lawyer_id ?? 'отсутствует')}`,
          )
        )
        setDebts(r.data)
      })
      .catch(() => setDebts([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadDebts()
  }, [])

  useEffect(() => {
    if (isHead) {
      usersApi.lawyers().then((r) => setLawyers(r.data)).catch(() => {})
    }
  }, [isHead])

  // Роль «lawyer» (demo: Иванов, ID=2) — только его дела
  const visibleDebts = role === 'lawyer' ? debts.filter((d) => d.lawyer_id === 2) : debts

  // Для роли lawyer: скрываем колонку «new», переименовываем «overdue»
  const visibleColumns = COLUMNS
    .filter((col) => role !== 'lawyer' || col.key !== 'new')
    .map((col) =>
      role === 'lawyer' && col.key === 'overdue'
        ? { ...col, label: 'Назначено мне' }
        : col,
    )

  // Группируем по нормализованному ключу бэкенда
  const byStage: Record<string, DebtListItem[]> = {}
  for (const col of COLUMNS) byStage[col.key] = []
  for (const d of visibleDebts) {
    const key = normalizeStage(d.stage_name)
    byStage[key].push(d)
  }

  if (loading) {
    return (
      <div className="p-6 text-[#666]">Загрузка…</div>
    )
  }

  return (
    <div className="p-6 overflow-auto">
      <div className="flex mb-5">
        {role !== 'lawyer' && (
          <select className="w-40 py-2 px-2.5 border border-black/20 rounded-lg text-[13px] bg-white font-[inherit] outline-none">
            <option>Все юристы</option>
          </select>
        )}
        <button type="button" className="ml-auto inline-flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg text-[13px] border border-primary bg-primary text-white hover:bg-primary-hover transition-all font-[inherit]">
          + Добавить долг
        </button>
      </div>
      <div className={`grid gap-3 items-start ${visibleColumns.length === 6 ? 'grid-cols-6' : 'grid-cols-5'}`}>
        {visibleColumns.map((col) => (
          <div key={col.key} className="bg-card-bg rounded-xl p-3">
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-sidebar-border">
              <div className="flex items-center gap-1.5">
                <div
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: col.color }}
                />
                <span className="text-[13px] font-medium">{col.label}</span>
              </div>
              <span className="bg-white border border-sidebar-border rounded-full text-[11px] px-1.5 py-0.5 text-[#666]">
                {byStage[col.key].length}
              </span>
            </div>
            {byStage[col.key].map((d) => (
              <div key={d.id} className="relative">
                <DebtCard {...debtToCard(d)} />
                {isHead && (
                  <>
                    <button
                      type="button"
                      onClick={() => setAssignOpenId(assignOpenId === d.id ? null : d.id)}
                      className="w-full -mt-1 mb-2 py-1.5 text-[11px] border border-dashed border-[#ccc] rounded-lg text-[#888] hover:border-primary hover:text-primary transition-colors font-[inherit]"
                    >
                      {d.lawyer_id ? '↺ Переназначить юриста' : '+ Назначить юриста'}
                    </button>
                    {assignOpenId === d.id && (
                      <AssignLawyerPopover
                        debt={d}
                        lawyers={lawyers}
                        onClose={() => setAssignOpenId(null)}
                        onSaved={loadDebts}
                      />
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Пустое состояние — под колонками, только когда нет назначенных дел */}
      {role === 'lawyer' && visibleDebts.length === 0 && (
        <div className="flex flex-col items-center justify-center mt-8 py-10 bg-card-bg rounded-xl border border-sidebar-border text-center">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="mb-4 text-[#ccc]">
            <path d="M8 12a4 4 0 0 1 4-4h8l4 4h12a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V12z"
              stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
            <path d="M16 28h16M16 34h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <div className="text-[15px] font-medium text-[#555]">Вам пока не назначено ни одного дела</div>
          <div className="text-[13px] text-[#aaa] mt-1.5">Обратитесь к руководителю для назначения дел</div>
        </div>
      )}
    </div>
  )
}
