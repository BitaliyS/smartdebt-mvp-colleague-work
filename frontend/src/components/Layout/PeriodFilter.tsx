import { useState, useRef, useEffect } from 'react'
import { usePeriod, Period } from '../../context/PeriodContext'

const MONTHS_RU = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
]
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: 'year', label: 'Текущий год' },
  { value: 'month', label: 'Текущий месяц' },
  { value: 'prev-month', label: 'Прошедший месяц' },
  { value: 'prev-quarter', label: 'Прошедший квартал' },
  { value: 'prev-year', label: 'Прошедший год' },
  { value: 'custom', label: 'Выбрать даты' },
]

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: CURRENT_YEAR - 2000 + 1 }, (_, i) => 2000 + i)

function toDateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function formatDisplay(dateStr: string): string {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-')
  return `${d}.${m}.${y}`
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstWeekday(year: number, month: number): number {
  const d = new Date(year, month, 1).getDay()
  return d === 0 ? 6 : d - 1 // Mon=0 … Sun=6
}

export function PeriodFilter() {
  const { period, setPeriod, dateRange, setDateRange } = usePeriod()

  const now = new Date()
  const todayStr = toDateStr(now.getFullYear(), now.getMonth(), now.getDate())

  const [showMenu, setShowMenu] = useState(false)
  const [showCalendar, setShowCalendar] = useState(false)
  const [selecting, setSelecting] = useState<'start' | 'end'>('start')
  const [tempStart, setTempStart] = useState('')
  const [hoverDate, setHoverDate] = useState('')
  const [viewYear, setViewYear] = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth())

  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setShowMenu(false)
        setShowCalendar(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const triggerLabel =
    period === 'custom' && dateRange.from && dateRange.to
      ? `${formatDisplay(dateRange.from)}–${formatDisplay(dateRange.to)}`
      : PERIOD_OPTIONS.find((o) => o.value === period)?.label ?? 'Текущий год'

  function openMenu() {
    setShowMenu((v) => !v)
    setShowCalendar(false)
  }

  function handleOptionClick(value: Period) {
    setShowMenu(false)
    if (value === 'custom') {
      setShowCalendar(true)
      setSelecting('start')
      setTempStart('')
      setHoverDate('')
      setViewYear(now.getFullYear())
      setViewMonth(now.getMonth())
    } else {
      setPeriod(value)
    }
  }

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1) }
    else setViewMonth((m) => m - 1)
  }

  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1) }
    else setViewMonth((m) => m + 1)
  }

  function handleDayClick(dateStr: string) {
    if (selecting === 'start') {
      setTempStart(dateStr)
      setSelecting('end')
    } else {
      let from = tempStart
      let to = dateStr
      if (to < from) { [from, to] = [to, from] }
      setPeriod('custom')
      setDateRange({ from, to })
      setShowCalendar(false)
      setTempStart('')
      setHoverDate('')
    }
  }

  function classForDay(dateStr: string): string {
    const effectiveEnd = selecting === 'end' && hoverDate ? hoverDate : ''
    const rangeStart = tempStart && effectiveEnd
      ? (tempStart < effectiveEnd ? tempStart : effectiveEnd)
      : ''
    const rangeEnd = tempStart && effectiveEnd
      ? (tempStart < effectiveEnd ? effectiveEnd : tempStart)
      : ''

    const isStart = dateStr === tempStart
    const isEnd = effectiveEnd && dateStr === effectiveEnd
    const inRange = rangeStart && rangeEnd && dateStr > rangeStart && dateStr < rangeEnd
    const isToday = dateStr === todayStr

    if (isStart || isEnd) {
      return 'bg-primary text-white rounded-full font-medium'
    }
    if (inRange) {
      return 'bg-primary/10 text-primary'
    }
    return [
      'hover:bg-card-bg rounded-full text-[#1a1a1a]',
      isToday ? 'font-semibold' : '',
    ].join(' ')
  }

  const daysInMonth = getDaysInMonth(viewYear, viewMonth)
  const firstWeekday = getFirstWeekday(viewYear, viewMonth)

  const previewStart = tempStart ? formatDisplay(tempStart) : ''
  const previewEnd = selecting === 'end' && hoverDate ? formatDisplay(hoverDate) : ''

  return (
    <div className="relative" ref={rootRef}>
      {/* Trigger */}
      <button
        onClick={openMenu}
        className="flex items-center gap-1.5 bg-card-bg border border-black/10 rounded-lg py-1.5 px-3 text-[13px] text-[#1a1a1a] outline-none cursor-pointer hover:border-black/20 transition-colors whitespace-nowrap"
      >
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" className="text-[#666] flex-shrink-0">
          <rect x="1" y="2" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.3"/>
          <path d="M1 6h12" stroke="currentColor" strokeWidth="1.3"/>
          <path d="M4 1v2M10 1v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
        </svg>
        <span>{triggerLabel}</span>
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" className="flex-shrink-0">
          <path d="M1 1l4 4 4-4" stroke="#666" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>

      {/* Dropdown menu */}
      {showMenu && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-black/10 rounded-xl shadow-lg z-50 py-1 min-w-[190px]">
          {PERIOD_OPTIONS.map((o) => (
            <button
              key={o.value}
              onClick={() => handleOptionClick(o.value)}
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
      {showCalendar && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-black/10 rounded-xl shadow-lg z-50 p-4 w-[288px]">
          {/* Hint */}
          <div className="text-[11px] text-center text-[#666] mb-3 font-medium">
            {selecting === 'start' ? 'Выберите начало периода' : 'Выберите конец периода'}
          </div>

          {/* Navigation */}
          <div className="flex items-center gap-1 mb-3">
            <button
              onClick={prevMonth}
              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-card-bg text-[#666] text-lg leading-none"
            >
              ‹
            </button>
            <div className="flex-1 flex items-center justify-center gap-1">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="text-[12px] font-medium bg-transparent border-none outline-none cursor-pointer text-[#1a1a1a]"
              >
                {MONTHS_RU.map((m, i) => (
                  <option key={i} value={i}>{m}</option>
                ))}
              </select>
              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="text-[12px] font-medium bg-transparent border-none outline-none cursor-pointer text-[#1a1a1a] w-[54px]"
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <button
              onClick={nextMonth}
              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-card-bg text-[#666] text-lg leading-none"
            >
              ›
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 mb-0.5">
            {WEEKDAYS.map((d) => (
              <div key={d} className="text-[10px] text-[#aaa] text-center py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`gap-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1
              const dateStr = toDateStr(viewYear, viewMonth, day)
              return (
                <button
                  key={day}
                  onClick={() => handleDayClick(dateStr)}
                  onMouseEnter={() => selecting === 'end' && setHoverDate(dateStr)}
                  onMouseLeave={() => selecting === 'end' && setHoverDate('')}
                  className={`h-8 w-full text-[12px] transition-colors ${classForDay(dateStr)}`}
                >
                  {day}
                </button>
              )
            })}
          </div>

          {/* Preview of selected range */}
          {previewStart && (
            <div className="mt-3 pt-2.5 border-t border-black/5 text-[11px] text-center text-[#666]">
              {previewStart}
              {previewEnd && ` – ${previewEnd}`}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
