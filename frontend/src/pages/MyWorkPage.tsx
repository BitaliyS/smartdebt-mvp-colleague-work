import { useEffect, useState } from 'react'
import { debtsApi, type DebtListItem } from '../api/client'

// ── Нормализация этапа ─────────────────────────────────────────────────────
const LABEL_TO_KEY: Record<string, string> = {
  'Новый':             'new',
  'Принято в работу':  'overdue',
  'Просрочка':         'overdue',
  'Претензия':         'claim',
  'Суд':               'court',
  'Исполнение':        'execution',
  'Завершено':         'completed',
}
const VALID_KEYS = new Set(['new','overdue','claim','court','execution','completed'])
function normStage(raw: string | null | undefined): string {
  if (!raw) return 'overdue'
  if (VALID_KEYS.has(raw)) return raw
  return LABEL_TO_KEY[raw] ?? 'overdue'
}

function formatNum(n: number | string): string {
  const v = typeof n === 'string' ? parseFloat(n) : n
  return isNaN(v) ? '0' : new Intl.NumberFormat('ru-RU').format(v) + ' ₽'
}

function formatDate(s: string | null): string {
  if (!s) return '—'
  return new Date(s).toLocaleDateString('ru-RU')
}

// ── Этапы воронки ──────────────────────────────────────────────────────────
const FUNNEL_STAGES = [
  { key: 'overdue',   label: 'Назначено мне', color: '#378ADD' },
  { key: 'claim',     label: 'Претензия',     color: '#EF9F27' },
  { key: 'court',     label: 'Суд',           color: '#E24B4A' },
  { key: 'execution', label: 'Исполнение',    color: '#639922' },
  { key: 'completed', label: 'Завершено',     color: '#9E9E9E' },
]

// ── Последние действия (имитация) ──────────────────────────────────────────
const RECENT_ACTIONS = [
  { icon: '📄', desc: 'Отправлена претензия',        debtor: 'ООО «СтройГрупп»',    date: '18.03.2026' },
  { icon: '⚖️', desc: 'Подано исковое заявление',    debtor: 'АО «ТехноМаш»',       date: '15.03.2026' },
  { icon: '📋', desc: 'Получен исполнительный лист', debtor: 'ИП Харитонов В.Р.',   date: '12.03.2026' },
  { icon: '🏦', desc: 'Направлено в ФССП',           debtor: 'ООО «Альфа-Трейд»',   date: '10.03.2026' },
  { icon: '✅', desc: 'Долг погашен полностью',       debtor: 'ЗАО «МегаЛогистик»', date: '05.03.2026' },
]

// ── Имитационные дедлайны (если нет реальных) ─────────────────────────────
const MOCK_DEADLINES = [
  { name: 'ООО «СтройГрупп»',  amount: '1 240 000 ₽', daysLeft: 4  },
  { name: 'ИП Харитонов В.Р.', amount: '380 000 ₽',   daysLeft: 11 },
  { name: 'АО «ТехноМаш»',    amount: '2 100 000 ₽', daysLeft: 28 },
]

