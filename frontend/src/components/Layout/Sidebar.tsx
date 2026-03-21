import { NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useState, useRef, useEffect, ReactNode } from 'react' // useState used in UserBlock
import { useAuth } from '../../contexts/AuthContext'
import { useRole, type DemoRoleId } from '../../context/RoleContext'

// ── Роли ──────────────────────────────────────────────────────────────────
const ACTIVE_ROLES = [
  { id: 'admin',       icon: '⚙️', name: 'Administrator',              label: 'Администратор' },
  { id: 'lawyer-head', icon: '⚖️', name: 'Смирнова Елена Павловна',     label: 'Юрист-руководитель' },
  { id: 'lawyer',      icon: '⚖️', name: 'Иванов Дмитрий Сергеевич',  label: 'Юрист' },
  { id: 'accountant',  icon: '📊', name: 'Зыкова Наталья Андреевна',   label: 'Бухгалтер' },
  { id: 'manager',     icon: '👔', name: 'Хватов Игорь Сергеевич',     label: 'Менеджер' },
] as const


type DemoRoleId = (typeof ACTIVE_ROLES)[number]['id']

function getInitials(name: string) {
  return name.split(/\s+/).map((n) => n[0]).join('').slice(0, 2).toUpperCase()
}

// ── Иконка «Портфель» ──────────────────────────────────────────────────────
function BriefcaseIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 flex-shrink-0">
      <path d="M6 1a2 2 0 0 0-2 2v1H2a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V3a2 2 0 0 0-2-2H6zm0 1h4a1 1 0 0 1 1 1v1H5V3a1 1 0 0 1 1-1zM1 10h14v3a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1v-3z"/>
    </svg>
  )
}

// ── Иконка «Люди» ──────────────────────────────────────────────────────────
function PeopleIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 flex-shrink-0">
      <path d="M7 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-4 5v-.5A3.5 3.5 0 0 1 6.5 8h1A3.5 3.5 0 0 1 11 11.5V12H3zm8.5-5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zm1 1.5a3.5 3.5 0 0 1 2 3.17V12h-3v-.5a4.5 4.5 0 0 0-1.06-2.9A2.5 2.5 0 0 1 12.5 8.5z"/>
    </svg>
  )
}

// ── Навигация ──────────────────────────────────────────────────────────────
interface NavItem {
  to: string
  label: string
  icon: ReactNode
  badge?: number
}
interface NavSection {
  label: string
  items: NavItem[]
}

const NAV_ADMIN: NavSection[] = [
  {
    label: 'Администрирование',
    items: [
      { to: '/chat',                           label: 'Чат',                        icon: '💬' },
      { to: '/settings?section=users',         label: 'Управление пользователями', icon: '👥' },
      { to: '/settings?section=choe',          label: 'Параметры расчёта ЧОЭ',     icon: '📐' },
      { to: '/settings?section=probabilities', label: 'Вероятности взыскания',      icon: '📊' },
      { to: '/settings?section=duties',        label: 'Справочник госпошлин',       icon: '📋' },
      { to: '/settings?section=integrations',  label: 'Интеграции',                 icon: '🔗' },
      { to: '/settings?section=demo',          label: 'Демо-режим',                 icon: '🧪' },
      { to: '/settings?section=audit',         label: 'Журнал аудита',              icon: '📝' },
    ],
  },
]

const NAV_LAWYER_HEAD: NavSection[] = [
  {
    label: 'Основное',
    items: [
      { to: '/chat',      label: 'Чат',            icon: '💬' },
      { to: '/workload',  label: 'Моя команда',   icon: <PeopleIcon /> },
      { to: '/',          label: 'Дашборд',        icon: '▦' },
      { to: '/kanban',    label: 'Канбан-доска',   icon: '▤', badge: 3 },
      { to: '/registry',  label: 'Реестр долгов',  icon: '≡' },
      { to: '/deadlines', label: 'Дедлайны',       icon: '◷', badge: 2 },
    ],
  },
]

