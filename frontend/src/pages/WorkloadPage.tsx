import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

// ── MessageModal ───────────────────────────────────────────────────────────
function MessageModal({ name, onClose }: { name: string; onClose: () => void }) {
  const [text, setText] = useState('')

  return (
    <div
      className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl p-6 w-[480px] max-w-[92vw] border border-black/20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Заголовок */}
        <div className="text-base font-medium mb-4">Сообщение для {name}</div>

        {/* Кому */}
        <div className="mb-3.5">
          <label className="block text-xs text-[#666] mb-1">Кому</label>
          <div className="flex items-center gap-2">
            <div className="flex-1 py-2 px-2.5 border border-black/20 rounded-lg text-[13px] bg-card-bg text-[#555] select-none">
              {name}
            </div>
            <button
              type="button"
              disabled
              title="Недоступно в демо-режиме"
              className="py-1.5 px-2.5 rounded-lg text-[12px] border border-black/10 bg-card-bg text-[#bbb] cursor-not-allowed"
            >
              Копия
            </button>
            <button
              type="button"
              disabled
              title="Недоступно в демо-режиме"
              className="py-1.5 px-2.5 rounded-lg text-[12px] border border-black/10 bg-card-bg text-[#bbb] cursor-not-allowed"
            >
              Скр. копия
            </button>
          </div>
        </div>

        {/* Сообщение */}
        <div className="mb-4">
          <label className="block text-xs text-[#666] mb-1">Сообщение</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Введите текст сообщения..."
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none resize-y h-24"
          />
        </div>

        {/* Кнопки */}
        <div className="flex items-center gap-2">
          {/* Скрепка */}
          <div className="relative group">
            <button
              type="button"
              disabled
              className="flex items-center justify-center w-8 h-8 rounded-lg border border-black/10 bg-card-bg text-[#bbb] cursor-not-allowed"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M12.5 6.5L6.5 12.5C5.1 13.9 2.9 13.9 1.5 12.5C0.1 11.1 0.1 8.9 1.5 7.5L7.5 1.5C8.4 0.6 9.9 0.6 10.8 1.5C11.7 2.4 11.7 3.9 10.8 4.8L4.8 10.8C4.3 11.3 3.6 11.3 3.1 10.8C2.6 10.3 2.6 9.6 3.1 9.1L8.5 3.7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
              </svg>
            </button>
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block bg-[#333] text-white text-[11px] rounded px-2 py-1 whitespace-nowrap pointer-events-none">
              Недоступно в демо-режиме
            </div>
          </div>

          <div className="flex-1" />

          <button
            type="button"
            onClick={onClose}
            className="py-1.5 px-3.5 rounded-lg text-[13px] border border-black/20 bg-white hover:bg-card-bg font-[inherit]"
          >
            Отмена
          </button>

          <div className="relative group">
            <button
              type="button"
              disabled
              className="py-1.5 px-3.5 rounded-lg text-[13px] border border-black/10 bg-card-bg text-[#bbb] cursor-not-allowed font-[inherit]"
            >
              Отправить
            </button>
            <div className="absolute bottom-full right-0 mb-1.5 hidden group-hover:block bg-[#333] text-white text-[11px] rounded px-2 py-1 whitespace-nowrap pointer-events-none">
              Недоступно в демо-режиме
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Типы периода ───────────────────────────────────────────────────────────
type WPeriod = 'month' | 'prev-month' | 'curr-quarter' | 'prev-quarter' | 'year' | 'custom'

interface DateRange { from: string; to: string }

const PERIOD_OPTIONS: { value: WPeriod; label: string }[] = [
  { value: 'month',        label: 'Текущий месяц' },
  { value: 'prev-month',   label: 'Прошедший месяц' },
  { value: 'curr-quarter', label: 'Текущий квартал' },
  { value: 'prev-quarter', label: 'Прошедший квартал' },
  { value: 'year',         label: 'Год' },
  { value: 'custom',       label: 'Выбрать даты' },
]

// ── Вспомогательные функции ────────────────────────────────────────────────
function toDateStr(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}
function fmtDate(s: string) {
  if (!s) return ''
  const [y, m, d] = s.split('-')
  return `${d}.${m}.${y}`
}
function daysInMonth(y: number, m: number) { return new Date(y, m + 1, 0).getDate() }
function firstWeekday(y: number, m: number) { const d = new Date(y, m, 1).getDay(); return d === 0 ? 6 : d - 1 }

const MONTHS_RU = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь']
const WEEKDAYS  = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
const NOW_YEAR  = new Date().getFullYear()
const YEARS     = Array.from({ length: NOW_YEAR - 2000 + 1 }, (_, i) => 2000 + i)

// ── WorkloadPeriodFilter ───────────────────────────────────────────────────
interface FilterProps {
  period: WPeriod
  dateRange: DateRange
  onChange: (p: WPeriod, dr?: DateRange) => void
}

function WorkloadPeriodFilter({ period, dateRange, onChange }: FilterProps) {
  const now = new Date()
  const todayStr = toDateStr(now.getFullYear(), now.getMonth(), now.getDate())

  const [showMenu, setShowMenu]         = useState(false)
  const [showCal, setShowCal]           = useState(false)
  const [selecting, setSelecting]       = useState<'start' | 'end'>('start')
  const [tempStart, setTempStart]       = useState('')
  const [hoverDate, setHoverDate]       = useState('')
  const [viewYear, setViewYear]         = useState(now.getFullYear())
  const [viewMonth, setViewMonth]       = useState(now.getMonth())
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setShowMenu(false); setShowCal(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  const label =
    period === 'custom' && dateRange.from && dateRange.to
      ? `${fmtDate(dateRange.from)}–${fmtDate(dateRange.to)}`
      : PERIOD_OPTIONS.find((o) => o.value === period)?.label ?? 'Период'

  function handleOption(v: WPeriod) {
    setShowMenu(false)
    if (v === 'custom') {
      setShowCal(true); setSelecting('start')
      setTempStart(''); setHoverDate('')
      setViewYear(now.getFullYear()); setViewMonth(now.getMonth())
    } else {
      onChange(v)
    }
  }

  function handleDayClick(ds: string) {
    if (selecting === 'start') { setTempStart(ds); setSelecting('end') }
    else {
      let from = tempStart, to = ds
      if (to < from) { [from, to] = [to, from] }
      onChange('custom', { from, to })
      setShowCal(false); setTempStart(''); setHoverDate('')
    }
  }

  function dayClass(ds: string) {
    const effEnd = selecting === 'end' && hoverDate ? hoverDate : ''
    const rs = tempStart && effEnd ? (tempStart < effEnd ? tempStart : effEnd) : ''
    const re = tempStart && effEnd ? (tempStart < effEnd ? effEnd : tempStart) : ''
    if (ds === tempStart || (effEnd && ds === effEnd))
      return 'bg-primary text-white rounded-full font-medium'
    if (rs && re && ds > rs && ds < re) return 'bg-primary/10 text-primary'
    return `hover:bg-card-bg rounded-full text-[#1a1a1a]${ds === todayStr ? ' font-semibold' : ''}`
  }

  const dim = daysInMonth(viewYear, viewMonth)
  const fw  = firstWeekday(viewYear, viewMonth)
  const prevMo = () => { if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) } else setViewMonth(m => m - 1) }
  const nextMo = () => { if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) } else setViewMonth(m => m + 1) }

  return (
    <div className="relative" ref={ref}>
      {/* Trigger */}
      <button
        onClick={() => { setShowMenu(v => !v); setShowCal(false) }}
        className="flex items-center gap-1.5 bg-card-bg border border-black/10 rounded-lg py-1.5 px-3 text-[13px] text-[#1a1a1a] outline-none cursor-pointer hover:border-black/20 transition-colors whitespace-nowrap"
      >
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" className="text-[#666] flex-shrink-0">
          <rect x="1" y="2" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.3"/>
          <path d="M1 6h12" stroke="currentColor" strokeWidth="1.3"/>
          <path d="M4 1v2M10 1v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
        </svg>
        <span>{label}</span>
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" className="flex-shrink-0">
          <path d="M1 1l4 4 4-4" stroke="#666" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>

      {/* Dropdown */}
      {showMenu && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-black/10 rounded-xl shadow-lg z-50 py-1 min-w-[190px]">
          {PERIOD_OPTIONS.map((o) => (
            <button
              key={o.value}
              onClick={() => handleOption(o.value)}
              className={`w-full text-left px-4 py-2 text-[13px] hover:bg-card-bg transition-colors ${
                period === o.value ? 'text-primary font-medium' : 'text-[#1a1a1a]'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}

      {/* Calendar */}
      {showCal && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-black/10 rounded-xl shadow-lg z-50 p-4 w-[288px]">
          <div className="text-[11px] text-center text-[#666] mb-3 font-medium">
            {selecting === 'start' ? 'Выберите начало периода' : 'Выберите конец периода'}
          </div>
          {/* Nav */}
          <div className="flex items-center gap-1 mb-3">
            <button onClick={prevMo} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-card-bg text-[#666] text-lg leading-none">‹</button>
            <div className="flex-1 flex items-center justify-center gap-1">
              <select value={viewMonth} onChange={e => setViewMonth(Number(e.target.value))}
                className="text-[12px] font-medium bg-transparent border-none outline-none cursor-pointer text-[#1a1a1a]">
                {MONTHS_RU.map((m, i) => <option key={i} value={i}>{m}</option>)}
              </select>
              <select value={viewYear} onChange={e => setViewYear(Number(e.target.value))}
                className="text-[12px] font-medium bg-transparent border-none outline-none cursor-pointer text-[#1a1a1a] w-[54px]">
                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <button onClick={nextMo} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-card-bg text-[#666] text-lg leading-none">›</button>
          </div>
          {/* Weekdays */}
          <div className="grid grid-cols-7 mb-0.5">
            {WEEKDAYS.map(d => <div key={d} className="text-[10px] text-[#aaa] text-center py-1">{d}</div>)}
          </div>
          {/* Days */}
          <div className="grid grid-cols-7">
            {Array.from({ length: fw }).map((_, i) => <div key={`g${i}`} />)}
            {Array.from({ length: dim }, (_, i) => {
              const day = i + 1
              const ds = toDateStr(viewYear, viewMonth, day)
              return (
                <button key={day} onClick={() => handleDayClick(ds)}
                  onMouseEnter={() => selecting === 'end' && setHoverDate(ds)}
                  onMouseLeave={() => selecting === 'end' && setHoverDate('')}
                  className={`h-8 w-full text-[12px] transition-colors ${dayClass(ds)}`}>
                  {day}
                </button>
              )
            })}
          </div>
          {tempStart && (
            <div className="mt-3 pt-2.5 border-t border-black/5 text-[11px] text-center text-[#666]">
              {fmtDate(tempStart)}{selecting === 'end' && hoverDate ? ` – ${fmtDate(hoverDate)}` : ''}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Данные ─────────────────────────────────────────────────────────────────
function sr(seed: number, idx: number) {
  const x = Math.sin(seed * 9301 + idx * 49297) * 43758.5453
  return x - Math.floor(x)
}
function jit(base: number, seed: number, idx: number, spread = 0.25) {
  return base * (1 - spread / 2 + sr(seed, idx) * spread)
}

const BURNING_CASES = [
  { id: 1, debtor: 'ООО «Стройгрупп»',         lawyer: 'Иванов Д.С.',  daysLeft: 3  },
  { id: 2, debtor: 'ИП Харитонов В.Р.',          lawyer: 'Петрова А.О.', daysLeft: 6  },
  { id: 3, debtor: 'АО «ТехноМаш»',             lawyer: 'Козлов М.Ю.',  daysLeft: 9  },
  { id: 4, debtor: 'ООО «Альфа-Трейд»',         lawyer: 'Иванов Д.С.',  daysLeft: 12 },
  { id: 5, debtor: 'ЗАО «МегаЛогистик»',        lawyer: 'Петрова А.О.', daysLeft: 14 },
]

const LAWYER_STATUS: Record<number, { label: string; color: string }> = {
  1: { label: 'На рабочем месте',              color: '#22c55e' },
  2: { label: 'В суде',                        color: '#eab308' },
  3: { label: 'Отпуск 15.03.2026–31.03.2026',  color: '#9ca3af' },
}

const BASE_LAWYERS = [
  { id: 1, name: 'Иванов Дмитрий Сергеевич',  activeCases: 12, sumMln: 18.4, closed: 5,  avgDays: 42 },
  { id: 2, name: 'Петрова Анна Олеговна',       activeCases:  9, sumMln: 11.7, closed: 3,  avgDays: 38 },
  { id: 3, name: 'Козлов Михаил Юрьевич',       activeCases: 14, sumMln: 22.1, closed: 7,  avgDays: 55 },
]

function periodMultiplier(period: WPeriod, dr: DateRange): number {
  if (period === 'month' || period === 'prev-month') return 1
  if (period === 'curr-quarter' || period === 'prev-quarter') return 3
  if (period === 'year') return 12
  if (period === 'custom' && dr.from && dr.to) {
    const days = Math.round((new Date(dr.to).getTime() - new Date(dr.from).getTime()) / 86_400_000) + 1
    return Math.max(1, days / 30)
  }
  return 1
}

// ── Страница ───────────────────────────────────────────────────────────────
export function WorkloadPage() {
  const [period, setPeriod]       = useState<WPeriod>('month')
  const [dateRange, setDateRange] = useState<DateRange>({ from: '', to: '' })
  const [seed, setSeed]           = useState(1)
  const [msgTarget, setMsgTarget] = useState<string | null>(null)
  const openMsg = useCallback((name: string) => setMsgTarget(name), [])

  function handleChange(p: WPeriod, dr?: DateRange) {
    setPeriod(p)
    if (dr) setDateRange(dr)
    setSeed(s => s + 1)
  }

  const rows = useMemo(() => {
    const m = periodMultiplier(period, dateRange)
    return BASE_LAWYERS.map((l, li) => ({
      ...l,
      activeCases: Math.round(jit(l.activeCases,        seed, li * 10 + 0)),
      sumMln:      +(jit(l.sumMln,                      seed, li * 10 + 1) * Math.sqrt(m)).toFixed(1),
      closed:      Math.round(jit(l.closed * m,         seed, li * 10 + 2)),
      avgDays:     Math.round(jit(l.avgDays,            seed, li * 10 + 3)),
    }))
  }, [seed, period, dateRange])

  const summary = useMemo(() => {
    const totalActive  = rows.reduce((s, r) => s + r.activeCases, 0)
    const totalClosed  = rows.reduce((s, r) => s + r.closed, 0)
    const avgDays      = Math.round(rows.reduce((s, r) => s + r.avgDays, 0) / rows.length)
    // «Истекают сроки» — имитация: ~18% от активных дел, меняется с seed
    const expiring     = Math.max(1, Math.round(totalActive * (0.12 + sr(seed, 99) * 0.12)))
    return { totalActive, totalClosed, avgDays, expiring }
  }, [rows, seed])

  return (
    <div className="p-6">
      {msgTarget && <MessageModal name={msgTarget} onClose={() => setMsgTarget(null)} />}

      {/* Метрики */}
      <div className="grid grid-cols-5 gap-3 mb-5">
        <Link
          to="/registry?stage=new"
          className="bg-card-bg rounded-lg p-4 block hover:bg-danger/5 hover:ring-1 hover:ring-danger/20 transition-all rounded-lg"
        >
          <div className="text-xs text-[#666] mb-1.5">Новые дела</div>
          <div className="text-[13px] font-bold text-danger-dark">1</div>
        </Link>
        <div className="bg-card-bg rounded-lg p-4">
          <div className="text-xs text-[#666] mb-1.5">Дел в работе</div>
          <div className="text-[13px] font-bold">{summary.totalActive}</div>
        </div>
        <div className="bg-card-bg rounded-lg p-4">
          <div className="text-xs text-[#666] mb-1.5">Истекают сроки</div>
          <div className="text-[13px] font-bold text-danger-dark">{summary.expiring}</div>
        </div>
        <div className="bg-card-bg rounded-lg p-4">
          <div className="text-xs text-[#666] mb-1.5">Закрыто за период</div>
          <div className="text-[13px] font-bold text-success">{summary.totalClosed}</div>
        </div>
        <div className="bg-card-bg rounded-lg p-4">
          <div className="text-xs text-[#666] mb-1.5">Средний срок закрытия</div>
          <div className="text-[13px] font-bold">{summary.avgDays} <span className="text-sm font-normal text-[#888]">дн</span></div>
        </div>
      </div>

      {/* Фильтр */}
      <div className="flex items-center mb-5">
        <WorkloadPeriodFilter period={period} dateRange={dateRange} onChange={handleChange} />
      </div>

      {/* Таблица */}
      <div className="bg-white border border-sidebar-border rounded-xl overflow-hidden">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="text-[11px] text-[#aaa] text-left py-2.5 px-4 border-b border-sidebar-border font-medium">Юрист</th>
              <th className="text-[11px] text-[#aaa] text-left py-2.5 px-4 border-b border-sidebar-border font-medium">Статус</th>
              <th className="text-[11px] text-[#aaa] text-right py-2.5 px-4 border-b border-sidebar-border font-medium">Активных дел</th>
              <th className="text-[11px] text-[#aaa] text-right py-2.5 px-4 border-b border-sidebar-border font-medium">Сумма в работе, млн ₽</th>
              <th className="text-[11px] text-[#aaa] text-right py-2.5 px-4 border-b border-sidebar-border font-medium">Закрыто за период</th>
              <th className="text-[11px] text-[#aaa] text-right py-2.5 px-4 border-b border-sidebar-border font-medium">Средний срок закрытия, дн</th>
              <th className="border-b border-sidebar-border" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.id} className={`hover:bg-[#f9f9f7] ${i < rows.length - 1 ? 'border-b border-black/[0.07]' : ''}`}>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-primary-tint flex items-center justify-center text-[11px] font-medium text-primary flex-shrink-0">
                      {row.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                    </div>
                    <span className="text-[13px] font-medium text-[#1a1a1a]">{row.name}</span>
                  </div>
                </td>
                <td className="py-3 px-4">
                  {(() => {
                    const s = LAWYER_STATUS[row.id]
                    return (
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                        <span className="text-[12px] text-[#555]">{s.label}</span>
                      </div>
                    )
                  })()}
                </td>
                <td className="py-3 px-4 text-right">
                  <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-full text-[12px] font-medium bg-primary-tint text-primary">
                    {row.activeCases}
                  </span>
                </td>
                <td className="py-3 px-4 text-right text-[13px] font-medium text-primary">
                  {row.sumMln.toFixed(1).replace('.', ',')}
                </td>
                <td className="py-3 px-4 text-right text-[13px] text-[#555]">{row.closed}</td>
                <td className="py-3 px-4 text-right text-[13px] text-[#555]">{row.avgDays}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => openMsg(row.name)}
                    className="text-[12px] text-primary border border-primary/30 hover:bg-primary-tint rounded-lg px-3 py-1 transition-colors"
                  >
                    Написать сообщение
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Нижние блоки */}
      <div className="grid grid-cols-2 gap-4 mt-4">

        {/* Активность команды */}
        <div className="bg-white border border-sidebar-border rounded-xl p-5">
          <div className="text-[13px] font-medium mb-1">Активность команды</div>
          <div className="text-[11px] text-[#aaa] mb-4">Активных дел vs закрыто за период</div>
          <div className="h-[180px]">
            <Bar
              data={{
                labels: rows.map(r => r.name.split(' ')[0]),
                datasets: [
                  {
                    label: 'Активных дел',
                    data: rows.map(r => r.activeCases),
                    backgroundColor: '#378ADD',
                    borderRadius: 4,
                    borderSkipped: false,
                  },
                  {
                    label: 'Закрыто за период',
                    data: rows.map(r => r.closed),
                    backgroundColor: '#639922',
                    borderRadius: 4,
                    borderSkipped: false,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom',
                    labels: { font: { size: 11 }, boxWidth: 12, padding: 12 },
                  },
                },
                scales: {
                  x: { grid: { display: false }, ticks: { font: { size: 11 } } },
                  y: {
                    grid: { color: 'rgba(128,128,128,0.1)' },
                    ticks: { font: { size: 10 }, stepSize: 1 },
                    beginAtZero: true,
                  },
                },
              }}
            />
          </div>
        </div>

        {/* Горящие дела */}
        <div className="bg-white border border-sidebar-border rounded-xl p-5">
          <div className="text-[13px] font-medium mb-1">Горящие дела</div>
          <div className="text-[11px] text-[#aaa] mb-4">Истекает СИД в ближайшие 14 дней</div>
          <div className="space-y-2">
            {BURNING_CASES.map((c) => {
              const isRed    = c.daysLeft < 7
              const isYellow = c.daysLeft >= 7 && c.daysLeft <= 14
              return (
                <div key={c.id} className="flex items-center gap-3 py-2 px-3 rounded-lg bg-card-bg">
                  <div className="flex-1 min-w-0">
                    <div className="text-[12px] font-medium text-[#1a1a1a] truncate">{c.debtor}</div>
                    <div className="text-[11px] text-[#888]">{c.lawyer}</div>
                  </div>
                  <div className={`text-[12px] font-semibold whitespace-nowrap ${isRed ? 'text-danger-dark' : isYellow ? 'text-[#d97706]' : 'text-[#555]'}`}>
                    {c.daysLeft} дн
                  </div>
                  <div className="relative group flex-shrink-0">
                    <button
                      type="button"
                      disabled
                      className="text-[11px] border border-black/10 bg-white text-[#bbb] rounded-lg px-2.5 py-1 cursor-not-allowed"
                    >
                      Открыть дело
                    </button>
                    <div className="absolute bottom-full right-0 mb-1.5 hidden group-hover:block bg-[#333] text-white text-[11px] rounded px-2 py-1 whitespace-nowrap pointer-events-none z-10">
                      Недоступно в демо-режиме
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

      </div>
    </div>
  )
}
