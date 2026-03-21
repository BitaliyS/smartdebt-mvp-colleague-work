import { useState } from 'react'
import { syncApi } from '../api/client'

export function UploadPage() {
  const [result, setResult] = useState<{ imported: number; message?: string } | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSync = async () => {
    setLoading(true)
    setResult(null)
    try {
      const { data } = await syncApi.syncDebts()
      setResult({ imported: data.imported, message: data.message })
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setResult({ imported: 0, message: Array.isArray(msg) ? msg.join(', ') : (msg as string) || 'Ошибка' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 overflow-auto">
      <div className="max-w-[560px]">
        <div className="bg-white border border-sidebar-border rounded-xl p-5 mb-4">
          <div className="text-[13px] font-medium mb-3.5 pb-2.5 border-b border-black/08">
            Загрузка реестра из 1С
          </div>
          <div
            role="button"
            tabIndex={0}
            onClick={handleSync}
            onKeyDown={(e) => e.key === 'Enter' && handleSync()}
            className="border-2 border-dashed border-black/20 rounded-xl py-10 text-center cursor-pointer transition-all hover:border-primary hover:bg-primary-tint"
          >
            <div className="text-3xl mb-3 opacity-50">📥</div>
            <div className="text-sm font-medium mb-1">
              {loading ? 'Синхронизация…' : 'Нажмите для синхронизации (mock 1С)'}
            </div>
            <div className="text-xs text-[#aaa]">Данные подтянутся из API</div>
          </div>
          {result && (
            <div className="mt-3.5 py-3.5 px-3.5 bg-card-bg rounded-lg text-[13px]">
              <div className="font-medium text-success mb-1">
                {result.imported > 0 ? `✓ Импортировано: ${result.imported}` : result.message ? 'Инфо' : '✓ Готово'}
              </div>
              <div className="text-[#666]">{result.message || `Долгов добавлено: ${result.imported}`}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
