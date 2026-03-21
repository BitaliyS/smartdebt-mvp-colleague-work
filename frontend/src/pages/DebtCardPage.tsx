import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { MoveStageModal } from '../components/DebtCard/MoveStageModal'
import { StageActionPanel } from '../components/DebtCard/StageActionPanel'
import { debtsApi, documentsApi, workflowApi, type DebtDetail } from '../api/client'
import { useRole } from '../context/RoleContext'

const LAWYER_MAP: Record<number, string> = {
  1: 'Administrator',
  2: 'Иванов Д.С.',
  3: 'Смирнова Е.А.',
  4: 'Хватов И.С.',
  5: 'Фролова И.В.',
  6: 'Иванова М.К.',
}

function lawyerName(id: number | null | undefined): string {
  if (id == null) return 'Не назначен'
  return LAWYER_MAP[id] ?? `Юрист #${id}`
}

// Маппинг ключей бэкенда → отображаемые названия
const STAGE_KEY_MAP: Record<string, string> = {
  new:        'Новый',
  overdue:    'Принято в работу',
  claim:      'Претензия',
  court:      'Суд',
  execution:  'Исполнение',
  completed:  'Завершено',
}

const STAGES = ['Новый', 'Принято в работу', 'Претензия', 'Суд', 'Исполнение', 'Завершено']

// Цвет активного этапа в прогресс-баре
const STAGE_ACTIVE_CLASS: Record<string, string> = {
  'Новый':     'bg-danger/15 text-danger-dark',
  'Завершено': 'bg-[#f0f0f0] text-[#777]',
}
const DEFAULT_ACTIVE_CLASS = 'bg-primary-tint text-primary'

// Типовые документы по этапу (для отображения в разделе «Документы по делу»)
const STAGE_DOCS: Record<string, { name: string; type: string; date: string; author: string }[]> = {
  new: [],
  overdue: [],
  claim: [
    { name: 'Претензия.pdf', type: 'Претензия', date: '—', author: 'Юрист' },
  ],
  court: [
    { name: 'Претензия.pdf', type: 'Претензия', date: '—', author: 'Юрист' },
    { name: 'Исковое заявление.pdf', type: 'Исковое заявление', date: '—', author: 'Юрист' },
  ],
  execution: [
    { name: 'Претензия.pdf', type: 'Претензия', date: '—', author: 'Юрист' },
    { name: 'Исковое заявление.pdf', type: 'Исковое заявление', date: '—', author: 'Юрист' },
    { name: 'Решение суда.pdf', type: 'Решение суда', date: '—', author: 'Юрист' },
    { name: 'Исполнительный лист.pdf', type: 'Исполнительный лист', date: '—', author: 'Юрист' },
  ],
  completed: [
    { name: 'Претензия.pdf', type: 'Претензия', date: '—', author: 'Юрист' },
    { name: 'Исковое заявление.pdf', type: 'Исковое заявление', date: '—', author: 'Юрист' },
    { name: 'Решение суда.pdf', type: 'Решение суда', date: '—', author: 'Юрист' },
  ],
}

function resolveStageLabel(raw: string | null | undefined): string {
  if (!raw) return 'Принято в работу'
  // если бэкенд вернул ключ — переводим, иначе оставляем как есть
  return STAGE_KEY_MAP[raw] ?? raw
}

function formatNum(s: string | number): string {
  const n = typeof s === 'string' ? parseFloat(s) : s
  return isNaN(n) ? '0' : new Intl.NumberFormat('ru-RU').format(n) + ' ₽'
}

function formatDate(s: string | null): string {
  if (!s) return '—'
  return new Date(s).toLocaleDateString('ru-RU')
}

