import { useState, useRef, useEffect } from 'react'
import { useRole } from '../context/RoleContext'

interface Message {
  id: number
  from: 'smirnova' | 'ivanov'
  text: string
  time: string
}

const INITIAL_MESSAGES: Message[] = [
  { id: 1, from: 'ivanov',   text: 'Елена Александровна, по делу ООО СтройГрупп — должник не отвечает на претензию уже 25 дней',           time: '10:12' },
  { id: 2, from: 'smirnova', text: 'Дмитрий, готовьте исковое заявление. Сумма долга позволяет идти в суд',                                 time: '10:18' },
  { id: 3, from: 'ivanov',   text: 'Понял, подготовлю до конца недели. ЧОЭ положительный — 2,4 млн',                                        time: '10:24' },
  { id: 4, from: 'smirnova', text: 'Хорошо. Не забудьте приложить акты сверки и договор',                                                   time: '10:30' },
  { id: 5, from: 'ivanov',   text: 'Всё готово, отправил на проверку',                                                                      time: '14:05' },
  { id: 6, from: 'smirnova', text: 'Проверила, всё верно. Подаём',                                                                          time: '14:42' },
  { id: 7, from: 'ivanov',   text: 'Исковое подано в Арбитражный суд, номер дела получим в течение 5 дней',                                  time: '15:10' },
  { id: 8, from: 'smirnova', text: 'Отлично, держите меня в курсе. Если будут вопросы от суда — сразу сообщайте',                            time: '15:15' },
]

function LawyerHeadChat() {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES)
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function handleSend() {
    const text = input.trim()
    if (!text) return
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        from: 'smirnova',
        text,
        time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      },
    ])
    setInput('')
  }

  return (
    <div className="p-6 overflow-auto h-full flex flex-col">
      <div className="bg-white border border-sidebar-border rounded-xl flex flex-col flex-1 min-h-0">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-black/08">
          <div className="w-9 h-9 rounded-full bg-primary-tint flex items-center justify-center text-primary text-sm font-medium flex-shrink-0">ИД</div>
          <div>
            <div className="text-[13px] font-medium">Иванов Дмитрий Сергеевич</div>
            <div className="text-[11px] text-success">Юрист</div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-auto px-5 py-4 space-y-3">
          {messages.map((msg) => {
            const isMine = msg.from === 'smirnova'
            return (
              <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[70%] rounded-xl px-3.5 py-2.5 ${isMine ? 'bg-primary text-white rounded-br-sm' : 'bg-[#f0f0ee] text-[#333] rounded-bl-sm'}`}>
                  <div className="text-[13px] leading-relaxed">{msg.text}</div>
                  <div className={`text-[10px] mt-1 text-right ${isMine ? 'text-white/60' : 'text-[#aaa]'}`}>{msg.time}</div>
                </div>
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="px-5 py-3.5 border-t border-black/08 flex gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Введите сообщение..."
            className="flex-1 py-2 px-3 border border-black/20 rounded-lg text-[13px] font-[inherit] outline-none"
          />
          <button
            type="button"
            onClick={handleSend}
            className="py-2 px-4 rounded-lg text-[13px] border border-primary bg-primary text-white hover:bg-primary-hover font-[inherit] flex-shrink-0"
          >
            Отправить
          </button>
        </div>
      </div>
    </div>
  )
}

function ChatStub() {
  return (
    <div className="p-6 overflow-auto h-full flex items-center justify-center">
      <div className="text-center">
        <div className="text-5xl mb-4">💬</div>
        <div className="text-[15px] text-[#aaa]">Чат будет доступен в следующей версии</div>
      </div>
    </div>
  )
}

export function ChatPage() {
  const { role } = useRole()
  return role === 'lawyer-head' ? <LawyerHeadChat /> : <ChatStub />
}
