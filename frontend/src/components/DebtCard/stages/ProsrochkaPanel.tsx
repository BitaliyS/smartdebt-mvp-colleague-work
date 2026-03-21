import { useState } from 'react'
import type { DebtDetail } from '../../../api/client'

export type OnMoveStage = (stageName: string, comment: string) => Promise<void>

type Props = {
  debt: DebtDetail
  onMoveStage: OnMoveStage
}

export function ProsrochkaPanel({ debt, onMoveStage }: Props) {
  const [justified, setJustified]     = useState<'yes' | 'no' | null>(null)
  const [justification, setJustif]    = useState('')
  const [targetStage, setTargetStage] = useState('claim')
  const [moving, setMoving]           = useState(false)
  const [err, setErr]                 = useState('')

  async function handleConfirm() {
    if (!justified)           { setErr('Выберите вариант'); return }
    if (!justification.trim()) { setErr('Заполните обоснование'); return }
    setErr('')
    setMoving(true)
    try {
      await onMoveStage(targetStage, justification.trim())
    } catch {
      setErr('Ошибка перевода. Попробуйте ещё раз.')
    } finally {
      setMoving(false)
    }
  }

  async function handleSendApproval() {
    if (!justification.trim()) { setErr('Заполните обоснование'); return }
    setErr('')
    alert('✓ Дело направлено руководителю на согласование.\nСтатус: «На согласовании».')
  }

  async function handleCloseEarly() {
    if (!confirm('Закрыть дело без взыскания?')) return
    setMoving(true)
    try {
      await onMoveStage('completed', 'Дело закрыто без взыскания')
    } catch {
      setErr('Ошибка операции.')
    } finally {
      setMoving(false)
    }
  }

  return (
    <div className="bg-white border border-sidebar-border rounded-xl p-5 mt-4">
      <div className="text-[13px] font-semibold mb-1">Перевод этапа</div>
      <div className="text-[11px] text-[#888] mb-4">Текущий: <b>Принято в работу</b></div>

      {/* Manager comment placeholder */}
      <div className="bg-[#FAEEDA] border border-warning/40 rounded-lg px-3.5 py-2.5 mb-4">
        <div className="text-[9px] font-bold text-warning-dark uppercase tracking-wide mb-1.5">
          Последний комментарий менеджера
        </div>
        <div className="text-[12px] text-[#633806] leading-snug italic">
          «Клиент уведомлён о просрочке. Ответ на звонки не поступал. Письменных возражений не направляли.»
        </div>
        <div className="text-[10px] text-warning mt-1.5">{debt.contragent_name} · Менеджер</div>
      </div>

      {/* Justification radio */}
      <div className="mb-4">
        <div className="text-[12px] font-medium text-[#333] mb-2">
          Обоснованно ли взыскание задолженности? <span className="text-danger-dark">*</span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setJustified('yes'); setErr('') }}
            className={`flex items-center gap-2 flex-1 py-2.5 px-3 rounded-lg border text-[13px] font-[inherit] transition-all ${
              justified === 'yes'
                ? 'bg-[#EAF3DE] border-success text-success'
                : 'bg-white border-black/15 text-[#444] hover:border-success/40'
            }`}
          >
            <div className={`w-3.5 h-3.5 rounded-full border-2 flex-shrink-0 ${justified === 'yes' ? 'border-success bg-success' : 'border-black/30'}`} />
            Да, обоснованно
          </button>
          <button
            type="button"
            onClick={() => { setJustified('no'); setErr('') }}
            className={`flex items-center gap-2 flex-1 py-2.5 px-3 rounded-lg border text-[13px] font-[inherit] transition-all ${
              justified === 'no'
                ? 'bg-[#FCEBEB] border-danger text-danger-dark'
                : 'bg-white border-black/15 text-[#444] hover:border-danger/40'
            }`}
          >
            <div className={`w-3.5 h-3.5 rounded-full border-2 flex-shrink-0 ${justified === 'no' ? 'border-danger bg-danger' : 'border-black/30'}`} />
            Нет, необоснованно
          </button>
        </div>
      </div>

      {/* Justification text */}
      <div className="mb-4">
        <label className="block text-[11px] font-medium text-[#444] mb-1.5">
          Обоснование решения <span className="text-danger-dark">*</span>
        </label>
        <textarea
          value={justification}
          onChange={(e) => { setJustif(e.target.value); setErr('') }}
          rows={3}
          placeholder="Опишите правовую позицию, доказательную базу..."
          className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none resize-y focus:border-primary/60"
        />
      </div>

      {/* Conditional: yes → stage select + buttons, no → approval block */}
      {justified === 'yes' && (
        <>
          <div className="mb-4">
            <label className="block text-[11px] font-medium text-[#444] mb-1.5">
              Перевести на этап <span className="text-danger-dark">*</span>
            </label>
            <select
              value={targetStage}
              onChange={(e) => setTargetStage(e.target.value)}
              className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
            >
              <option value="claim">Претензия</option>
              <option value="court">Суд</option>
              <option value="execution">Исполнение</option>
            </select>
          </div>
          {err && <div className="text-[11px] text-danger-dark mb-2">{err}</div>}
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={handleCloseEarly}
              disabled={moving}
              className="py-1.5 px-4 rounded-lg text-[13px] border border-danger bg-danger text-white hover:opacity-90 font-[inherit] disabled:opacity-50"
            >
              ✕ Закрыть дело
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={moving}
              className="py-1.5 px-4 rounded-lg text-[13px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit] disabled:opacity-50"
            >
              {moving ? '…' : 'Подтвердить перевод →'}
            </button>
          </div>
        </>
      )}

      {justified === 'no' && (
        <>
          <div className="bg-primary-tint border border-primary/30 rounded-lg px-3.5 py-3 mb-4">
            <div className="text-[9px] font-bold text-primary uppercase tracking-wide mb-1.5">
              Согласование с руководителем
            </div>
            <div className="text-[12px] text-[#0C447C] leading-snug">
              Укажите обоснование и направьте дело на согласование. Руководитель получит уведомление и примет решение.
            </div>
          </div>
          {err && <div className="text-[11px] text-danger-dark mb-2">{err}</div>}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSendApproval}
              className="py-1.5 px-4 rounded-lg text-[13px] border border-warning bg-warning text-white hover:opacity-90 font-[inherit]"
            >
              📤 Направить руководителю
            </button>
          </div>
        </>
      )}

      {justified === null && err && (
        <div className="text-[11px] text-danger-dark mt-1">{err}</div>
      )}
    </div>
  )
}
