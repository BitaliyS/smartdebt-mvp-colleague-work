import { useState } from 'react'
import { useRole } from '../../context/RoleContext'

// Все этапы: value — ключ бэкенда, label — отображаемое название
const ALL_STAGES = [
  { value: 'new',       label: 'Новый' },
  { value: 'overdue',   label: 'Принято в работу' },
  { value: 'claim',     label: 'Претензия' },
  { value: 'court',     label: 'Суд' },
  { value: 'execution', label: 'Исполнение' },
  { value: 'completed', label: 'Завершено' },
]

// Нормализует stage_name (ключ или русское название) → ключ бэкенда
const LABEL_TO_KEY: Record<string, string> = {
  'Новый':             'new',
  'Принято в работу':  'overdue',
  'Просрочка':         'overdue',
  'Претензия':         'claim',
  'Суд':               'court',
  'Исполнение':        'execution',
  'Завершено':         'completed',
}
const VALID_KEYS = new Set(ALL_STAGES.map((s) => s.value))

function toKey(raw: string | undefined): string {
  if (!raw) return ''
  if (VALID_KEYS.has(raw)) return raw
  return LABEL_TO_KEY[raw] ?? ''
}

// Юристы для назначения (id совпадает с lawyer_id в БД)
const LAWYERS: { id: number | null; name: string; active: boolean; noAssign?: boolean }[] = [
  { id: null, name: 'Не назначен',                  active: true,  noAssign: true },
  { id: 2,    name: 'Иванов Дмитрий Сергеевич',    active: true  },
  { id: null, name: 'Петрова Анна Олеговна',        active: false },
  { id: null, name: 'Смирнова Елена Александровна', active: false },
  { id: null, name: 'Козлов Михаил Юрьевич',        active: false },
]

export type MoveStageModalProps = {
  open: boolean
  onClose: () => void
  onConfirm: (stage: string, comment: string, lawyerId?: number) => void
  currentStage?: string   // ключ бэкенда или русское название
}

