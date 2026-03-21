import { useState } from 'react'
import type { DebtDetail } from '../../../api/client'
import type { OnMoveStage } from './ProsrochkaPanel'
import { DocumentEditorModal } from '../DocumentEditorModal'

type Props = {
  debt: DebtDetail
  onMoveStage: OnMoveStage
}

function fmt(n: number | string | null | undefined): string {
  if (n == null) return '0 ₽'
  const v = typeof n === 'string' ? parseFloat(n) : n
  return isNaN(v) ? '0 ₽' : new Intl.NumberFormat('ru-RU').format(Math.round(v)) + ' ₽'
}

export function IspolneniePanel({ debt, onMoveStage }: Props) {
  const [ufssp, setUfssp]                   = useState('')
  const [sendDate, setSendDate]             = useState('')
  const [sendDocUploaded, setSendDoc]       = useState(false)
  const [recoveredAmount, setRecovered]     = useState('')
  const [comment, setComment]               = useState('')
  const [moving, setMoving]                 = useState(false)
  const [err, setErr]                       = useState('')
  const [editorOpen, setEditorOpen]         = useState(false)

  const balance    = parseFloat(String(debt.balance)) || 0
  const recovered  = parseFloat(recoveredAmount) || 0
  const remainder  = Math.max(0, balance - recovered)

  async function handleClose(type: 'paid' | 'failed') {
    if (!comment.trim()) { setErr('Заполните комментарий.'); return }
    setErr('')
    setMoving(true)
    const msg = type === 'paid'
      ? `Долг погашен. ${comment.trim()}`
      : `Долг не взыскать. ${comment.trim()}`
    try {
      await onMoveStage('completed', msg)
    } catch {
      setErr('Ошибка операции. Попробуйте ещё раз.')
    } finally {
      setMoving(false)
    }
  }

  return (
    <>
      {/* Enforcement tracking card */}
      <div className="bg-white border border-sidebar-border rounded-xl p-5 mt-4">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-black/06">
          <div>
            <div className="text-[13px] font-semibold">Этап: Исполнение</div>
            <div className="text-[11px] text-[#888] mt-0.5">Принудительное взыскание через ФССП</div>
          </div>
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="py-1 px-3 rounded-lg text-[12px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]"
          >
            📝 Сформировать заявление
          </button>
        </div>

        {/* Amounts */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-card-bg rounded-lg p-3 text-center">
            <div className="text-[10px] text-[#aaa] font-semibold uppercase tracking-wide mb-1">Долг</div>
            <div className="text-[13px] font-semibold text-primary">{fmt(debt.balance)}</div>
          </div>
          <div className="bg-[#EAF3DE] rounded-lg p-3 text-center">
            <div className="text-[10px] text-[#aaa] font-semibold uppercase tracking-wide mb-1">Взыскано</div>
            <div className="text-[13px] font-semibold text-success">{fmt(recovered)}</div>
          </div>
          <div className="bg-[#FCEBEB] rounded-lg p-3 text-center">
            <div className="text-[10px] text-[#aaa] font-semibold uppercase tracking-wide mb-1">Остаток</div>
            <div className="text-[13px] font-semibold text-danger-dark">{fmt(remainder)}</div>
          </div>
        </div>

        {/* UFSSP input */}
        <div className="mb-3">
          <label className="block text-[11px] font-medium text-[#444] mb-1">Отдел УФССП</label>
          <input
            type="text"
            value={ufssp}
            onChange={(e) => setUfssp(e.target.value)}
            placeholder="МОСП по ЦАО № 3 г. Москвы"
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
          />
        </div>

        {/* Send date */}
        <div className="mb-3">
          <label className="block text-[11px] font-medium text-[#444] mb-1">Дата отправки заявления о возбуждении ИП</label>
          <input
            type="date"
            value={sendDate}
            onChange={(e) => setSendDate(e.target.value)}
            className="py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
          />
        </div>

        {/* Upload send proof */}
        <div className="mb-3">
          <label className="block text-[11px] font-medium text-[#444] mb-1">Документ об отправке</label>
          <button
            type="button"
            onClick={() => setSendDoc(true)}
            className={`w-full py-2.5 px-3 rounded-lg border-2 border-dashed text-[13px] font-[inherit] transition-all text-left ${
              sendDocUploaded
                ? 'border-success bg-[#F0FDF4] text-success'
                : 'border-black/15 text-[#999] hover:border-primary hover:bg-primary-tint'
            }`}
          >
            {sendDocUploaded ? '✓ Квитанция загружена' : '📎 Загрузить квитанцию об отправке'}
          </button>
        </div>

        {/* Recovered amount */}
        <div className="mb-3">
          <label className="block text-[11px] font-medium text-[#444] mb-1">Взыскано (текущее), ₽</label>
          <input
            type="number"
            value={recoveredAmount}
            onChange={(e) => setRecovered(e.target.value)}
            placeholder="0"
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
          />
        </div>

        {/* Status block */}
        <div className="bg-[#E6F1FB] border border-primary/20 rounded-lg px-3.5 py-3 flex items-center gap-3">
          <div className="text-xl">⚡</div>
          <div>
            <div className="text-[13px] font-medium text-primary">Исполнительное производство</div>
            <div className="text-[11px] text-[#555] mt-0.5">Ведётся принудительное взыскание через ФССП.</div>
          </div>
        </div>
      </div>

      {/* Closing form */}
      <div className="bg-white border border-sidebar-border rounded-xl p-5 mt-3">
        <div className="text-[13px] font-semibold mb-4">Закрытие дела</div>

        <div className="mb-4">
          <label className="block text-[11px] font-medium text-[#444] mb-1.5">
            Комментарий к закрытию <span className="text-danger-dark">*</span>
          </label>
          <textarea
            value={comment}
            onChange={(e) => { setComment(e.target.value); setErr('') }}
            rows={2}
            placeholder="Укажите итог дела..."
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none resize-y focus:border-primary/60"
          />
        </div>

        {err && <div className="text-[11px] text-danger-dark mb-2">{err}</div>}

        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => handleClose('paid')}
            disabled={moving}
            className="flex-1 py-2 px-3 rounded-lg text-[13px] border border-success-light bg-success-light text-white hover:opacity-90 font-[inherit] disabled:opacity-50"
          >
            {moving ? '…' : '✓ Долг погашен — закрыть дело'}
          </button>
          <button
            type="button"
            onClick={() => handleClose('failed')}
            disabled={moving}
            className="flex-1 py-2 px-3 rounded-lg text-[13px] border border-danger bg-danger text-white hover:opacity-90 font-[inherit] disabled:opacity-50"
          >
            {moving ? '…' : '✕ Долг не взыскать'}
          </button>
        </div>
      </div>

      <DocumentEditorModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        docType="exec"
        debt={debt}
      />
    </>
  )
}
