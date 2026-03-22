import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || ''

export const api = axios.create({
  baseURL: baseURL ? `${baseURL}/api/v1` : '/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartdebt_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('smartdebt_token')
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export type User = {
  id: number
  email: string
  full_name: string
  role: string
  is_active: boolean
}

export type TokenResponse = { access_token: string; token_type: string }

export const authApi = {
  login: (email: string, password: string) =>
    api.post<TokenResponse>('/auth/login', { email, password }),
  me: () => api.get<User>('/auth/me'),
}

export type DebtListItem = {
  id: number
  contract_number: string
  balance: number | string
  due_date: string | null
  is_active: boolean
  contragent_name: string
  contragent_inn: string
  stage_name: string | null
  lawyer_id: number | null
  manager_id: number | null
  manager_name: string | null
}

export type DebtDetail = {
  id: number
  contract_number: string
  contract_date: string | null
  amount_base: number | string
  amount_penalty: number | string
  balance: number | string
  due_date: string | null
  is_active: boolean
  contragent_name: string
  contragent_inn: string
  contragent_kpp: string | null
  contragent_address: string | null
  contragent_status_egrul: string | null
  stage_name: string | null
  workflow_status: string | null
  lawyer_id: number | null
}

export const debtsApi = {
  list: (params?: { stage?: string; is_active?: boolean; manager_id?: number }) =>
    api.get<DebtListItem[]>('/debts', { params }),
  get: (id: number) => api.get<DebtDetail>(`/debts/${id}`),
  history: (id: number) => api.get<DebtHistoryItem[]>(`/debts/${id}/history`),
  addPayment: (debtId: number, amount: number, payment_date: string) =>
    api.post(`/debts/${debtId}/payments`, { amount, payment_date }),
  choe: (debtId: number, body: { p_coefficient: number; duty_cost: number; lawyer_hours: number; lawyer_rate?: number }) =>
    api.post<{ choe_value: string; recommended_action: string; fin_calculation_id: number }>(`/debts/${debtId}/choe`, body),
}

export const syncApi = {
  syncDebts: (items?: unknown[]) =>
    api.post<{ imported: number; debt_id?: number; message?: string }>('/sync/debts', items ? { items } : {}),
}

export const workflowApi = {
  moveStage: (debtId: number, new_stage_name: string, comment: string, lawyer_id?: number | null) =>
    api.patch(`/workflow/${debtId}/stage`, {
      new_stage_name,
      comment,
      lawyer_id: lawyer_id !== undefined ? lawyer_id : null,
    }),
  suspend: (debtId: number, comment?: string) =>
    api.patch(`/workflow/${debtId}/suspend`, { comment: comment ?? '' }),
  assignLawyer: (debtId: number, lawyer_id: number | null) =>
    api.patch(`/workflow/${debtId}/lawyer`, { lawyer_id }),
}

export type LawyerItem = {
  id: number
  full_name: string
  role: string
}

export const usersApi = {
  lawyers: () => api.get<LawyerItem[]>('/auth/lawyers'),
}

export const documentsApi = {
  generate: (debt_id: number, document_type: string) =>
    api.post<{ document_id: number; file_url: string }>('/documents/generate', { debt_id, document_type }),
  download: async (documentId: number, filename: string) => {
    const { data } = await api.get(`/documents/download/${documentId}`, { responseType: 'blob' })
    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  },
}

export type DebtHistoryItem = {
  id: number
  action: string
  author_name: string | null
  timestamp: string
  details_json: Record<string, unknown> | null
}

export type DeadlineItem = {  id: number
  debt_id: number
  deadline_type: string
  due_date: string
  status: string
  contract_number: string
}

export const deadlinesApi = {
  upcoming: (days_ahead?: number) =>
    api.get<DeadlineItem[]>('/deadlines/upcoming', { params: { days_ahead } }),
}
