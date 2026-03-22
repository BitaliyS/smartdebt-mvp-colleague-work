import { useEffect, useState } from 'react'
import { debtsApi, type DebtHistoryItem } from '../../api/client'

// ── Маппинг action → dot-тип и человекочитаемое описание ─────────────────────

type DotType = 'sys' | 'lw' | 'mg' | 'ok' | 'al'

const STAGE_RU: Record<string, string> = {
  new: 'Новый',
  overdue: 'Принято в работу',
  claim: 'Претензия',
  court: 'Суд',
  execution: 'Исполнение',
  completed: 'Завершено',
}

function resolveDot(action: string): DotType {
  switch (action) {
    case 'workflow_stage_moved': return 'lw'
    case 'workflow_suspended':   return 'al'
    case 'payment_added':        return 'ok'
    case 'choe_calculated':      return 'lw'
    case 'generate_document':    return 'mg'
    case 'lawyer_assigned':      return 'mg'
    case 'sync_debts':           return 'sys'
    default:                     return 'sys'
  }
}

function resolveLabel(item: DebtHistoryItem): string {
  const d = item.details_json ?? {}
  switch (item.action) {
    case 'workflow_stage_moved': {
      const from = STAGE_RU[String(d.from_stage)] ?? d.from_stage
      const to   = STAGE_RU[String(d.to_stage)]   ?? d.to_stage
      return `Переход этапа: ${from} → ${to}`
    }
    case 'workflow_suspended':
      return 'Производство приостановлено'
    case 'payment_added': {
      const amount = d.amount ? Number(d.amount).toLocaleString('ru-RU') + ' ₽' : ''
      return `Платёж получен${amount ? ': ' + amount : ''}`
    }
    case 'choe_calculated': {
      const val = d.choe_value ? Number(d.choe_value).toLocaleString('ru-RU') + ' ₽' : ''
      return `Рассчитан ЧОЭ${val ? ': ' + val : ''}`
    }
    case 'generate_document': {
      const docType = String(d.document_type ?? '')
      const typeRu: Record<string, string> = {
        claim: 'Претензия', lawsuit: 'Исковое заявление', execution: 'Исполнительный лист',
      }
      return `Сформирован документ${docType ? ': ' + (typeRu[docType] ?? docType) : ''}`
    }
    case 'lawyer_assigned': {
      const toId = d.to_lawyer_id
      if (!toId) return 'Юрист снят с дела'
      return `Назначен юрист (ID ${toId})`
    }
    case 'sync_debts':
      return 'Карточка создана (синхронизация)'
    default:
      return item.action
  }
}

function resolveComment(item: DebtHistoryItem): string | null {
  const d = item.details_json ?? {}
  if (item.action === 'workflow_stage_moved' || item.action === 'workflow_suspended') {
    return (d.comment as string) || null
  }
  return null
}

function formatTs(ts: string): string {
  const d = new Date(ts)
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
    + ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

// ── Dot цвета ─────────────────────────────────────────────────────────────────

const DOT_CLASSES: Record<DotType, string> = {
  sys: 'bg-[#bbb]',
  lw:  'bg-primary',
  mg:  'bg-[#2aaaaa]',
  ok:  'bg-success',
  al:  'bg-warning',
}

const DOT_LABEL_CLASSES: Record<DotType, string> = {
  sys: 'bg-[#f5f5f5] text-[#888] border-[#e0e0e0]',
  lw:  'bg-primary-tint text-primary border-primary/20',
  mg:  'bg-[#e6f7f7] text-[#2aaaaa] border-[#99d6d6]',
  ok:  'bg-[#EAF3DE] text-success border-[#b5d98a]',
  al:  'bg-[#FAEEDA] text-warning border-warning/40',
}

const DOT_LABELS: Record<DotType, string> = {
  sys: 'Система',
  lw:  'Юрист',
  mg:  'Менеджер',
  ok:  'Оплата',
  al:  'Предупреждение',
}

// ── Компонент ─────────────────────────────────────────────────────────────────

interface Props {
  debtId: number
}

export function DebtHistory({ debtId }: Props) {
  const [items, setItems]       = useState<DebtHistoryItem[]>([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState<string | null>(null)

  useEffect(() => {
    if (!debtId || isNaN(debtId)) return
    setLoading(true)
    debtsApi
      .history(debtId)
      .then((r) => setItems(r.data))
      .catch(() => setError('Не удалось загрузить историю'))
      .finally(() => setLoading(false))
  }, [debtId])

  return (
    <div className="bg-white border border-sidebar-border rounded-xl p-5">
      <div className="text-[13px] font-medium mb-4 pb-2.5 border-b border-black/08">
        История по делу
      </div>

      {loading && (
        <div className="py-6 text-center text-[13px] text-[#bbb]">Загрузка…</div>
      )}

      {!loading && error && (
        <div className="py-6 text-center text-[13px] text-danger-dark">{error}</div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="py-6 text-center text-[13px] text-[#bbb]">
          История действий пока пуста
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="relative">
          {/* Вертикальная линия */}
          <div className="absolute left-[9px] top-2 bottom-2 w-[2px] bg-[#ececec]" />

          <div className="flex flex-col gap-0">
            {items.map((item, idx) => {
              const dot     = resolveDot(item.action)
              const label   = resolveLabel(item)
              const comment = resolveComment(item)
              const isLast  = idx === items.length - 1

              return (
                <div
                  key={item.id}
                  className={`flex gap-3.5 pb-4 ${isLast ? '' : ''}`}
                >
                  {/* Dot */}
                  <div className="relative z-10 flex-shrink-0 mt-[2px]">
                    <div className={`w-5 h-5 rounded-full ${DOT_CLASSES[dot]} flex items-center justify-center`}>
                      <div className="w-[7px] h-[7px] rounded-full bg-white opacity-80" />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2 mb-0.5">
                      <span className="text-[13px] font-medium leading-snug">{label}</span>
                      <span className={`inline-flex items-center px-1.5 py-0 rounded text-[10px] font-medium border ${DOT_LABEL_CLASSES[dot]}`}>
                        {DOT_LABELS[dot]}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-[#aaa]">
                      {item.author_name && (
                        <span>{item.author_name}</span>
                      )}
                      {item.author_name && <span>·</span>}
                      <span>{formatTs(item.timestamp)}</span>
                    </div>

                    {comment && (
                      <div className="mt-1.5 text-[12px] text-[#555] bg-[#f8f8f8] rounded-lg px-3 py-2 border border-black/06 leading-snug">
                        {comment}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
