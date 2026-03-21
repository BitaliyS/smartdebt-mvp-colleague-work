import { useMemo } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Filler,
  Legend,
  Tooltip,
  ArcElement,
} from 'chart.js'
import { Bar, Line } from 'react-chartjs-2'
import { usePeriod, Period, DateRange } from '../../context/PeriodContext'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Filler,
  Legend,
  Tooltip,
  ArcElement,
)

// ── Seeded randomizer ──────────────────────────────────────────────────────
function seededRand(seed: number, idx: number): number {
  const x = Math.sin(seed * 9301 + idx * 49297) * 43758.5453
  return x - Math.floor(x)
}

function jitter(base: number, seed: number, idx: number): number {
  return base * (0.8 + seededRand(seed, idx) * 0.4)
}

/** ±15% jitter around base */
function r15(base: number, seed: number, idx: number): number {
  return base * (0.85 + seededRand(seed, idx + 100) * 0.30)
}

// ── Month labels ───────────────────────────────────────────────────────────
const MONTHS = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек']

interface TrendSeries {
  labels: string[]
  vozniklo: number[]
  pogasheno: number[]
}

function fmt1(v: number) { return +v.toFixed(1) }
function fmt2(v: number) { return +v.toFixed(2) }

function generateTrend(period: Period, dateRange: DateRange, seed: number): TrendSeries {
  const now = new Date()
  const yr  = now.getFullYear()
  const mo  = now.getMonth()   // 0-based
  const day = now.getDate()

  // Base per-point values (млн)
  const BASE_DAY   = 0.40   // ≈ 400 тыс
  const BASE_MONTH = 11.7   // ≈ 12 млн / month

  if (period === 'year') {
    // Jan → current month
    const labels = MONTHS.slice(0, mo + 1)
    return {
      labels,
      vozniklo:  labels.map((_, i) => fmt1(r15(BASE_MONTH,       seed, i))),
      pogasheno: labels.map((_, i) => fmt1(r15(BASE_MONTH * 0.72, seed, i + 20))),
    }
  }

  if (period === 'prev-year') {
    return {
      labels:    [...MONTHS],
      vozniklo:  MONTHS.map((_, i) => fmt1(r15(BASE_MONTH,       seed, i))),
      pogasheno: MONTHS.map((_, i) => fmt1(r15(BASE_MONTH * 0.72, seed, i + 20))),
    }
  }

  if (period === 'month') {
    // days 1 → today
    const labels = Array.from({ length: day }, (_, i) => String(i + 1))
    return {
      labels,
      vozniklo:  labels.map((_, i) => fmt2(r15(BASE_DAY,       seed, i))),
      pogasheno: labels.map((_, i) => fmt2(r15(BASE_DAY * 0.72, seed, i + 20))),
    }
  }

  if (period === 'prev-month') {
    const prevMo  = mo === 0 ? 11 : mo - 1
    const prevYr  = mo === 0 ? yr - 1 : yr
    const daysInPrev = new Date(prevYr, prevMo + 1, 0).getDate()
    const labels = Array.from({ length: daysInPrev }, (_, i) => String(i + 1))
    return {
      labels,
      vozniklo:  labels.map((_, i) => fmt2(r15(BASE_DAY,       seed, i))),
      pogasheno: labels.map((_, i) => fmt2(r15(BASE_DAY * 0.72, seed, i + 20))),
    }
  }

  if (period === 'prev-quarter') {
    const curQ = Math.floor(mo / 3)
    const prevQStart = curQ === 0 ? 9 : (curQ - 1) * 3
    const labels = [MONTHS[prevQStart], MONTHS[prevQStart + 1], MONTHS[prevQStart + 2]]
    return {
      labels,
      vozniklo:  labels.map((_, i) => fmt1(r15(BASE_MONTH,       seed, i))),
      pogasheno: labels.map((_, i) => fmt1(r15(BASE_MONTH * 0.72, seed, i + 20))),
    }
  }

  if (period === 'custom' && dateRange.from && dateRange.to) {
    const from = new Date(dateRange.from)
    const to   = new Date(dateRange.to)
    const diffDays = Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1

    if (diffDays <= 31) {
      // Day-level
      const labels = Array.from({ length: diffDays }, (_, i) => {
        const d = new Date(from)
        d.setDate(d.getDate() + i)
        return String(d.getDate())
      })
      return {
        labels,
        vozniklo:  labels.map((_, i) => fmt2(r15(BASE_DAY,       seed, i))),
        pogasheno: labels.map((_, i) => fmt2(r15(BASE_DAY * 0.72, seed, i + 20))),
      }
    }

    // Month-level (with or without year suffix)
    const overOneYear = diffDays > 365
    const labels: string[] = []
    const cur = new Date(from.getFullYear(), from.getMonth(), 1)
    const end = new Date(to.getFullYear(), to.getMonth(), 1)
    while (cur <= end) {
      const name = MONTHS[cur.getMonth()]
      labels.push(overOneYear ? `${name} ${String(cur.getFullYear()).slice(2)}` : name)
      cur.setMonth(cur.getMonth() + 1)
    }
    return {
      labels,
      vozniklo:  labels.map((_, i) => fmt1(r15(BASE_MONTH,       seed, i))),
      pogasheno: labels.map((_, i) => fmt1(r15(BASE_MONTH * 0.72, seed, i + 20))),
    }
  }

  // Fallback
  return { labels: [], vozniklo: [], pogasheno: [] }
}

