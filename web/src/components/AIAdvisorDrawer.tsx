import { useState } from 'react'
import { AlertTriangle, Bot, MapPin, Send, Sparkles, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import type { AIAdvisorResponse } from '../types/api'

interface Props {
  open: boolean
  onClose: () => void
  initialMode?: 'advisor' | 'ingredients' | 'caption'
}

export function AIAdvisorDrawer({ open, onClose, initialMode = 'advisor' }: Props) {
  const { pets } = useAuth()
  const [mode, setMode] = useState<'advisor' | 'ingredients' | 'caption'>(initialMode)
  const [selectedPetId, setSelectedPetId] = useState<string>(pets[0] ? String(pets[0].id) : '')
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AIAdvisorResponse | null>(null)
  const [error, setError] = useState('')

  if (!open) return null

  const quickPrompts: Record<string, string[]> = {
    advisor: [
      '最近换季掉毛变多，日常饮食该怎么调整？',
      '猫咪不小心啃了家里的百合花叶子怎么办？',
      '绝育后体重长得有点快，怎么科学控重？',
    ],
    ingredients: [
      '配料：鲜兔肉42%、脱水兔肉28%、木薯淀粉、鸡油、鱼油、牛磺酸、益生元',
      '帮我看看含玉米粉和肉类副产品的猫粮适合玻璃胃吗？',
    ],
    caption: [
      '周末在阳台晒太阳睡成一张猫饼，喊名字只动耳朵',
      '第一次带柯基去公园草坪追飞盘，累得舌头拖地',
    ],
  }

  const submit = async (text?: string) => {
    const q = (text ?? question).trim()
    if (!q) return
    setQuestion(q)
    setLoading(true)
    setError('')
    try {
      const res = await api.aiAdvisor({
        pet_id: selectedPetId ? Number(selectedPetId) : undefined,
        mode,
        question: q,
      })
      setResult(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 服务暂时不可用')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col bg-[#FAF8F5] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#ECE4DA] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EBF4ED] text-[#6B9E78]">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#2D2621]">AI 养宠顾问 · 档案感知</h3>
              <p className="text-xs text-[#7C7066]">自动读取所选毛孩子的品种、体重与过敏史</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-[#7C7066] hover:bg-[#FAF8F5]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Mode Switch */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F3EEE6] p-1 text-xs font-semibold">
            {[
              { id: 'advisor', label: '养宠问答顾问' },
              { id: 'ingredients', label: '配料表解析' },
              { id: 'caption', label: 'AI 帮写文案' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id as typeof mode)}
                className={`rounded-xl py-2 transition ${
                  mode === m.id ? 'bg-white text-[#D97222] shadow-xs' : 'text-[#7C7066]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Pet Context Injector */}
          <div className="rounded-2xl border border-[#ECE4DA] bg-white p-3.5">
            <label className="mb-1.5 block text-xs font-semibold text-[#7C7066]">
              关联宠物档案（注入 AI 上下文）
            </label>
            <select
              value={selectedPetId}
              onChange={(e) => setSelectedPetId(e.target.value)}
              className="w-full rounded-xl border border-[#ECE4DA] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#6B9E78]"
            >
              <option value="">不指定具体宠物（通用模式）</option>
              {pets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}（{p.breed || p.species} · {p.weight_kg}kg）
                </option>
              ))}
            </select>
            {pets.length === 0 && (
              <p className="mt-1.5 text-[11px] text-[#7C7066]">
                登录后创建或使用演示账号即可自动注入自家宠物档案。
              </p>
            )}
          </div>

          {/* Quick Prompts */}
          <div>
            <p className="mb-2 text-xs font-medium text-[#7C7066]">快捷体验示例：</p>
            <div className="flex flex-wrap gap-2">
              {quickPrompts[mode].map((p) => (
                <button
                  key={p}
                  onClick={() => submit(p)}
                  className="rounded-xl border border-[#ECE4DA] bg-white px-3 py-1.5 text-left text-xs text-[#2D2621] transition hover:border-[#F28C38] hover:text-[#D97222]"
                >
                  <Sparkles className="mr-1 inline h-3 w-3 text-[#F28C38]" />
                  {p}
                </button>
              ))}
            </div>
          </div>

          {error && <div className="rounded-2xl bg-[#FDF0F0] p-3 text-xs text-[#E85D5D]">{error}</div>}

          {result && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#EBF4ED] px-3.5 py-2 text-xs text-[#467A55]">
                <strong>已注入档案上下文：</strong>
                {result.injected_context}
              </div>

              {result.emergency_alert && (
                <div className="rounded-2xl border border-[#E85D5D]/30 bg-[#FDF0F0] p-4">
                  <div className="mb-2 flex items-center gap-2 font-bold text-[#E85D5D]">
                    <AlertTriangle className="h-5 w-5" />
                    触发高危急症红线预警（{result.matched_keywords.join('、')}）
                  </div>
                  <p className="mb-3 text-xs text-[#7A2E2E]">
                    请立即联系附近 24 小时宠物医院，切勿延误黄金救治时间：
                  </p>
                  <div className="space-y-2">
                    {result.hospitals.map((h) => (
                      <div key={h.id} className="rounded-xl bg-white p-3 text-xs shadow-xs">
                        <div className="flex items-center justify-between font-semibold text-[#2D2621]">
                          <span>
                            <MapPin className="mr-1 inline h-3.5 w-3.5 text-[#E85D5D]" />
                            {h.name}
                          </span>
                          <span className="rounded-full bg-[#FDF0F0] px-2 py-0.5 text-[11px] text-[#E85D5D]">
                            {h.open_hours}
                          </span>
                        </div>
                        <p className="mt-1 text-[#7C7066]">{h.address}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="whitespace-pre-wrap rounded-2xl border border-[#ECE4DA] bg-white p-4 text-sm leading-relaxed text-[#2D2621] shadow-xs">
                {result.answer}
              </div>

              <p className="text-[11px] text-[#7C7066]">⚕ {result.disclaimer}</p>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="border-t border-[#ECE4DA] bg-white p-4"
        >
          <div className="flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                mode === 'ingredients'
                  ? '粘贴宠粮配料表文字，AI 帮你拆解成分...'
                  : mode === 'caption'
                    ? '简单描述照片画面，AI 帮你写萌宠文案...'
                    : '输入养宠问题（试试包含“百合”触发急诊预警）...'
              }
              className="flex-1 rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none focus:border-[#F28C38]"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="flex items-center gap-1.5 rounded-2xl bg-[#F28C38] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#D97222] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {loading ? '思考中' : '发送'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