const NAV_LAWYER: NavSection[] = [
  {
    label: 'Основное',
    items: [
      { to: '/chat',     label: 'Чат',           icon: '💬' },
      { to: '/my-work',  label: 'Моя работа',    icon: <BriefcaseIcon /> },
      { to: '/kanban',   label: 'Канбан-доска',  icon: '▤', badge: 3 },
      { to: '/registry', label: 'Реестр долгов', icon: '≡' },
    ],
  },
]

const NAV_ACCOUNTANT: NavSection[] = [
  {
    label: 'Основное',
    items: [
      { to: '/chat',     label: 'Чат',           icon: '💬' },
      { to: '/registry', label: 'Реестр долгов', icon: '≡' },
    ],
  },
  {
    label: 'Финансы',
    items: [{ to: '/upload', label: 'Загрузка из 1С', icon: '↑' }],
  },
]

const NAV_MANAGER: NavSection[] = [
  {
    label: 'Основное',
    items: [
      { to: '/chat',     label: 'Чат',           icon: '💬' },
      { to: '/',         label: 'Дашборд',       icon: '▦' },
      { to: '/registry', label: 'Реестр долгов', icon: '≡' },
    ],
  },
]

// Допустимые пути для ролей с ограниченным доступом
const RESTRICTED_PATHS: Record<string, Set<string>> = {
  'lawyer-head': new Set(['/chat', '/', '/kanban', '/registry', '/deadlines', '/workload']),
  'lawyer':      new Set(['/chat', '/my-work', '/', '/kanban', '/registry', '/deadlines', '/settings']),
  'accountant':  new Set(['/chat', '/registry', '/upload']),
  'manager':     new Set(['/chat', '/', '/registry']),
}

function getNav(role: DemoRoleId): NavSection[] {
  if (role === 'admin')       return NAV_ADMIN
  if (role === 'lawyer-head') return NAV_LAWYER_HEAD
  if (role === 'accountant')  return NAV_ACCOUNTANT
  if (role === 'manager')     return NAV_MANAGER
  return NAV_LAWYER
}

// ── UserBlock ──────────────────────────────────────────────────────────────
interface UserBlockProps {
  activeId: DemoRoleId
  onRoleChange: (id: DemoRoleId) => void
}

function UserBlock({ activeId, onRoleChange }: UserBlockProps) {
  const { logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const active = ACTIVE_ROLES.find((r) => r.id === activeId)!

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  return (
    <div ref={ref} className="relative flex items-center gap-2 w-full">
      {/* Кликабельный блок пользователя */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2.5 flex-1 min-w-0 text-left rounded-lg hover:bg-card-bg transition-colors py-0.5 px-0.5"
      >
        <div className="w-[30px] h-[30px] rounded-full bg-primary-tint flex items-center justify-center text-[11px] font-medium text-primary flex-shrink-0">
          {getInitials(active.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-medium leading-tight truncate">{active.name}</div>
          <div className="text-[10px] text-[#aaa]">{active.label}</div>
        </div>
        <svg
          className={`flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          width="10" height="6" viewBox="0 0 10 6" fill="none"
        >
          <path d="M1 1l4 4 4-4" stroke="#aaa" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </button>

      {/* Кнопка выхода */}
      <button
        type="button"
        onClick={logout}
        className="text-[10px] text-[#aaa] hover:text-[#666] px-1 flex-shrink-0"
        title="Выйти"
      >
        Выход
      </button>

      {/* Меню ролей */}
      {open && (
        <div className="absolute bottom-full left-0 mb-2 bg-white border border-sidebar-border rounded-xl shadow-lg z-50 py-1.5 w-[220px]">
          {/* Активные роли */}
          <div className="text-[10px] text-[#aaa] uppercase tracking-wider px-3 pb-1 pt-0.5">
            Сменить роль
          </div>
          {ACTIVE_ROLES.map((role) => (
            <button
              key={role.id}
              type="button"
              onClick={() => { onRoleChange(role.id); setOpen(false) }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors ${
                role.id === activeId
                  ? 'bg-primary-tint text-primary'
                  : 'text-[#333] hover:bg-card-bg'
              }`}
            >
              <span className="text-base leading-none flex-shrink-0">{role.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="text-[12px] font-medium leading-tight truncate">{role.name}</div>
                <div className="text-[10px] text-[#aaa] leading-tight">{role.label}</div>
              </div>
              {role.id === activeId && (
                <span className="text-primary text-[11px] flex-shrink-0">✓</span>
              )}
            </button>
          ))}

          {/* Разделитель */}
          <div className="border-t border-sidebar-border mx-3 my-1.5" />

        </div>
      )}
    </div>
  )
}

