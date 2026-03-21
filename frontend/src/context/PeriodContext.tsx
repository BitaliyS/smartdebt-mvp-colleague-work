import { createContext, useContext, useState, ReactNode } from 'react'

export type Period = 'year' | 'month' | 'prev-month' | 'prev-quarter' | 'prev-year' | 'custom'

export interface DateRange {
  from: string
  to: string
}

interface PeriodContextType {
  period: Period
  setPeriod: (p: Period) => void
  dateRange: DateRange
  setDateRange: (r: DateRange) => void
  seed: number
}

const PeriodContext = createContext<PeriodContextType | null>(null)

export function PeriodProvider({ children }: { children: ReactNode }) {
  const [period, setPeriodState] = useState<Period>('year')
  const [dateRange, setDateRangeState] = useState<DateRange>({ from: '', to: '' })
  const [seed, setSeed] = useState(0)

  const setPeriod = (p: Period) => {
    setPeriodState(p)
    if (p !== 'custom') setSeed((s) => s + 1)
  }

  const setDateRange = (r: DateRange) => {
    setDateRangeState(r)
    if (r.from && r.to) setSeed((s) => s + 1)
  }

  return (
    <PeriodContext.Provider value={{ period, setPeriod, dateRange, setDateRange, seed }}>
      {children}
    </PeriodContext.Provider>
  )
}

export function usePeriod() {
  const ctx = useContext(PeriodContext)
  if (!ctx) throw new Error('usePeriod must be used within PeriodProvider')
  return ctx
}
