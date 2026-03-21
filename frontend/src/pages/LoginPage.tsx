import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (err: unknown) {
      const detail = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { detail?: unknown } } }).response?.data?.detail
        : null
      const msg = (() => {
        if (detail == null) return 'Ошибка входа'
        if (typeof detail === 'string') return detail
        if (Array.isArray(detail)) {
          return detail
            .map((d) => (d && typeof d === 'object' && 'msg' in d ? String((d as { msg: string }).msg) : String(d)))
            .join(', ')
        }
        if (typeof detail === 'object' && detail !== null && 'msg' in detail) return String((detail as { msg: string }).msg)
        return 'Ошибка входа'
      })()
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg-app flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white border border-sidebar-border rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-white text-sm font-medium">
            SD
          </div>
          <span className="text-lg font-medium">SmartDebt</span>
        </div>
        <h1 className="text-base font-medium mb-4">Вход</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-[#666] mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs text-[#666] mb-1">Пароль</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full py-2 px-2.5 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none focus:border-primary"
            />
          </div>
          {error && (
            <div className="text-xs text-danger bg-[#FCEBEB] rounded-lg py-2 px-2.5">{error}</div>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2 px-3 rounded-lg text-[13px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit] disabled:opacity-60"
          >
            {submitting ? 'Вход…' : 'Войти'}
          </button>
        </form>
        <p className="text-[11px] text-[#aaa] mt-4">
          По умолчанию: admin@smartdebt.example / admin (после создания пользователя скриптом)
        </p>
      </div>
    </div>
  )
}