export function MoveStageModal({ open, onClose, onConfirm, currentStage }: MoveStageModalProps) {
  const { role } = useRole()
  const showLawyer = role === 'admin' || role === 'lawyer-head'

  const currentKey = toKey(currentStage)

  // По умолчанию — первый этап, который не является текущим
  const firstAvailable = ALL_STAGES.find((s) => s.value !== currentKey)?.value ?? ALL_STAGES[0].value
  const [stage,    setStage]    = useState(firstAvailable)
  const [comment,  setComment]  = useState('')
  const [lawyerId, setLawyerId] = useState<number | null>(2) // Иванов Д.С. по умолчанию

  function handleStageSelect(val: string) {
    setStage(val)
    if (val === 'new') setLawyerId(null) // этап «Новый» → «Не назначен»
  }

  // Сбрасываем выбор при открытии с новым currentStage
  const [prevCurrent, setPrevCurrent] = useState(currentKey)
  if (currentKey !== prevCurrent) {
    setPrevCurrent(currentKey)
    const next = ALL_STAGES.find((s) => s.value !== currentKey)?.value ?? ALL_STAGES[0].value
    setStage(next)
  }

  const handleConfirm = () => {
    if (!comment.trim()) {
      alert('Введите комментарий')
      return
    }
    onConfirm(stage, comment, showLawyer && lawyerId != null ? lawyerId : undefined)
    setComment('')
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl p-6 w-[480px] max-w-[92vw] border border-black/20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-base font-medium mb-4">Перевод на этап</div>

        {/* Список этапов */}
        <div className="mb-3.5">
          <label className="block text-xs text-[#666] mb-2">Выберите этап</label>
          <div className="grid grid-cols-2 gap-2">
            {ALL_STAGES.map((s) => {
              const isCurrent = s.value === currentKey
              const isSelected = s.value === stage
              return (
                <button
                  key={s.value}
                  type="button"
                  disabled={isCurrent}
                  onClick={() => !isCurrent && handleStageSelect(s.value)}
                  className={[
                    'flex items-center gap-2 py-2 px-3 rounded-lg border text-[13px] text-left transition-all font-[inherit]',
                    isCurrent
                      ? 'bg-card-bg border-black/10 text-[#aaa] cursor-not-allowed'
                      : isSelected
                        ? 'bg-primary-tint border-primary text-primary font-medium'
                        : 'bg-white border-black/15 text-[#333] hover:bg-card-bg',
                  ].join(' ')}
                >
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isCurrent ? 'bg-[#ccc]' : isSelected ? 'bg-primary' : 'bg-[#ddd]'}`} />
                  <span className="flex-1">{s.label}</span>
                  {isCurrent && <span className="text-[10px] text-[#aaa] ml-auto">текущий</span>}
                  {isSelected && !isCurrent && <span className="text-primary text-[11px] ml-auto">✓</span>}
                </button>
              )
            })}
          </div>
        </div>

        {/* Назначить юриста — только для admin и lawyer-head */}
        {showLawyer && (
          <div className="mb-3.5">
            <label className="block text-xs text-[#666] mb-2">Назначить юриста</label>
            <div className="space-y-1.5">
              {LAWYERS.map((l) =>
                l.active ? (
                  /* Активный — кликабельный */
                  (() => {
                    const isSelected = l.noAssign ? lawyerId === null : lawyerId === l.id
                    return (
                      <button
                        key={l.name}
                        type="button"
                        onClick={() => setLawyerId(l.id)}
                        className={[
                          'w-full flex items-center gap-2.5 py-2 px-3 rounded-lg border text-[13px] text-left transition-all font-[inherit]',
                          isSelected
                            ? 'bg-primary-tint border-primary text-primary font-medium'
                            : l.noAssign
                              ? 'bg-white border-black/15 text-[#888] hover:bg-card-bg'
                              : 'bg-white border-black/15 text-[#333] hover:bg-card-bg',
                        ].join(' ')}
                      >
                        {l.noAssign ? (
                          /* «Не назначен» — кружок с прочерком вместо аватара */
                          <div className="w-6 h-6 rounded-full bg-[#f0f0f0] border border-black/10 flex items-center justify-center flex-shrink-0">
                            <span className="text-[12px] text-[#bbb] leading-none">—</span>
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-primary-tint flex items-center justify-center text-[10px] font-medium text-primary flex-shrink-0">
                            {l.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                          </div>
                        )}
                        <span className="flex-1">{l.name}</span>
                        {isSelected && <span className="text-primary text-[11px]">✓</span>}
                      </button>
                    )
                  })()
                ) : (
                  /* Неактивные — серые с tooltip */
                  <div key={l.name} className="relative group">
                    <div className="w-full flex items-center gap-2.5 py-2 px-3 rounded-lg border border-black/10 bg-card-bg text-[#bbb] cursor-not-allowed select-none text-[13px]">
                      <div className="w-6 h-6 rounded-full bg-[#e5e5e5] flex items-center justify-center text-[10px] font-medium text-[#bbb] flex-shrink-0">
                        {l.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                      </div>
                      <span className="flex-1">{l.name}</span>
                    </div>
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block bg-[#333] text-white text-[11px] rounded px-2 py-1 whitespace-nowrap pointer-events-none z-10">
                      В разработке
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* Комментарий */}
        <div className="mb-3.5">
          <label className="block text-xs text-[#666] mb-1">
            Комментарий <span className="text-danger-dark">*</span>
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Укажите причину перехода..."
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none resize-y h-20 focus:border-primary/50"
          />
        </div>

        <div className="flex gap-2 justify-end mt-5">
          <button
            type="button"
            onClick={onClose}
            className="py-1.5 px-3.5 rounded-lg text-[13px] border border-black/20 bg-white hover:bg-card-bg font-[inherit]"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="py-1.5 px-3.5 rounded-lg text-[13px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]"
          >
            Подтвердить
          </button>
        </div>
      </div>
    </div>
  )
}
