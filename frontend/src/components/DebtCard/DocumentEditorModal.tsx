import { useEffect, useRef, useState } from 'react'
import type { DebtDetail } from '../../api/client'

export type DocType = 'claim' | 'lawsuit' | 'exec'

// ── Опись вложения ──────────────────────────────────────────────────────────
const INV: Record<DocType, { n: number; name: string; pages: string; auto?: boolean }[]> = {
  claim: [
    { n: 1, name: 'Копия договора', pages: '2 листа' },
    { n: 2, name: 'Акт выполненных работ', pages: '1 лист' },
    { n: 3, name: 'Выписка из ЕГРЮЛ должника', pages: '3 листа' },
    { n: 4, name: 'Расчёт суммы долга и неустойки', pages: '1 лист' },
    { n: 5, name: 'Почтовая опись вложения', pages: 'авто', auto: true },
  ],
  lawsuit: [
    { n: 1, name: 'Копия претензии с квитанцией', pages: '3 листа' },
    { n: 2, name: 'Копия договора', pages: '2 листа' },
    { n: 3, name: 'Акт выполненных работ', pages: '1 лист' },
    { n: 4, name: 'Расчёт суммы иска', pages: '1 лист' },
    { n: 5, name: 'Выписка ЕГРЮЛ истца', pages: '3 листа' },
    { n: 6, name: 'Выписка ЕГРЮЛ ответчика', pages: '3 листа' },
    { n: 7, name: 'Документ об оплате госпошлины', pages: '1 лист' },
    { n: 8, name: 'Опись вложения', pages: 'авто', auto: true },
  ],
  exec: [
    { n: 1, name: 'Оригинал исполнительного листа', pages: '1 лист' },
    { n: 2, name: 'Копия решения суда', pages: '5 листов' },
    { n: 3, name: 'Реквизиты для перечисления', pages: '1 лист' },
    { n: 4, name: 'Опись вложения', pages: 'авто', auto: true },
  ],
}

const DOC_TITLES: Record<DocType, string> = {
  claim:   'Редактор претензии',
  lawsuit: 'Редактор искового заявления',
  exec:    'Редактор заявления о возбуждении ИП',
}

// ── Форматирование ──────────────────────────────────────────────────────────
function fmt(n: number | string | null | undefined): string {
  if (n == null) return '0 ₽'
  const v = typeof n === 'string' ? parseFloat(n) : n
  return isNaN(v) ? '0 ₽' : new Intl.NumberFormat('ru-RU').format(Math.round(v)) + ' ₽'
}
function fmtDate(s: string | null | undefined): string {
  if (!s) return '—'
  return new Date(s).toLocaleDateString('ru-RU')
}