// ── Компонент ──────────────────────────────────────────────────────────────
export function MyWorkPage() {
  const [myDebts, setMyDebts] = useState<DebtListItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    debtsApi
      .list({ is_active: true })
      .then((r) => setMyDebts(r.data.filter((d) => d.lawyer_id === 2)))
      .catch(() => setMyDebts([]))
      .finally(() => setLoading(false))
  }, [])

  // ── Метрики ──────────────────────────────────────────────────────────────
  const activeCount = myDebts.length

  // ── Топ-3 ближайших дедлайна ─────────────────────────────────────────────
  const deadlines: { name: string; amount: string; daysLeft: number }[] =
    myDebts.length > 0
      ? myDebts
          .filter((d) => d.due_date)
          .map((d) => ({
            name: d.contragent_name,
            amount: formatNum(d.balance),
            daysLeft: Math.ceil(
              (new Date(d.due_date!).getTime() - Date.now()) / 86_400_000,
            ),
          }))
          .sort((a, b) => a.daysLeft - b.daysLeft)
          .slice(0, 3)
      : MOCK_DEADLINES

  // ── Воронка ───────────────────────────────────────────────────────────────
  const stageCounts: Record<string, number> = {}
  for (const s of FUNNEL_STAGES) stageCounts[s.key] = 0
  for (const d of myDebts) stageCounts[normStage(d.stage_name)] = (stageCounts[normStage(d.stage_name)] ?? 0) + 1
  const maxCount = Math.max(1, ...Object.values(stageCounts))

  if (loading) return <div className="p-6 text-[#666]">Загрузка…</div>

  return (
    <div className="p-6 space-y-5">

      {/* ── Блок 1: Метрики ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-white border border-sidebar-border rounded-xl p-4">
          <div className="text-xs text-[#aaa] mb-1.5">Дел в работе</div>
          <div className="text-2xl font-semibold text-primary">{activeCount}</div>
        </div>
        <div className="bg-white border border-sidebar-border rounded-xl p-4">
          <div className="text-xs text-[#aaa] mb-1.5">Горят сроки</div>
          <div className="text-2xl font-semibold text-danger-dark">2</div>
        </div>
        <div className="bg-white border border-sidebar-border rounded-xl p-4">
          <div className="text-xs text-[#aaa] mb-1.5">Закрыто за месяц</div>
          <div className="text-2xl font-semibold text-success">3</div>
        </div>
        <div className="bg-white border border-sidebar-border rounded-xl p-4">
          <div className="text-xs text-[#aaa] mb-1.5">Средний срок закрытия</div>
          <div className="text-2xl font-semibold">42 <span className="text-sm font-normal text-[#aaa]">дн</span></div>
        </div>
      </div>

      {/* ── Блоки 2+3 в одну строку ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-5">

        {/* Блок 2: Ближайшие дедлайны */}
        <div className="bg-white border border-sidebar-border rounded-xl p-5">
          <div className="text-[13px] font-medium mb-1">Ближайшие дедлайны</div>
          <div className="text-[11px] text-[#aaa] mb-4">Топ-3 дела по истечению СИД</div>
          <div className="space-y-2.5">
            {deadlines.map((d, i) => {
              const isRed    = d.daysLeft < 7
              const isYellow = d.daysLeft >= 7 && d.daysLeft <= 30
              return (
                <div key={i} className="flex items-center gap-3 py-2.5 px-3 rounded-lg bg-card-bg">
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium truncate">{d.name}</div>
                    <div className="text-[11px] text-[#aaa] mt-0.5">{d.amount}</div>
                  </div>
                  <div className={`text-[13px] font-semibold whitespace-nowrap ${
                    isRed ? 'text-danger-dark' : isYellow ? 'text-[#d97706]' : 'text-[#555]'
                  }`}>
                    {d.daysLeft > 0 ? `${d.daysLeft} дн` : 'Истёк!'}
                  </div>
                </div>
              )
            })}
            {deadlines.length === 0 && (
              <div className="text-[13px] text-[#aaa] text-center py-4">Нет дел с дедлайнами</div>
            )}
          </div>
        </div>

        {/* Блок 3: Мини-воронка */}
        <div className="bg-white border border-sidebar-border rounded-xl p-5">
          <div className="text-[13px] font-medium mb-1">Мои дела по этапам</div>
          <div className="text-[11px] text-[#aaa] mb-4">Распределение по воронке</div>
          <div className="space-y-2">
            {FUNNEL_STAGES.map((s) => {
              const cnt   = stageCounts[s.key] ?? 0
              const width = Math.round((cnt / maxCount) * 100)
              return (
                <div key={s.key} className="flex items-center gap-2.5">
                  <div className="text-[11px] text-[#666] w-24 flex-shrink-0">{s.label}</div>
                  <div className="flex-1 h-6 bg-card-bg rounded overflow-hidden">
                    {width > 0 && (
                      <div
                        className="h-full rounded flex items-center pl-2 text-[11px] font-medium text-white transition-all"
                        style={{ width: `${Math.max(width, 12)}%`, backgroundColor: s.color }}
                      >
                        {cnt}
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] text-[#aaa] w-6 text-right">{cnt}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── Блок 4: Последние действия ──────────────────────────────────── */}
      <div className="bg-white border border-sidebar-border rounded-xl p-5">
        <div className="text-[13px] font-medium mb-1">Последние действия</div>
        <div className="text-[11px] text-[#aaa] mb-4">История работы по делам</div>
        <div className="divide-y divide-black/[0.06]">
          {RECENT_ACTIONS.map((a, i) => (
            <div key={i} className="flex items-center gap-3 py-2.5">
              <span className="text-lg leading-none w-6 text-center flex-shrink-0">{a.icon}</span>
              <div className="flex-1 min-w-0">
                <span className="text-[13px] text-[#1a1a1a]">{a.desc}</span>
                <span className="text-[13px] text-[#aaa] mx-1.5">·</span>
                <span className="text-[13px] text-[#555]">{a.debtor}</span>
              </div>
              <span className="text-[11px] text-[#aaa] flex-shrink-0">{a.date}</span>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}
