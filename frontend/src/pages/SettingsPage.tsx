import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useRole } from '../context/RoleContext'
import { api } from '../api/client'

function DemoSection() {
  const [resetStatus,  setResetStatus]  = useState<'idle' | 'loading' | 'ok' | 'err'>('idle')
  const [loadStatus,   setLoadStatus]   = useState<'idle' | 'loading' | 'ok' | 'err'>('idle')

  async function handleReset() {
    setResetStatus('loading')
    try {
      await api.delete('/demo/reset')
      setResetStatus('ok')
    } catch {
      setResetStatus('err')
    }
  }

  async function handleLoad() {
    setLoadStatus('loading')
    try {
      await api.post('/sync/debts')
      setLoadStatus('ok')
    } catch {
      setLoadStatus('err')
    }
  }

  return (
    <div>
      <div className="text-[15px] font-semibold mb-1">Демо-режим</div>
      <div className="text-[12px] text-[#aaa] mb-4">Управление тестовыми данными</div>
      <div className="flex gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            disabled={resetStatus === 'loading'}
            className="py-1.5 px-3.5 rounded-lg text-[13px] border border-danger bg-danger text-white hover:bg-danger/90 font-[inherit] disabled:opacity-60 transition-colors"
          >
            {resetStatus === 'loading' ? 'Сброс…' : 'Сбросить демо-данные'}
          </button>
          {resetStatus === 'ok'  && <span className="text-[12px] text-success">✓ Данные сброшены</span>}
          {resetStatus === 'err' && <span className="text-[12px] text-danger-dark">Ошибка</span>}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLoad}
            disabled={loadStatus === 'loading'}
            className="py-1.5 px-3.5 rounded-lg text-[13px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit] disabled:opacity-60 transition-colors"
          >
            {loadStatus === 'loading' ? 'Загрузка…' : 'Загрузить тестовые данные'}
          </button>
          {loadStatus === 'ok'  && <span className="text-[12px] text-success">✓ Данные загружены</span>}
          {loadStatus === 'err' && <span className="text-[12px] text-danger-dark">Ошибка</span>}
        </div>
      </div>
    </div>
  )
}

interface ProbabilityItem {
  id: number
  name: string
  coefficient: number
  description: string
}

const DEFAULT_PROBABILITIES: ProbabilityItem[] = [
  { id: 1, name: 'Высокая', coefficient: 0.8, description: 'Сильная доказательная база' },
  { id: 2, name: 'Средняя', coefficient: 0.5, description: 'Есть документы, но должник проблемный' },
  { id: 3, name: 'Низкая',  coefficient: 0.2, description: 'Слабая документация' },
]

function ProbabilitiesSection() {
  const [items, setItems] = useState<ProbabilityItem[]>(DEFAULT_PROBABILITIES)
  const [newName, setNewName] = useState('')
  const [newCoeff, setNewCoeff] = useState('')
  const [newDesc, setNewDesc] = useState('')

  function handleAdd() {
    const coeff = parseFloat(newCoeff)
    if (!newName.trim() || isNaN(coeff) || coeff < 0 || coeff > 1) return
    setItems((prev) => [
      ...prev,
      { id: Date.now(), name: newName.trim(), coefficient: coeff, description: newDesc.trim() },
    ])
    setNewName('')
    setNewCoeff('')
    setNewDesc('')
  }

  function handleDelete(id: number) {
    setItems((prev) => prev.filter((i) => i.id !== id))
  }

  return (
    <div>
      <div className="text-[15px] font-semibold mb-1">Вероятности взыскания</div>
      <div className="text-[12px] text-[#aaa] mb-4">Категории для расчёта ЧОЭ</div>

      <div className="mb-4 space-y-2">
        {items.map((item) => (
          <div key={item.id} className="flex items-center gap-2 bg-[#f9f9f7] rounded-lg px-3 py-2">
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-medium">{item.name} <span className="text-[#888] font-normal">P = {item.coefficient}</span></div>
              <div className="text-[11px] text-[#aaa] truncate">{item.description}</div>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(item.id)}
              className="text-[11px] text-danger hover:text-danger-dark px-1.5 py-0.5 rounded hover:bg-danger/10 transition-colors flex-shrink-0"
            >
              Удалить
            </button>
          </div>
        ))}
        {items.length === 0 && (
          <div className="text-[12px] text-[#aaa] py-2">Нет записей</div>
        )}
      </div>

      <div className="border-t border-black/08 pt-3.5 space-y-2.5">
        <div>
          <label className="block text-xs text-[#666] mb-1">Название</label>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Например: Очень высокая"
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none max-w-[400px]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#666] mb-1">Коэффициент P</label>
          <input
            type="number"
            value={newCoeff}
            onChange={(e) => setNewCoeff(e.target.value)}
            step={0.01}
            min={0}
            max={1}
            placeholder="0.00 – 1.00"
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none max-w-[200px]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#666] mb-1">Описание</label>
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Краткое описание категории"
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none max-w-[400px]"
          />
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="py-1.5 px-3.5 rounded-lg text-[13px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]"
        >
          Добавить
        </button>
      </div>
    </div>
  )
}