// ── Static chart configs ────────────────────────────────────────────────────
const agingOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { display: false }, ticks: { font: { size: 11 } } },
    y: {
      grid: { color: 'rgba(128,128,128,0.1)' },
      ticks: { callback: (v: unknown) => v + ' млн', font: { size: 10 } },
    },
  },
}

const trendOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { display: false }, ticks: { font: { size: 11 }, maxRotation: 45 } },
    y: {
      grid: { color: 'rgba(128,128,128,0.1)' },
      ticks: { callback: (v: unknown) => v + ' млн', font: { size: 10 } },
    },
  },
}

// ── Static base data ────────────────────────────────────────────────────────
const BASE_AGING = [55.4, 45.2, 42.2]
const BASE_FUNNEL = [
  { label: 'Просрочка',  count: 18, sum: 42.2, color: '#378ADD' },
  { label: 'Претензия',  count: 13, sum: 28.4, color: '#EF9F27' },
  { label: 'Суд',        count:  9, sum: 11.8, color: '#E24B4A' },
  { label: 'Исполнение', count:  7, sum:  5.0, color: '#639922' },
  { label: 'Завершено',  count:  4, sum:  3.1, color: '#9E9E9E' },
]

// ── Component ───────────────────────────────────────────────────────────────
export function DashboardCharts() {
  const { seed, period, dateRange } = usePeriod()

  const agingData = useMemo(() => ({
    labels: ['0–30 дней', '31–90 дней', '90+ дней'],
    datasets: [{
      data: BASE_AGING.map((v, i) => +jitter(v, seed, i).toFixed(1)),
      backgroundColor: ['#639922', '#EF9F27', '#E24B4A'],
      borderRadius: 4,
      borderSkipped: false,
    }],
  }), [seed])

  const funnelRows = useMemo(() => {
    const rows = BASE_FUNNEL.map((r, i) => ({
      ...r,
      count: Math.max(1, Math.round(jitter(r.count, seed, i + 30))),
      sum:   +jitter(r.sum, seed, i + 40).toFixed(1),
    }))
    const maxCount = rows[0].count
    return rows.map((r) => ({
      ...r,
      width:    Math.round((r.count / maxCount) * 100),
      countStr: `${r.count} дел`,
      sumStr:   r.sum.toFixed(1).replace('.', ',') + ' млн',
    }))
  }, [seed])

  const trendData = useMemo(() => {
    const { labels, vozniklo, pogasheno } = generateTrend(period, dateRange, seed)
    return {
      labels,
      datasets: [
        {
          label: 'Возникло',
          data: vozniklo,
          borderColor: '#E24B4A',
          backgroundColor: 'rgba(226,75,74,0.08)',
          tension: 0.3,
          fill: true,
          pointRadius: labels.length > 40 ? 0 : 3,
        },
        {
          label: 'Погашено',
          data: pogasheno,
          borderColor: '#639922',
          backgroundColor: 'rgba(99,153,34,0.08)',
          tension: 0.3,
          fill: true,
          pointRadius: labels.length > 40 ? 0 : 3,
        },
      ],
    }
  }, [seed, period, dateRange])

  return (
    <div className="grid grid-cols-2 gap-4 mb-6">
      <div className="bg-white border border-sidebar-border rounded-xl p-5">
        <div className="text-[13px] font-medium mb-1">Распределение ДЗ по срокам</div>
        <div className="text-[11px] text-[#aaa] mb-4">Сумма долгов по корзинам просрочки</div>
        <div className="h-[200px] relative">
          <Bar data={agingData} options={agingOptions} />
        </div>
      </div>
      <div className="bg-white border border-sidebar-border rounded-xl p-5">
        <div className="text-[13px] font-medium mb-1">Воронка ПСР</div>
        <div className="text-[11px] text-[#aaa] mb-4">Долги по этапам взыскания</div>
        <div className="space-y-2">
          {funnelRows.map((row) => (
            <div key={row.label} className="flex items-center gap-2.5">
              <div className="text-[11px] text-[#666] w-20 flex-shrink-0">{row.label}</div>
              <div className="flex-1 h-7 bg-card-bg rounded overflow-hidden">
                <div
                  className="h-full rounded flex items-center pl-2 text-[11px] font-medium text-white"
                  style={{ width: `${row.width}%`, backgroundColor: row.color }}
                >
                  {row.countStr}
                </div>
              </div>
              <span className="text-[11px] text-[#666] w-[70px] text-right">{row.sumStr}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white border border-sidebar-border rounded-xl p-5 col-span-2">
        <div className="text-[13px] font-medium mb-1">Динамика дебиторской задолженности</div>
        <div className="text-[11px] text-[#aaa] mb-4">Возникновение vs погашение, млн ₽</div>
        <div className="h-[160px] relative">
          <Line data={trendData} options={trendOptions} />
        </div>
      </div>
    </div>
  )
}
