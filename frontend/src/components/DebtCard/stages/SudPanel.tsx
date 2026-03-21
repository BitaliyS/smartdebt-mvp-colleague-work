import { useState } from 'react'
import type { DebtDetail } from '../../../api/client'
import type { OnMoveStage } from './ProsrochkaPanel'
import type { CourtEvent } from '../CourtEventModal'
import { CourtEventModal } from '../CourtEventModal'
import { DocumentEditorModal } from '../DocumentEditorModal'

type Props = {
  debt: DebtDetail
  onMoveStage: OnMoveStage
}

const EVENT_LABELS: Record<CourtEvent['type'], string> = {
  hearing:  '📅 Заседание',
  decision: '✓ Решение суда',
  appeal:   '📋 Апелляция',
  response: '📩 Отзыв ответчика',
}

const EVENT_COLORS: Record<CourtEvent['type'], string> = {
  hearing:  'bg-primary-tint text-primary',
  decision: 'bg-[#EAF3DE] text-success',
  appeal:   'bg-[#FAEEDA] text-warning-dark',
  response: 'bg-card-bg text-[#555]',
}

export function SudPanel({ debt, onMoveStage }: Props) {
  const [caseNumber, setCaseNumber]   = useState('')
  const [filingDate, setFilingDate]   = useState('')
  const [courtName, setCourtName]     = useState('Арбитражный суд г. Москвы')
  const [hearingDate, setHearingDate] = useState('')
  const [events, setEvents]           = useState<CourtEvent[]>([])
  const [execList, setExecList]       = useState('')
  const [execUploaded, setExecUpl]    = useState(false)
  const [comment, setComment]         = useState('')
  const [moving, setMoving]           = useState(false)
  const [err, setErr]                 = useState('')
  const [eventModalOpen, setEvModal]  = useState(false)
  const [editorOpen, setEditorOpen]   = useState(false)

  function handleSaveEvent(ev: CourtEvent) {
    setEvents((prev) => [...prev, ev])
    setEvModal(false)
  }

  async function handleTransfer() {
    if (!execList.trim()) { setErr('Укажите номер исполнительного листа.'); return }
    if (!execUploaded)     { setErr('Загрузите исполнительный лист.'); return }
    if (!comment.trim())   { setErr('Заполните комментарий.'); return }
    setErr('')
    setMoving(true)
    try {
      await onMoveStage('execution', comment.trim())
    } catch {
      setErr('Ошибка перевода. Попробуйте ещё раз.')
    } finally {
      setMoving(false)
    }
  }

  const filingDateRu  = filingDate  ? new Date(filingDate).toLocaleDateString('ru-RU')  : ''
  const hearingDateRu = hearingDate ? new Date(hearingDate).toLocaleDateString('ru-RU') : ''

  return (
    <>
      {/* Case info card */}
      <div className="bg-white border border-sidebar-border rounded-xl p-5 mt-4">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-black/06">
          <div>
            <div className="text-[13px] font-semibold">Этап: Суд</div>
            {caseNumber && (
              <div className="mt-1">
                <span className="inline-flex items-center gap-1 bg-[#FAECE7] border border-[#F0997B] text-[#993C1D] rounded px-2 py-0.5 text-[11px] font-medium">
                  ⚖ {caseNumber}
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="py-1 px-3 rounded-lg text-[12px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]"
          >
            📝 Сформировать иск
          </button>
        </div>

        {/* Info fields summary */}
        {(filingDateRu || courtName || hearingDateRu) && (
          <div className="grid grid-cols-2 gap-3 mb-4">
            {filingDateRu && (
              <div>
                <div className="text-[10px] text-[#aaa] font-semibold uppercase tracking-wide mb-0.5">Иск подан</div>
                <div className="text-[13px] font-medium">{filingDateRu}</div>
              </div>
            )}
            {courtName && (
              <div>
                <div className="text-[10px] text-[#aaa] font-semibold uppercase tracking-wide mb-0.5">Суд</div>
                <div className="text-[13px] font-medium">{courtName}</div>
              </div>
            )}
            {hearingDateRu && (
              <div>
                <div className="text-[10px] text-[#aaa] font-semibold uppercase tracking-wide mb-0.5">Дата заседания</div>
                <div className="text-[13px] font-medium text-danger-dark">{hearingDateRu}</div>
              </div>
            )}
          </div>
        )}

        {/* Editable inputs */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-[11px] font-medium text-[#444] mb-1">Дата подачи иска</label>
            <input
              type="date"
              value={filingDate}
              onChange={(e) => setFilingDate(e.target.value)}
              className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#444] mb-1">Номер дела</label>
            <input
              type="text"
              value={caseNumber}
              onChange={(e) => setCaseNumber(e.target.value)}
              placeholder="А40-XXXXX/2025"
              className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#444] mb-1">Название суда</label>
            <input
              type="text"
              value={courtName}
              onChange={(e) => setCourtName(e.target.value)}
              className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#444] mb-1">Дата заседания</label>
            <input
              type="date"
              value={hearingDate}
              onChange={(e) => setHearingDate(e.target.value)}
              className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
            />
          </div>
        </div>

        {/* Events list */}
        <div className="mb-3">
          <div className="text-[11px] font-semibold text-[#444] mb-2">События по делу</div>
          {events.length === 0 ? (
            <div className="text-[12px] text-[#bbb] py-2">Событий нет</div>
          ) : (
            <div className="space-y-2">
              {events.map((ev, i) => (
                <div key={i} className="border border-black/10 rounded-lg px-3 py-2 bg-card-bg">
                  <span className={`inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-full mb-1 ${EVENT_COLORS[ev.type]}`}>
                    {EVENT_LABELS[ev.type]}
                  </span>
                  <div className="text-[12px] text-[#444]">
                    {ev.date && <span className="mr-3">Дата: <b>{ev.date}</b></span>}
                    {ev.amount != null && ev.amount > 0 && (
                      <span className="mr-3">Сумма: <b>{new Intl.NumberFormat('ru-RU').format(ev.amount)} ₽</b></span>
                    )}
                    {ev.status && <span className="mr-3">Статус: {ev.status}</span>}
                  </div>
                  {ev.note && <div className="text-[11px] text-[#888] mt-0.5">{ev.note}</div>}
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setEvModal(true)}
            className="mt-2 py-1 px-3 rounded-lg text-[12px] border border-black/20 bg-white hover:bg-card-bg font-[inherit]"
          >
            + Добавить событие
          </button>
        </div>
      </div>

      {/* Transfer to Execution */}
      <div className="bg-white border border-sidebar-border rounded-xl p-5 mt-3">
        <div className="text-[13px] font-semibold mb-1">Перевод в Исполнение</div>
        <div className="text-[11px] text-[#888] mb-4">Только после получения исполнительного листа</div>

        <div className="mb-3">
          <label className="block text-[11px] font-medium text-[#444] mb-1.5">
            Номер исполнительного листа <span className="text-danger-dark">*</span>
          </label>
          <input
            type="text"
            value={execList}
            onChange={(e) => { setExecList(e.target.value); setErr('') }}
            placeholder="ФС-77-XXXXX"
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary/60"
          />
        </div>

        <div className="mb-3">
          <label className="block text-[11px] font-medium text-[#444] mb-1.5">
            Загрузить исполнительный лист <span className="text-danger-dark">*</span>
          </label>
          <button
            type="button"
            onClick={() => setExecUpl(true)}
            className={`w-full py-2.5 px-3 rounded-lg border-2 border-dashed text-[13px] font-[inherit] transition-all text-left ${
              execUploaded
                ? 'border-success bg-[#F0FDF4] text-success'
                : 'border-black/15 text-[#999] hover:border-primary hover:bg-primary-tint'
            }`}
          >
            {execUploaded ? '✓ Загружен' : '📎 Загрузить исполнительный лист'}
          </button>
        </div>

        <div className="mb-4">
          <label className="block text-[11px] font-medium text-[#444] mb-1.5">
            Комментарий <span className="text-danger-dark">*</span>
          </label>
          <textarea
            value={comment}
            onChange={(e) => { setComment(e.target.value); setErr('') }}
            rows={2}
            placeholder="Решение суда от... Исполнительный лист получен..."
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
            {moving ? '…' : 'Перевести в Исполнение →'}
          </button>
        </div>
      </div>

      <CourtEventModal
        open={eventModalOpen}
        onClose={() => setEvModal(false)}
        onSave={handleSaveEvent}
      />
      <DocumentEditorModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        docType="lawsuit"
        debt={debt}
        caseNumber={caseNumber}
      />
    </>
  )
}