// ── Управление пользователями ──────────────────────────────────────────────
interface UserRow {
  id: number
  name: string
  role: string
  active: boolean
}

const DEFAULT_USERS: UserRow[] = [
  { id: 1, name: 'Иванов Дмитрий Сергеевич',       role: 'Юрист',              active: true },
  { id: 2, name: 'Смирнова Елена Александровна',    role: 'Юрист-руководитель', active: true },
  { id: 3, name: 'Зыкова Наталья Андреевна',        role: 'Бухгалтер',          active: true },
]

const USER_ROLE_OPTIONS = ['Юрист', 'Юрист-руководитель', 'Бухгалтер', 'Менеджер']

function UsersSection() {
  const [users, setUsers] = useState<UserRow[]>(DEFAULT_USERS)
  const [showForm, setShowForm] = useState(false)
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newRole, setNewRole] = useState(USER_ROLE_OPTIONS[0])

  function toggleActive(id: number) {
    setUsers((prev) => prev.map((u) => u.id === id ? { ...u, active: !u.active } : u))
  }

  function handleAdd() {
    if (!newName.trim()) return
    setUsers((prev) => [
      ...prev,
      { id: Date.now(), name: newName.trim(), role: newRole, active: true },
    ])
    setNewName('')
    setNewEmail('')
    setNewRole(USER_ROLE_OPTIONS[0])
    setShowForm(false)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="text-[15px] font-semibold">Управление пользователями</div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="py-1 px-2.5 rounded-lg text-[12px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]"
        >
          + Добавить пользователя
        </button>
      </div>

      {showForm && (
        <div className="bg-[#f9f9f7] rounded-lg p-3 mb-3 space-y-2 max-w-[500px]">
          <div>
            <label className="block text-xs text-[#666] mb-1">ФИО</label>
            <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)}
              className="w-full py-1.5 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none" />
          </div>
          <div>
            <label className="block text-xs text-[#666] mb-1">Email</label>
            <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)}
              className="w-full py-1.5 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none" />
          </div>
          <div>
            <label className="block text-xs text-[#666] mb-1">Роль</label>
            <select value={newRole} onChange={(e) => setNewRole(e.target.value)}
              className="py-1.5 px-2.5 border border-black/20 rounded-lg text-[13px] bg-white font-[inherit] outline-none">
              {USER_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <button type="button" onClick={handleAdd}
            className="py-1 px-3 rounded-lg text-[12px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]">
            Сохранить
          </button>
        </div>
      )}

      <table className="w-full text-[13px]">
        <thead>
          <tr className="text-[11px] text-[#aaa] text-left border-b border-black/08">
            <th className="py-1.5 font-medium">ФИО</th>
            <th className="py-1.5 font-medium">Роль</th>
            <th className="py-1.5 font-medium">Статус</th>
            <th className="py-1.5 font-medium">Действие</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-t border-black/06">
              <td className="py-2">{u.name}</td>
              <td className="py-2 text-[#555]">{u.role}</td>
              <td className="py-2">
                <span className={u.active ? 'text-success' : 'text-[#aaa]'}>
                  {u.active ? 'Активен' : 'Неактивен'}
                </span>
              </td>
              <td className="py-2">
                <button type="button" onClick={() => toggleActive(u.id)}
                  className="text-[11px] text-[#666] hover:text-[#333] px-2 py-0.5 rounded border border-black/15 hover:bg-[#f0f0f0] transition-colors">
                  {u.active ? 'Деактивировать' : 'Активировать'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Справочник госпошлин ──────────────────────────────────────────────────
interface DutyRow {
  id: number
  from: string
  to: string
  duty: string
}

const DEFAULT_DUTIES: DutyRow[] = [
  { id: 1, from: '0',       to: '20 000',  duty: '4% (мин. 400 ₽)' },
  { id: 2, from: '20 001',  to: '100 000', duty: '800 ₽ + 3%' },
  { id: 3, from: '100 001', to: '200 000', duty: '3 200 ₽ + 2%' },
  { id: 4, from: '200 001', to: '∞',       duty: '5 200 ₽ + 1%' },
]

function DutiesSection() {
  const [rows, setRows] = useState<DutyRow[]>(DEFAULT_DUTIES)
  const [showForm, setShowForm] = useState(false)
  const [newFrom, setNewFrom] = useState('')
  const [newTo, setNewTo] = useState('')
  const [newDuty, setNewDuty] = useState('')

  function handleAdd() {
    if (!newFrom.trim() || !newDuty.trim()) return
    setRows((prev) => [
      ...prev,
      { id: Date.now(), from: newFrom.trim(), to: newTo.trim() || '∞', duty: newDuty.trim() },
    ])
    setNewFrom('')
    setNewTo('')
    setNewDuty('')
    setShowForm(false)
  }

  function handleDelete(id: number) {
    setRows((prev) => prev.filter((r) => r.id !== id))
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="text-[15px] font-semibold">Справочник госпошлин</div>
        <button type="button" onClick={() => setShowForm((v) => !v)}
          className="py-1 px-2.5 rounded-lg text-[12px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]">
          + Добавить строку
        </button>
      </div>

      {showForm && (
        <div className="bg-[#f9f9f7] rounded-lg p-3 mb-3 space-y-2 max-w-[500px]">
          <div>
            <label className="block text-xs text-[#666] mb-1">Сумма иска (от)</label>
            <input type="text" value={newFrom} onChange={(e) => setNewFrom(e.target.value)}
              className="w-full py-1.5 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none" />
          </div>
          <div>
            <label className="block text-xs text-[#666] mb-1">Сумма иска (до)</label>
            <input type="text" value={newTo} onChange={(e) => setNewTo(e.target.value)}
              className="w-full py-1.5 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none" />
          </div>
          <div>
            <label className="block text-xs text-[#666] mb-1">Госпошлина</label>
            <input type="text" value={newDuty} onChange={(e) => setNewDuty(e.target.value)}
              className="w-full py-1.5 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none" />
          </div>
          <button type="button" onClick={handleAdd}
            className="py-1 px-3 rounded-lg text-[12px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]">
            Сохранить
          </button>
        </div>
      )}

      <table className="w-full text-[13px]">
        <thead>
          <tr className="text-[11px] text-[#aaa] text-left border-b border-black/08">
            <th className="py-1.5 font-medium">Сумма иска (от)</th>
            <th className="py-1.5 font-medium">Сумма иска (до)</th>
            <th className="py-1.5 font-medium">Госпошлина</th>
            <th className="py-1.5 font-medium" />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-black/06">
              <td className="py-2">{r.from} ₽</td>
              <td className="py-2">{r.to === '∞' ? '∞' : `${r.to} ₽`}</td>
              <td className="py-2 text-[#555]">{r.duty}</td>
              <td className="py-2 text-right">
                <button type="button" onClick={() => handleDelete(r.id)}
                  className="text-[11px] text-danger hover:text-danger-dark px-1.5 py-0.5 rounded hover:bg-danger/10 transition-colors">
                  Удалить
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Интеграции ────────────────────────────────────────────────────────────
interface Integration {
  id: string
  name: string
  connected: boolean
  token: string
}

const DEFAULT_INTEGRATIONS: Integration[] = [
  { id: '1c',    name: '1С:Предприятие',                  connected: true,  token: '' },
  { id: 'egrul', name: 'ЕГРЮЛ / Dadata',                  connected: true,  token: '' },
  { id: 'kad',   name: 'КАД (Картотека арбитражных дел)', connected: false, token: '' },
  { id: 'smtp',  name: 'SMTP (Email-уведомления)',         connected: false, token: '' },
]

function IntegrationsSection() {
  const [items, setItems] = useState<Integration[]>(DEFAULT_INTEGRATIONS)
  const [editId, setEditId] = useState<string | null>(null)
  const [tokenVal, setTokenVal] = useState('')

  function openModal(id: string) {
    setEditId(id)
    setTokenVal(items.find((i) => i.id === id)?.token ?? '')
  }

  function handleSave() {
    if (!editId) return
    setItems((prev) =>
      prev.map((i) => i.id === editId ? { ...i, connected: true, token: tokenVal } : i)
    )
    setEditId(null)
    setTokenVal('')
  }

  return (
    <div>
      <div className="text-[15px] font-semibold mb-4">Интеграции</div>
      <div className="space-y-2.5 max-w-[600px]">
        {items.map((item) => (
          <div key={item.id} className="flex items-center gap-3 bg-[#f9f9f7] rounded-lg px-3 py-2.5">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${item.connected ? 'bg-success' : 'bg-[#e8b931]'}`} />
            <div className="flex-1 min-w-0">
              <div className="text-[13px]">{item.name}</div>
              <div className={`text-[11px] ${item.connected ? 'text-success' : 'text-[#c0a030]'}`}>
                {item.connected ? 'Подключено' : 'Не настроено'}
              </div>
            </div>
            <button type="button" onClick={() => openModal(item.id)}
              className="text-[11px] text-[#666] hover:text-[#333] px-2 py-0.5 rounded border border-black/15 hover:bg-[#f0f0f0] transition-colors flex-shrink-0">
              Настроить
            </button>
          </div>
        ))}
      </div>

      {editId && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-5 w-[400px] shadow-xl">
            <div className="text-[13px] font-medium mb-3">
              Настройка: {items.find((i) => i.id === editId)?.name}
            </div>
            <div className="mb-3">
              <label className="block text-xs text-[#666] mb-1">URL / токен</label>
              <input type="text" value={tokenVal} onChange={(e) => setTokenVal(e.target.value)}
                placeholder="Введите URL или токен"
                className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none" />
            </div>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setEditId(null)}
                className="py-1.5 px-3 rounded-lg text-[13px] border border-black/15 text-[#555] hover:bg-[#f0f0f0] font-[inherit] transition-colors">
                Отмена
              </button>
              <button type="button" onClick={handleSave}
                className="py-1.5 px-3 rounded-lg text-[13px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]">
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Параметры расчёта ЧОЭ ─────────────────────────────────────────────────
function ChoeParamsSection() {
  const [lawyerRate,     setLawyerRate]     = useState(3000)
  const [hours,          setHours]          = useState(8)
  const [choeThreshold,  setChoeThreshold]  = useState(0)

  const DEFAULT_FORMULA = 'ЧОЭ = (Сумма долга \u00d7 P) \u2212 (Госпошлина + Часы юриста \u00d7 Ставка юриста)'
  const [formula, setFormula]             = useState(DEFAULT_FORMULA)
  const [editingFormula, setEditingFormula] = useState(false)
  const [formulaDraft, setFormulaDraft]     = useState(DEFAULT_FORMULA)

  return (
    <div>
      <div className="text-[15px] font-semibold mb-4">
        Параметры расчёта Чистого ожидаемого эффекта
      </div>

      {/* Формула */}
      <div className="mb-4">
        {editingFormula ? (
          <div className="space-y-2 max-w-[600px]">
            <label className="block text-xs text-[#666] mb-1">Формула расчёта</label>
            <input
              type="text"
              value={formulaDraft}
              onChange={(e) => setFormulaDraft(e.target.value)}
              className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setFormula(formulaDraft); setEditingFormula(false) }}
                className="py-1 px-2.5 rounded-lg text-[12px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]"
              >
                Сохранить
              </button>
              <button
                type="button"
                onClick={() => { setFormulaDraft(formula); setEditingFormula(false) }}
                className="py-1 px-2.5 rounded-lg text-[12px] border border-black/15 text-[#555] hover:bg-[#f0f0f0] font-[inherit] transition-colors"
              >
                Отмена
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-[#f5f5f3] rounded-lg px-3.5 py-2.5 max-w-[600px]">
            <code className="flex-1 text-[12px] text-[#333] font-mono leading-relaxed">{formula}</code>
            <button
              type="button"
              onClick={() => { setFormulaDraft(formula); setEditingFormula(true) }}
              className="text-[11px] text-[#666] hover:text-[#333] px-2 py-0.5 rounded border border-black/15 hover:bg-white transition-colors flex-shrink-0"
            >
              Изменить
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3.5 max-w-[300px]">
        <div>
          <label className="block text-xs text-[#666] mb-1">Ставка юриста (₽/час)</label>
          <input
            type="number"
            value={lawyerRate}
            onChange={(e) => setLawyerRate(Number(e.target.value))}
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none"
          />
        </div>
        <div>
          <label className="block text-xs text-[#666] mb-1">Среднее время на дело (часов)</label>
          <input
            type="number"
            value={hours}
            onChange={(e) => setHours(Number(e.target.value))}
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none"
          />
        </div>
        <div>
          <label className="block text-xs text-[#666] mb-1">Пороговое значение ЧОЭ (₽)</label>
          <input
            type="number"
            value={choeThreshold}
            onChange={(e) => setChoeThreshold(Number(e.target.value))}
            className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none"
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() => alert('Сохранено')}
        className="mt-4 py-1.5 px-3.5 rounded-lg text-[13px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit]"
      >
        Сохранить
      </button>
    </div>
  )
}

// ── Журнал аудита (заглушка) ──────────────────────────────────────────────
function AuditSection() {
  return (
    <div>
      <div className="text-[15px] font-semibold mb-2">Журнал аудита</div>
      <div className="text-[13px] text-[#aaa]">Раздел в разработке</div>
    </div>
  )
}

// ── Навигация разделов ────────────────────────────────────────────────────
type AdminSection = 'users' | 'choe' | 'probabilities' | 'duties' | 'integrations' | 'demo' | 'audit'

const VALID_SECTIONS = new Set<string>(['users', 'choe', 'probabilities', 'duties', 'integrations', 'demo', 'audit'])

function AdminSectionContent({ section }: { section: AdminSection }) {
  switch (section) {
    case 'users':         return <UsersSection />
    case 'choe':          return <ChoeParamsSection />
    case 'probabilities': return <ProbabilitiesSection />
    case 'duties':        return <DutiesSection />
    case 'integrations':  return <IntegrationsSection />
    case 'demo':          return <DemoSection />
    case 'audit':         return <AuditSection />
  }
}

// ── Главная страница настроек ─────────────────────────────────────────────
export function SettingsPage() {
  const { role } = useRole()
  const [searchParams] = useSearchParams()

  if (role !== 'admin') {
    return (
      <div className="p-6 overflow-auto">
        <div className="bg-white border border-sidebar-border rounded-xl p-5 max-w-[560px]">
          <ChoeParamsSection />
        </div>
      </div>
    )
  }

  const raw = searchParams.get('section') || 'users'
  const activeSection: AdminSection = VALID_SECTIONS.has(raw) ? (raw as AdminSection) : 'users'

  return (
    <div className="flex-1 overflow-auto p-6">
      <div className="bg-white border border-sidebar-border rounded-xl p-6">
        <AdminSectionContent section={activeSection} />
      </div>
    </div>
  )
}
