import { Link } from 'react-router-dom'

export type DebtCardVariant = 'urgent' | 'warn' | 'ok'

type DebtCardProps = {
  name: string
  contract: string
  amount: string
  tag?: string
  tagVariant?: 'red' | 'yellow' | 'green'
  lawyer?: string
  variant?: DebtCardVariant
  debtId?: string
}

const tagClasses = {
  red: 'text-danger-dark bg-[#FCEBEB]',
  yellow: 'text-warning-dark bg-[#FAEEDA]',
  green: 'text-success bg-[#EAF3DE]',
}

const borderClasses: Record<DebtCardVariant, string> = {
  urgent: 'border-l-[3px] border-l-danger',
  warn: 'border-l-[3px] border-l-warning',
  ok: 'border-l-[3px] border-l-success-light',
}

export function DebtCard({
  name,
  contract,
  amount,
  tag,
  tagVariant = 'green',
  lawyer,
  variant = 'ok',
  debtId,
}: DebtCardProps) {
  const content = (
    <>
      <div className="text-[13px] font-medium mb-1">{name}</div>
      <div className="text-[11px] text-[#aaa] mb-2">{contract}</div>
      <div className="text-[15px] font-medium text-primary mb-1.5">{amount}</div>
      <div className={`text-[11px] mb-1.5 flex items-center gap-1 ${lawyer ? 'text-[#555]' : 'text-[#bbb]'}`}>
        <span>👤</span>
        <span>{lawyer || 'Не назначен'}</span>
      </div>
      <div className="flex items-center justify-between">
        {tag && (
          <span className={`text-[11px] px-1.5 py-0.5 rounded ${tagClasses[tagVariant]}`}>{tag}</span>
        )}
      </div>
    </>
  )
  const className = `bg-white border border-sidebar-border rounded-lg p-3 mb-2 cursor-pointer transition-all hover:border-black/30 ${borderClasses[variant]}`

  if (debtId) {
    return (
      <Link to={`/debt/${debtId}`} className={`block ${className}`}>
        {content}
      </Link>
    )
  }
  return <div className={className}>{content}</div>
}
