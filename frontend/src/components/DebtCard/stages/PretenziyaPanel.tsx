import { useState } from 'react'
import type { DebtDetail } from '../../../api/client'
import type { OnMoveStage } from './ProsrochkaPanel'
import { DocumentEditorModal } from '../DocumentEditorModal'

type Props = {
  debt: DebtDetail
  onMoveStage: OnMoveStage
}

function addDays(ruDate: string, n: number): string {
  const p = ruDate.split('.')
  if (p.length !== 3) return '—'
  const d = new Date(`${p[2]}-${p[1]}-${p[0]}`)
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('ru-RU')
}

export function PretenziyaPanel({ debt, onMoveStage }: Props) {
  const [claimDate, setClaimDate]           = useState('')
  const [claimUploaded, setClaimUploaded]   = useState(false)
  const [responseUploaded, setResp]         = useState(false)
  const [result, setResult]                 = useState('')
  const [settlementAmt, setSettlement]      = useState('')
  const [comment, setComment]               = useState('')
  const [moving, setMoving]                 = useState(false)
  const [err, setErr]                       = useState('')
  const [editorOpen, setEditorOpen]         = useState(false)

  const claimDateRu = claimDate
    ? new Date(claimDate).toLocaleDateString('ru-RU')
    : ''
  const responseDeadline = claimDateRu ? addDays(claimDateRu, 30) : '—'
  const canTransfer = claimDate && claimUploaded

  async function handleTransfer() {
    if (!canTransfer) { setErr('Укажите дату направления претензии и загрузите документ об отправке.'); return }
    if (!result)       { setErr('Выберите результат претензионной работы.'); return }
    if (!comment.trim()) { setErr('Заполните комментарий.'); return }
    setErr('')
    setMoving(true)
    try {
      if (result === 'settlement') {
        if (!settlementAmt) { setErr('Укажите сумму урегулирования.'); setMoving(false); return }
        await onMoveStage('execution', comment.trim())
      } else {
        await onMoveStage('court', comment.trim())
      }
    } catch {
      setErr('Ошибка перевода. Попробуйте ещё раз.')
    } finally {
      setMoving(false)
    }
  }

  return (
    <>
      {/* Claim info card */}
      <div className="bg-white border border-sidebar-border rounded-xl p-5 mt-4">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-black/06">
          <div>
            <div className="text-[13px] font-semibold">Этап: Претензия</div>
            {claimDateRu && (
              <div className="text-[11px] text-[#888] mt-0.5">Претензия направлена {claimDateRu} · Ответ ожидался до {responseDeadline}</div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="py-1 px-3 rounded-lg text-[12px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]"
          >
            📝 Сформировать претензию
          </button>
        </div>

        {/* Claim date */}
        <div className="mb-3">
          <label className="block text-[11px] font-medium text-[#444] mb-1.5">
            Дата направления претензии <span className="text-danger-dark">*</span>
          </label>
          <input
            type="date"
            value={claimDate}
            onChange={(e) => setClaimDate(e.target.value)}
            className="py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
          />
        </div>

        {/* Upload claim proof */}
        <div className="mb-3">
          <label className="block text-[11px] font-medium text-[#444] mb-1.5">
            Документ об отправке претензии <span className="text-danger-dark">*</span>
          </label>
          <button
            type="button"
            onClick={() => setClaimUploaded(true)}
            className={`w-full py-2.5 px-3 rounded-lg border-2 border-dashed text-[13px] font-[inherit] transition-all text-left ${
              claimUploaded
                ? 'border-success bg-[#F0FDF4] text-success'
                : 'border-black/15 text-[#999] hover:border-primary hover:bg-primary-tint'
            }`}
          >
            {claimUploaded ? '✓ Документ загружен' : '📎 Загрузить скан / почтовую квитанцию'}
          </button>
        </div>

        {/* Upload debtor response */}
        <div className="mb-3">
          <label className="block text-[11px] font-medium text-[#444] mb-1.5">Ответ должника (при наличии)</label>
          <button
            type="button"
            onClick={() => setResp(true)}
            className={`w-full py-2.5 px-3 rounded-lg border-2 border-dashed text-[13px] font-[inherit] transition-all text-left ${
              responseUploaded
                ? 'border-success bg-[#F0FDF4] text-success'
                : 'border-black/15 text-[#999] hover:border-primary hover:bg-primary-tint'
            }`}
          >
            {responseUploaded ? '✓ Ответ загружен' : '📎 Загрузить ответ должника'}
          </button>
        </div>

        {/* Status block */}
        <div className="bg-card-bg rounded-lg px-3.5 py-3 flex items-center gap-3">
          <div className="text-xl">{claimDateRu ? '📨' : '⏳'}</div>
          <div>
            <div className="text-[13px] font-medium">
              {claimDateRu ? 'Претензия направлена' : 'Заполните данные об отправке'}
            </div>
            <div className="text-[11px] text-[#888] mt-0.5">
              {claimDateRu
                ? `Ожидаем ответа. При отказе — переводите в «Суд».`
                : 'Укажите дату и загрузите документ об отправке претензии.'}
            </div>
          </div>
        </div>
      </div>

      {/* Transfer form */}
      <div className="bg-white border border-sidebar-border rounded-xl p-5 mt-3">
        <div className="text-[13px] font-semibold mb-1">Перевод этапа</div>
        <div className="text-[11px] text-[#888] mb-4">Текущий: <b>Претензия</b></div>

        {!canTransfer && (
          <div className="bg-[#FCEBEB] border border-danger/30 rounded-lg px-3 py-2 text-[12px] text-danger-dark mb-4">
            ⚠ Для перевода укажите дату направления претензии и загрузите документ об отправке.
          </div>
        )}

        <div className="mb-3">
          <label className="block text-[11px] font-medium text-[#444] mb-1.5">
            Результат претензионной работы <span className="text-danger-dark">*</span>
          </label>
          <select
            value={result}
            onChange={(e) => { setResult(e.target.value); setErr('') }}
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
          >
            <option value="">— выберите —</option>
            <option value="court">Суд — должник отказал / не ответил</option>
            <option value="settlement">Исполнение — досудебное урегулирование</option>
          </select>
        </div>

        {result === 'settlement' && (
          <div className="mb-3">
            <label className="block text-[11px] font-medium text-[#444] mb-1.5">
              Сумма исполнения, ₽ <span className="text-danger-dark">*</span>
            </label>
            <input
              type="number"
              value={settlementAmt}
              onChange={(e) => setSettlement(e.target.value)}
              placeholder="0"
              className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
            />
          </div>
        )}

        <div className="mb-4">
          <label className="block text-[11px] font-medium text-[#444] mb-1.5">
            Комментарий юриста <span className="text-danger-dark">*</span>
          </label>
          <textarea
            value={comment}
            onChange={(e) => { setComment(e.target.value); setErr('') }}
            rows={2}
            placeholder="Опишите результат работы по претензии..."
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none resize-y focus:border-primary/60"
          />
        </div>

        {err && <div className="text-[11px] text-danger-dark mb-2">{err}</div>}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleTransfer}
            disabled={moving}
            className="py-1.5 px-5 rounded-lg text-[13px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit] disabled:opacity-50"
          >
            {moving ? '…' : 'Перевести →'}
          </button>
        </div>
      </div>

      <DocumentEditorModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        docType="claim"
        debt={debt}
      />
    </>
  )
}