// ── Sidebar ────────────────────────────────────────────────────────────────
export function Sidebar() {
  const { role: activeRole, setRole } = useRole()
  const location = useLocation()
  const navigate = useNavigate()

  const [searchParams] = useSearchParams()
  const navSections = getNav(activeRole)

  // For admin links like /settings?section=users, detect active by matching the section param
  const currentSection = location.pathname === '/settings' ? (searchParams.get('section') || 'users') : null

  function isAdminLinkActive(to: string) {
    const match = to.match(/[?&]section=(\w+)/)
    if (!match) return false
    return currentSection === match[1]
  }

  function handleRoleChange(id: DemoRoleId) {
    setRole(id)
    if (id === 'admin') {
      navigate('/settings?section=users')
      return
    }
    if (id === 'lawyer') {
      navigate('/my-work')
      return
    }
    if (id === 'lawyer-head') {
      navigate('/workload')
      return
    }
    if (id === 'accountant') {
      navigate('/registry')
      return
    }
    if (id === 'manager') {
      navigate('/registry')
      return
    }
    const allowed = RESTRICTED_PATHS[id]
    if (allowed && !allowed.has(location.pathname)) {
      navigate('/')
    }
  }

  return (
    <aside className="w-[220px] min-w-[220px] bg-white border-r border-sidebar-border flex flex-col">
      {/* Логотип */}
      <div className="p-5 pb-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2 text-[15px] font-medium">
          <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center text-white text-xs font-medium">
            SD
          </div>
          SmartDebt
        </div>
        <div className="text-[11px] text-[#888] mt-0.5">Управление ДЗ</div>
      </div>

      {/* Навигация */}
      <nav className="flex-1 py-3 px-2">
        {navSections.map((section) => (
          <div key={section.label}>
            <div className="text-[10px] text-[#aaa] uppercase tracking-wider py-2 px-2 pt-2 pb-1">
              {section.label}
            </div>
            {section.items.map((item) => {
              const hasSection = item.to.includes('?section=')
              const active = hasSection ? isAdminLinkActive(item.to) : undefined

              return hasSection ? (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => navigate(item.to)}
                  className={`w-full flex items-center gap-2.5 py-2 px-2 rounded-lg text-[13px] transition-all duration-150 mb-0.5 text-left ${
                    active
                      ? 'bg-primary-tint text-primary font-medium [&_.nav-icon]:opacity-100'
                      : 'text-[#555] hover:bg-[#f0f0f0] hover:text-[#1a1a1a] [&_.nav-icon]:opacity-70'
                  }`}
                >
                  <span className="w-4 h-4 flex-shrink-0 nav-icon flex items-center justify-center">
                    {item.icon}
                  </span>
                  {item.label}
                </button>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 py-2 px-2 rounded-lg text-[13px] transition-all duration-150 mb-0.5 ${
                      isActive
                        ? 'bg-primary-tint text-primary font-medium [&_.nav-icon]:opacity-100'
                        : 'text-[#555] hover:bg-[#f0f0f0] hover:text-[#1a1a1a] [&_.nav-icon]:opacity-70'
                    }`
                  }
                >
                  <span className="w-4 h-4 flex-shrink-0 nav-icon flex items-center justify-center">
                    {item.icon}
                  </span>
                  {item.label}
                  {item.badge != null && (
                    <span className="ml-auto bg-danger text-white text-[10px] px-1.5 py-0.5 rounded-full font-medium">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Блок пользователя */}
      <div className="py-3 px-4 border-t border-sidebar-border">
        <UserBlock activeId={activeRole} onRoleChange={handleRoleChange} />
      </div>
    </aside>
  )
}
