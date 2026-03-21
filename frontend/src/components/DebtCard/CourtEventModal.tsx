import { useState } from 'react'

export type CourtEvent = {
  type: 'hearing' | 'decision' | 'appeal' | 'response'
  date?: string
  note?: string
  amount?: number
  status?: string
}

const EVENT_TYPES: { value: CourtEvent['type']; label: string }[] = [
  { value: 'hearing',  label: '📅 Заседание' },
  { value: 'decision', label: '✓ Решение суда' },
  { value: 'appeal',   label: '📋 Апелляция' },
  { value: 'response', label: '📩 Отзыв ответчика' },
]

type Props = {
  open: boolean
  onClose: () => void
  onSave: (event: CourtEvent) => void
}

export function CourtEventModal({ open, onClose, onSave }: Props) {
  const [type, setType] = useState<CourtEvent['type'] | ''>('')
  const [date, setDate]     = useState('')
  const [note, setNote]     = useState('')
  const [amount, setAmount] = useState('')
  const [status, setStatus] = useState('Ожидаем')

  if (!open) return null

  function reset() {
    setType(''); setDate(''); setNote(''); setAmount(''); setStatus('Ожидаем')
  }

  function handleClose() { reset(); onClose() }

  function handleSave() {
    if (!type) { alert('Выберите тип события'); return }
    const ev: CourtEvent = { type }
    if (date) ev.date = new Date(date).toLocaleDateString('ru-RU')
    if (note.trim()) ev.note = note.trim()
    if (type === 'decision' && amount) ev.amount = parseInt(amount, 10) || 0
    if (type === 'decision') ev.status = status
    onSave(ev)
    reset()
  }

  const needsDate = type === 'hearing' || type === 'decision' || type === 'appeal'
  const needsNote = type === 'hearing' || type === 'appeal' || type === 'response'

  return (
    <div
      className="fixed inset-0 bg-black/40 z-[200] flex items-center justify-center"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-xl p-6 w-[420px] max-w-[92vw] border border-black/15 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-[14px] font-semibold mb-4">Добавить событие</div>

        <div className="mb-3">
          <label className="block text-[11px] text-[#666] mb-1.5 font-medium">
            Тип события <span className="text-danger-dark">*</span>
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CourtEvent['type'])}
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
          >
            <option value="">— выберите —</option>
            {EVENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>

        {needsDate && (
          <div className="mb-3">
            <label className="block text-[11px] text-[#666] mb-1.5 font-medium">
              {type === 'hearing' ? 'Дата заседания' : type === 'decision' ? 'Дата решения' : 'Дата подачи жалобы'}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
            />
          </div>
        )}

        {type === 'decision' && (
          <>
            <div className="mb-3">
              <label className="block text-[11px] text-[#666] mb-1.5 font-medium">Сумма взыскания, ₽</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
              />
            </div>
            <div className="mb-3">
              <label className="block text-[11px] text-[#666] mb-1.5 font-medium">Статус</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
              >
                <option>Ожидаем</option>
                <option>Подаём апелляцию</option>
              </select>
            </div>
          </>
        )}

        {needsNote && (
          <div className="mb-3">
            <label className="block text-[11px] text-[#666] mb-1.5 font-medium">
              {type === 'response' ? 'Описание' : 'Примечание'}
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={type === 'response' ? 'Ответчик заявил...' : 'Предварительное / основное...'}
              className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none resize-y h-16 focus:border-primary/60"
            />
          </div>
        )}

        <div className="flex gap-2 justify-end mt-4 pt-3 border-t border-black/08">
          <button
            type="button"
            onClick={handleClose}
            className="py-1.5 px-4 rounded-lg text-[13px] border border-black/20 bg-white hover:bg-card-bg font-[inherit]"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="py-1.5 px-4 rounded-lg text-[13px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]"
          >
            Сохранить
          </button>
        </div>
      </div>
    </div>
  )
}