export function DebtCardPage() {
  const { debtId } = useParams<{ debtId: string }>()
  const navigate = useNavigate()
  const { role } = useRole()
  const isLawyer = role === 'lawyer' || role === 'lawyer-head'
  const [data, setData] = useState<DebtDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [moveModalOpen, setMoveModalOpen] = useState(false)
  const [prob, setProb] = useState<'high' | 'mid' | 'low'>('high')
  const [choeResult, setChoeResult] = useState<{ choe_value: string; recommended_action: string } | null>(null)
  const [docLoading, setDocLoading] = useState(false)
  const [suspendLoading, setSuspendLoading] = useState(false)

  const id = debtId ? parseInt(debtId, 10) : NaN
  const fetchDebt = useCallback(() => {
    if (!id || isNaN(id)) return
    setLoading(true)
    setError(null)
    debtsApi
      .get(id)
      .then((r) => setData(r.data))
      .catch(() => setError('Долг не найден'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    fetchDebt()
  }, [fetchDebt])

  const handleMoveConfirm = async (stage: string, comment: string, lawyerId?: number) => {
    if (!id || !comment.trim()) return
    try {
      await workflowApi.moveStage(id, stage, comment, lawyerId)
      setMoveModalOpen(false)
      fetchDebt()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      alert(Array.isArray(msg) ? msg.join(', ') : msg || 'Ошибка')
    }
  }

  // Используется StageActionPanel — без модала, бросает ошибку наверх в панель
  const handleStagePanelMove = async (stage: string, comment: string) => {
    if (!id || isNaN(id)) throw new Error('Invalid debt ID')
    await workflowApi.moveStage(id, stage, comment)
    fetchDebt()
  }

  const handleGenerateDoc = async () => {
    if (!id) return
    setDocLoading(true)
    try {
      const { data: res } = await documentsApi.generate(id, 'claim')
      await documentsApi.download(res.document_id, `pretenziya_${id}.docx`)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      alert(Array.isArray(msg) ? msg.join(', ') : msg || 'Ошибка генерации')
    } finally {
      setDocLoading(false)
    }
  }

  const handleChoe = async () => {
    if (!id || !data) return
    const p = prob === 'high' ? 0.8 : prob === 'mid' ? 0.5 : 0.2
    try {
      const { data: res } = await debtsApi.choe(id, {
        p_coefficient: p,
        duty_cost: 58821,
        lawyer_hours: 8,
      })
      setChoeResult({ choe_value: res.choe_value, recommended_action: res.recommended_action })
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      alert(Array.isArray(msg) ? msg.join(', ') : msg || 'Ошибка расчёта')
    }
  }

  const handleSuspend = async () => {
    if (!id || !confirm('Остановить работу по долгу?')) return
    setSuspendLoading(true)
    try {
      await workflowApi.suspend(id)
      fetchDebt()
      navigate('/kanban')
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      alert(Array.isArray(msg) ? msg.join(', ') : msg || 'Ошибка')
    } finally {
      setSuspendLoading(false)
    }
  }

  if (loading) return <div className="p-6 text-[#666]">Загрузка…</div>
  if (error || !data) {
    return (
      <div className="p-6">
        <p className="text-[#666]">{error ?? 'Долг не найден.'}</p>
        <Link to="/kanban" className="text-primary mt-2 inline-block">← К канбану</Link>
      </div>
    )
  }

  const stageLabel = resolveStageLabel(data.stage_name)
  const currentStageIndex = Math.max(0, STAGES.indexOf(stageLabel))

  return (
    <div className="p-6 overflow-auto">
      <div className="flex items-center gap-3 mb-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg text-[13px] border border-black/20 bg-white hover:bg-card-bg font-[inherit]"
        >
          ← Назад
        </button>
        <div className="text-base font-medium">{data.contragent_name}</div>
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${STAGE_ACTIVE_CLASS[stageLabel] ?? DEFAULT_ACTIVE_CLASS}`}>
          {stageLabel}
        </span>
        <div className="ml-auto flex items-center gap-3">
          <div className={`flex items-center gap-1.5 text-[13px] ${data.lawyer_id ? 'text-[#555]' : 'text-[#bbb]'}`}>
            <span>👤</span>
            <span>{lawyerName(data.lawyer_id)}</span>
          </div>
          {isLawyer && (
            <button
              type="button"
              onClick={handleGenerateDoc}
              disabled={docLoading}
              className="inline-flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg text-[13px] border border-black/20 bg-white hover:bg-card-bg font-[inherit] disabled:opacity-60"
            >
              {docLoading ? '…' : '📄'} Сформировать документы
            </button>
          )}
          {isLawyer && (
            <button
              type="button"
              onClick={() => setMoveModalOpen(true)}
              className="inline-flex items-center gap-1.5 py-1.5 px-3.5 rounded-lg text-[13px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]"
            >
              Перевести этап →
            </button>
          )}
        </div>
      </div>

      <div className="flex mb-6">
        {STAGES.map((stage, i) => {
          const isActive = i === currentStageIndex
          const activeClass = isActive ? (STAGE_ACTIVE_CLASS[stage] ?? DEFAULT_ACTIVE_CLASS) : 'bg-card-bg text-[#aaa]'
          return (
            <div
              key={stage}
              className={`flex-1 text-center py-2 text-xs font-medium ${activeClass}${i > 0 ? ' border-l border-sidebar-border' : ''}${i === 0 ? ' rounded-l-md' : ''}${i === STAGES.length - 1 ? ' rounded-r-md' : ''}`}
            >
              {stage}
            </div>
          )
        })}
      </div>

      <div className={`grid gap-5 ${isLawyer ? 'grid-cols-[1fr_340px]' : 'grid-cols-1'}`}>
        <div>
          <div className="bg-white border border-sidebar-border rounded-xl p-5 mb-4">
            <div className="text-[13px] font-medium mb-3.5 pb-2.5 border-b border-black/08">Реквизиты должника</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] text-[#aaa]">Наименование</div>
                <div className="text-[13px] font-medium">{data.contragent_name}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#aaa]">ИНН / КПП</div>
                <div className="text-[13px] font-medium">{data.contragent_inn} {data.contragent_kpp ? `/ ${data.contragent_kpp}` : ''}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#aaa]">Статус ЕГРЮЛ</div>
                <div className="text-[13px] font-medium text-success">{data.contragent_status_egrul ? `✓ ${data.contragent_status_egrul}` : '—'}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#aaa]">Договор</div>
                <div className="text-[13px] font-medium">{data.contract_number}</div>
              </div>
              <div className="col-span-2">
                <div className="text-[11px] text-[#aaa]">Адрес</div>
                <div className="text-[13px] font-medium">{data.contragent_address || '—'}</div>
              </div>
            </div>
          </div>
          <div className="bg-white border border-sidebar-border rounded-xl p-5 mb-4">
            <div className="text-[13px] font-medium mb-3.5 pb-2.5 border-b border-black/08">Финансовые данные</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] text-[#aaa]">Основной долг</div>
                <div className="text-[13px] font-medium text-primary">{formatNum(data.balance)}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#aaa]">Срок / СИД</div>
                <div className="text-[13px] font-medium text-danger-dark">{formatDate(data.due_date)}</div>
              </div>
            </div>
          </div>
          <div className="bg-white border border-sidebar-border rounded-xl p-5">
            <div className="text-[13px] font-medium mb-3.5 pb-2.5 border-b border-black/08">История действий</div>
            {(() => {
              const TIMELINE = [
                'Принято в систему',
                'Назначен юрист',
                'Претензия',
                'Иск в суд',
                'Решение суда',
                'Заявление на ИЛ',
                'Получен ИЛ',
                'Завершено',
              ]
              const DAY_OFFSETS = [0, 3, 10, 47, 137, 144, 158, 188]
              const STAGE_ACTIVE: Record<string, number> = {
                new: 1, overdue: 2, claim: 3, court: 4, execution: 6, completed: 7,
              }
              const stage = data.stage_name ?? 'new'
              const activeIdx = STAGE_ACTIVE[stage] ?? 1

              const baseDate = new Date('2026-01-15')

              const dates = DAY_OFFSETS.map((offset) => {
                const d = new Date(baseDate.getTime() + offset * 86400000)
                return d.toLocaleDateString('ru-RU')
              })

              return (
                <div className="flex items-start">
                  {TIMELINE.map((label, i) => {
                    const done = i < activeIdx
                    const active = i === activeIdx
                    const isLast = i === TIMELINE.length - 1
                    return (
                      <div key={i} className="flex items-start flex-1 min-w-0">
                        <div className="flex flex-col items-center min-w-0" style={{ width: '100%' }}>
                          <div className="flex-shrink-0 relative z-10">
                            {done ? (
                              <div className="w-5 h-5 rounded-full bg-success flex items-center justify-center text-white text-[10px]">✓</div>
                            ) : active ? (
                              <div className="w-5 h-5 rounded-full bg-primary border-2 border-primary flex items-center justify-center animate-pulse">
                                <div className="w-[7px] h-[7px] rounded-full bg-white" />
                              </div>
                            ) : (
                              <div className="w-5 h-5 rounded-full border-2 border-[#ddd] bg-white" />
                            )}
                          </div>
                          <div className={`mt-1.5 text-center text-[10px] leading-tight px-0.5 ${active ? 'font-semibold text-primary' : done ? 'font-medium text-[#333]' : 'text-[#bbb]'}`}>
                            {label}
                          </div>
                          <div className={`mt-0.5 text-center text-[9px] leading-tight ${active ? 'text-primary' : done ? 'text-success' : 'text-[#ccc]'}`}>
                            {done
                              ? dates[i]
                              : active
                                ? `Ожидается: ${dates[i]}`
                                : `План: ${dates[i]}`}
                          </div>
                        </div>
                        {!isLast && (
                          <div className={`h-[2px] mt-[9px] flex-1 min-w-[8px] flex-shrink-0 ${done ? 'bg-success' : 'bg-[#e5e5e5]'}`} />
                        )}
                      </div>
                    )
                  })}
                </div>
              )
            })()}
          </div>
        </div>
        {isLawyer && <div>
          <div className="bg-white border border-sidebar-border rounded-xl p-5">
            <div className="text-[13px] font-medium mb-3 pb-2.5 border-b border-black/08">Расчёт Чистого ожидаемого эффекта</div>
            <div className="text-xs text-[#666] mb-2">Вероятность взыскания:</div>
            {(['high', 'mid', 'low'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setProb(level)}
                className={`w-full text-left py-2.5 px-3 border rounded-lg mb-1.5 font-[inherit] transition-all ${
                  prob === level
                    ? level === 'high'
                      ? 'bg-[#EAF3DE] border-success-light'
                      : level === 'mid'
                        ? 'bg-[#FAEEDA] border-warning'
                        : 'bg-[#FCEBEB] border-danger'
                    : 'bg-card-bg border-black/15'
                }`}
              >
                <div className="text-xs font-medium">
                  {level === 'high' ? 'Высокая (P = 0.8)' : level === 'mid' ? 'Средняя (P = 0.5)' : 'Низкая (P = 0.2)'}
                </div>
                <div className="text-[11px] text-[#888] mt-0.5">
                  {level === 'high' ? 'Сильная база' : level === 'mid' ? 'Есть документы' : 'Слабая документация'}
                </div>
              </button>
            ))}
            <button
              type="button"
              onClick={handleChoe}
              className="w-full py-2 px-3 rounded-lg text-[13px] border border-primary bg-primary text-white font-[inherit] mt-2"
            >
              Рассчитать ЧОЭ
            </button>
            {choeResult && (
              <div className={`rounded-lg p-3.5 mt-3 text-center ${choeResult.recommended_action === 'proceed' ? 'bg-[#EAF3DE] border border-[#97C459]' : 'bg-[#FCEBEB] border border-danger'}`}>
                <div className="text-[11px] font-medium mb-1">ЧОЭ</div>
                <div className={`text-2xl font-medium ${choeResult.recommended_action === 'proceed' ? 'text-success' : 'text-danger-dark'}`}>
                  {parseFloat(choeResult.choe_value) >= 0 ? '+' : ''} {formatNum(choeResult.choe_value)}
                </div>
                <div className={`text-xs mt-1.5 ${choeResult.recommended_action === 'proceed' ? 'text-success' : 'text-danger-dark'}`}>
                  {choeResult.recommended_action === 'proceed' ? '✓ Взыскание целесообразно' : '✕ Взыскание нецелесообразно'}
                </div>
              </div>
            )}
            <div className="flex flex-col gap-2 mt-3.5">
              <button
                type="button"
                onClick={() => setMoveModalOpen(true)}
                className="w-full justify-center py-2 px-3 rounded-lg text-[13px] border border-success bg-success text-white font-[inherit]"
              >
                ✓ Продолжить взыскание
              </button>
              <button
                type="button"
                onClick={handleSuspend}
                disabled={suspendLoading}
                className="w-full justify-center py-2 px-3 rounded-lg text-[13px] border border-danger bg-danger text-white font-[inherit] disabled:opacity-60"
              >
                {suspendLoading ? '…' : '✕'} Остановить / Списать
              </button>
            </div>
          </div>
        </div>}
      </div>

      {/* Документы по делу */}
      <div className="bg-white border border-sidebar-border rounded-xl p-5 mt-4">
        <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-black/08">
          <div className="text-[13px] font-medium">Документы по делу</div>
          <button
            type="button"
            onClick={() => alert('Функция загрузки документов будет доступна в следующей версии')}
            className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg text-[12px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]"
          >
            📎 Загрузить документ
          </button>
        </div>
        <div className="space-y-0">
          {STAGE_DOCS[data.stage_name ?? ''].map((doc, i) => (
            <div key={i} className="flex items-center gap-3 py-2.5 border-b border-black/06 last:border-b-0">
              <span className="text-base flex-shrink-0">📄</span>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium truncate">{doc.name}</div>
                <div className="text-[11px] text-[#aaa]">{doc.type}</div>
              </div>
              <div className="text-[12px] text-[#888] flex-shrink-0">{doc.date}</div>
              <div className="text-[12px] text-[#888] flex-shrink-0">{doc.author}</div>
            </div>
          ))}
          {STAGE_DOCS[data.stage_name ?? ''].length === 0 && (
            <div className="py-4 text-center text-[13px] text-[#bbb]">
              Документы ещё не добавлены
            </div>
          )}
        </div>
      </div>

      <MoveStageModal
        open={moveModalOpen}
        onClose={() => setMoveModalOpen(false)}
        onConfirm={handleMoveConfirm}
        currentStage={data.stage_name ?? undefined}
      />

      {/* Панель действий по этапу — только для юриста и руководителя, только на активных этапах */}
      {isLawyer && data.stage_name && !['new', 'completed'].includes(data.stage_name) && (
        <StageActionPanel debt={data} onMoveStage={handleStagePanelMove} />
      )}
    </div>
  )
}
