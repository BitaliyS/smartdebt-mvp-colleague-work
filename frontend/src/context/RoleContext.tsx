import { createContext, useContext, useState, ReactNode } from 'react'

export type DemoRoleId = 'admin' | 'lawyer-head' | 'lawyer' | 'accountant' | 'manager'

interface RoleContextType {
  role: DemoRoleId
  setRole: (r: DemoRoleId) => void
}

const RoleContext = createContext<RoleContextType | null>(null)

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<DemoRoleId>(
    () => (sessionStorage.getItem('demoRole') as DemoRoleId | null) ?? 'admin',
  )

  function setRole(r: DemoRoleId) {
    sessionStorage.setItem('demoRole', r)
    setRoleState(r)
  }

  return <RoleContext.Provider value={{ role, setRole }}>{children}</RoleContext.Provider>
}

export function useRole() {
  const ctx = useContext(RoleContext)
  if (!ctx) throw new Error('useRole must be used within RoleProvider')
  return ctx
}
