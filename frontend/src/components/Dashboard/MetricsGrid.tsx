import { useMemo } from 'react'
import { usePeriod } from '../../context/PeriodContext'

function seededRand(seed: number, idx: number): number {
  const x = Math.sin(seed * 9301 + idx * 49297) * 43758.5453
  return x - Math.floor(x)
}

function jitter(base: number, seed: number, idx: number): number {
  return base * (0.8 + seededRand(seed, idx) * 0.4)
}

function fmtMln(v: number): string {
  return v.toFixed(1).replace('.', ',') + ' млн ₽'
}

export function MetricsGrid() {
  const { seed } = usePeriod()

  const metrics = useMemo(() => [
    {
      label: 'Общий объём ДЗ',
      value: fmtMln(jitter(142.8, seed, 0)),
      valueClass: 'text-primary',
    },
    {
      label: 'Просроченная ДЗ',
      value: fmtMln(jitter(87.4, seed, 1)),
      valueClass: 'text-danger-dark',
    },
    {
      label: 'Взыскано',
      value: fmtMln(jitter(23.1, seed, 3)),
      valueClass: 'text-success',
    },
    {
      label: 'Завершено',
      value: fmtMln(29.8 + seededRand(seed, 2) * 20),
      valueClass: 'text-[#9E9E9E]',
    },
    {
      label: 'Дел в работе',
      value: String(Math.round(jitter(47, seed, 4))),
      valueClass: '',
    },
  ], [seed])

  return (
    <div className="grid grid-cols-5 gap-3 mb-6">
      {metrics.map((m) => (
        <div key={m.label} className="bg-card-bg rounded-lg p-4">
          <div className="text-xs text-[#666] mb-1.5">{m.label}</div>
          <div className={`text-[22px] font-medium ${m.valueClass}`}>{m.value}</div>
        </div>
      ))}
    </div>
  )
}