// ── Генерация шаблонов ───────────────────────────────────────────────────────
function buildTemplate(type: DocType, debt: DebtDetail, opts: { caseNumber?: string; execList?: string }): string {
  const name    = debt.contragent_name
  const addr    = debt.contragent_address ?? '—'
  const inn     = debt.contragent_inn
  const cn      = debt.contract_number
  const cd      = fmtDate(debt.contract_date)
  const base    = fmt(debt.amount_base)
  const penalty = fmt(debt.amount_penalty)
  const bal     = fmt(debt.balance)
  const penNum  = parseFloat(String(debt.amount_penalty)) || 0
  const balNum  = parseFloat(String(debt.balance)) || 0
  const total   = fmt(penNum + balNum)
  const hl      = (s: string) => `<span style="background:#FFF9C4;border-radius:2px;padding:0 2px">${s}</span>`

  if (type === 'claim') {
    return `
<div style="text-align:right;margin-bottom:18px;font-size:11px;line-height:1.7;color:#444">
  Генеральному директору<br>${name}<br>ИНН ${inn}<br>${addr}<br><br>
  От: ООО «ВашаКомпания»
</div>
<h3 style="font-size:13px;font-weight:600;text-align:center;margin-bottom:14px">П Р Е Т Е Н З И Я</h3>
<p>Между ООО «ВашаКомпания» и <strong>${name}</strong> заключён Договор <strong>${cn} от ${cd}</strong> на сумму ${hl(base)}.</p>
<p>Кредитор надлежащим образом исполнил принятые на себя обязательства. Оплата по договору не произведена. Сумма основного долга составляет ${hl(bal)}.</p>
<p>За ненадлежащее исполнение обязательств начислена неустойка по ставке 0,2% в день: ${hl(penalty)}.</p>
<p>На основании статей 309, 310, 330, 395 Гражданского кодекса Российской Федерации <strong>требуем</strong> в течение <strong>30 (тридцати) календарных дней</strong> с момента получения настоящей претензии погасить:</p>
<p style="margin-left:16px">— основной долг: <strong>${bal}</strong><br>— неустойка: <strong>${penalty}</strong><br>— <strong>Итого: ${total}</strong></p>
<p>В случае неудовлетворения настоящей претензии в указанный срок ООО «ВашаКомпания» оставляет за собой право обратиться с исковым заявлением в Арбитражный суд г. Москвы.</p>
<p style="margin-top:28px">_________________________ / Генеральный директор ООО «ВашаКомпания»</p>
<p style="font-size:10px;color:#aaa">«____» ____________ 2026 г.</p>`
  }

  if (type === 'lawsuit') {
    const num = opts.caseNumber ? `Дело № ${opts.caseNumber}` : ''
    return `
<h3 style="font-size:13px;font-weight:600;text-align:center;margin-bottom:14px">ИСКОВОЕ ЗАЯВЛЕНИЕ${num ? `<br><span style="font-size:11px;font-weight:400;color:#555">${num}</span>` : ''}</h3>
<p style="text-align:center;font-size:11px;color:#555;margin-bottom:14px">В Арбитражный суд г. Москвы</p>
<p><strong>Истец:</strong> ООО «ВашаКомпания», ИНН 7702345678, г. Москва<br>
<strong>Ответчик:</strong> ${name}, ИНН ${inn}, ${addr}</p>
<p style="font-size:12px;font-weight:600;text-align:center;margin:14px 0 10px">о взыскании задолженности по Договору ${cn} от ${cd}</p>
<p><strong>1. Фактические обстоятельства.</strong> В соответствии с Договором ${cn} от ${cd} ООО «ВашаКомпания» (далее — Истец) надлежащим образом исполнило принятые обязательства. Ответчик оплату не произвёл.</p>
<p><strong>2. Досудебный порядок.</strong> Истцом направлена претензия, которая оставлена без удовлетворения. Претензионный порядок соблюдён.</p>
<p><strong>3. Правовое основание:</strong> ст. 309, 310, 330 ГК РФ.</p>
<p><strong>4. Исковые требования:</strong></p>
<p style="margin-left:16px">1) взыскать сумму основного долга: ${hl(bal)}<br>
2) взыскать неустойку: ${hl(penalty)}<br>
<strong>Итого: ${total}</strong></p>
<p style="margin-top:28px">_________________________ / Генеральный директор ООО «ВашаКомпания»</p>
<p style="font-size:10px;color:#aaa">«____» ____________ 2026 г.</p>`
  }

  // exec
  const il = opts.execList ?? '№ —'
  return `
<h3 style="font-size:13px;font-weight:600;text-align:center;margin-bottom:14px">ЗАЯВЛЕНИЕ<br>о возбуждении исполнительного производства</h3>
<p style="text-align:center;font-size:11px;color:#555;margin-bottom:14px">В УФССП России по г. Москве</p>
<p><strong>Взыскатель:</strong> ООО «ВашаКомпания», ИНН 7702345678<br>
<strong>Должник:</strong> ${name}, ИНН ${inn}, ${addr}</p>
<p>Прошу принять к принудительному исполнению исполнительный лист <strong>${hl(il)}</strong> о взыскании с должника ${hl(total)} в пользу Взыскателя.</p>
<p><strong>Реквизиты для перечисления денежных средств:</strong><br>
ООО «ВашаКомпания», р/с 40702810000000001234, АО «Банк», БИК 044525000, к/с 30101810000000000000</p>
<p>Прошу арестовать счета должника и обратить взыскание на имущество при отсутствии денежных средств.</p>
<p style="margin-top:28px">_________________________ / Генеральный директор ООО «ВашаКомпания»</p>
<p style="font-size:10px;color:#aaa">«____» ____________ 2026 г.</p>`
}

// ── Компонент ────────────────────────────────────────────────────────────────
type Props = {
  open: boolean
  onClose: () => void
  docType: DocType
  debt: DebtDetail
  caseNumber?: string
  execList?: string
}

export function DocumentEditorModal({ open, onClose, docType, debt, caseNumber, execList }: Props) {
  const paperRef = useRef<HTMLDivElement>(null)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Populate editor when modal opens / type changes
  useEffect(() => {
    if (open && paperRef.current) {
      paperRef.current.innerHTML = buildTemplate(docType, debt, { caseNumber, execList })
    }
  }, [open, docType]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleInput() {
    setSaveStatus('saving')
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setSaveStatus('saved'), 1200)
  }

  function handleAI() {
    const sel = window.getSelection()
    if (!sel || !sel.toString().trim()) { alert('Выделите фрагмент текста для уточнения'); return }
    document.execCommand('insertText', false, `[AI] ${sel.toString()} (юридически уточнено)`)
  }

  function handlePDF() {
    alert('✓ PDF с описью вложения сгенерирован и готов к скачиванию.')
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 bg-black/40 z-[200] flex items-center justify-center" onClick={onClose}>
      <div
        className="bg-white rounded-xl flex flex-col border border-black/15 shadow-xl overflow-hidden"
        style={{ width: 860, maxWidth: '97vw', height: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-black/08 bg-white flex-shrink-0">
          <div>
            <div className="text-[13px] font-semibold">{DOC_TITLES[docType]}</div>
            <div className="text-[10px] text-[#aaa] mt-0.5">{debt.contragent_name}</div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-[11px] ${saveStatus === 'saved' ? 'text-success' : 'text-warning'}`}>
              {saveStatus === 'saved' ? '✓ Сохранено' : 'Сохранение…'}
            </span>
            <button
              type="button"
              onClick={handleAI}
              className="py-1 px-2.5 rounded-lg text-[12px] border font-[inherit] transition-all"
              style={{ background: '#7F77DD', color: '#fff', borderColor: '#7F77DD' }}
            >
              ✦ AI
            </button>
            <button
              type="button"
              onClick={handlePDF}
              className="py-1 px-2.5 rounded-lg text-[12px] border border-warning bg-warning text-white hover:opacity-90 font-[inherit]"
            >
              ↓ PDF + Опись
            </button>
            {docType === 'lawsuit' && (
              <button
                type="button"
                onClick={() => window.open('https://my.arbitr.ru/#index', '_blank')}
                className="py-1 px-2.5 rounded-lg text-[12px] border border-success bg-success text-white hover:opacity-90 font-[inherit]"
              >
                ⚖ Подать в КАД
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="py-1 px-2.5 rounded-lg text-[12px] border border-black/20 bg-white hover:bg-card-bg font-[inherit]"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body: sidebar + editor */}
        <div className="flex flex-1 overflow-hidden min-h-0">
          {/* Inventory sidebar */}
          <div className="w-[210px] min-w-[210px] border-r border-black/08 flex flex-col bg-[#fafaf8]">
            <div className="px-3 py-2 border-b border-black/07 text-[10px] font-bold text-[#666] uppercase tracking-wide">
              Опись вложения
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {INV[docType].map((item) => (
                <div
                  key={item.n}
                  className={`flex gap-1.5 px-2 py-1.5 rounded-md mb-1 cursor-default ${item.auto ? 'bg-[#FAEEDA]' : 'bg-[#f0f0ee] hover:bg-[#e8f3e0]'}`}
                >
                  <div className={`text-[10px] font-bold mt-0.5 flex-shrink-0 min-w-[14px] ${item.auto ? 'text-warning-dark' : 'text-primary'}`}>
                    {item.n}
                  </div>
                  <div>
                    <div className={`text-[11px] leading-snug ${item.auto ? 'text-warning-dark' : 'text-[#333]'}`}>
                      {item.name}
                    </div>
                    <div className="text-[9px] text-[#aaa] mt-0.5">{item.pages}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-2 border-t border-black/07">
              <button
                type="button"
                className="w-full py-1.5 text-[12px] border border-black/20 rounded-lg bg-white hover:bg-card-bg font-[inherit] text-center"
              >
                + Добавить
              </button>
            </div>
          </div>

          {/* Editor */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Formatting toolbar */}
            <div className="px-3 py-1.5 border-b border-black/07 flex items-center gap-1.5 flex-wrap bg-white flex-shrink-0">
              {[
                { cmd: 'bold',      label: <b>Б</b> },
                { cmd: 'italic',    label: <i>К</i> },
                { cmd: 'underline', label: <u>П</u> },
              ].map(({ cmd, label }) => (
                <button
                  key={cmd}
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); document.execCommand(cmd) }}
                  className="py-1 px-2 rounded-md border border-black/15 bg-white hover:bg-card-bg text-[12px] font-[inherit]"
                >
                  {label}
                </button>
              ))}
              <div className="w-px h-4 bg-black/10 mx-1" />
              <select className="text-[11px] py-1 px-2 border border-black/15 rounded-md font-[inherit] bg-white outline-none">
                <option>Обычный</option>
                <option>Заголовок 1</option>
                <option>Заголовок 2</option>
              </select>
            </div>

            {/* Paper */}
            <div className="flex-1 overflow-y-auto px-7 py-5 bg-[#f8f8f6]">
              <div
                ref={paperRef}
                contentEditable
                suppressContentEditableWarning
                onInput={handleInput}
                style={{
                  background: '#fff',
                  border: '0.5px solid rgba(0,0,0,0.07)',
                  borderRadius: 7,
                  padding: '32px',
                  minHeight: 440,
                  maxWidth: 600,
                  margin: '0 auto',
                  fontSize: 12,
                  lineHeight: 1.75,
                  color: '#1a1a1a',
                  outline: 'none',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
