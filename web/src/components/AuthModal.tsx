import { useState } from 'react'
import { PawPrint, Sparkles, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

interface Props {
  open: boolean
  onClose: () => void
}

export function AuthModal({ open, onClose }: Props) {
  const { login, register, loginDemo } = useAuth()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [city, setCity] = useState('上海')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (tab === 'login') {
        await login(email, password)
      } else {
        await register(email, password, nickname, city)
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemo = async () => {
    setError('')
    setSubmitting(true)
    try {
      await loginDemo()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '演示登录失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 rounded-full p-2 text-[#7C7066] hover:bg-[#FAF8F5]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF1E2] text-[#F28C38]">
            <PawPrint className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#2D2621]">欢迎来到毛孩子星球</h2>
            <p className="text-xs text-[#7C7066]">人挂多宠 · 云吸宠与科学养宠一站式社区</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDemo}
          disabled={submitting}
          className="mb-5 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#F28C38]/30 bg-[#FFF6EC] px-4 py-3 text-sm font-semibold text-[#D97222] transition hover:bg-[#FFEBD6]"
        >
          <Sparkles className="h-4 w-4" />
          一键体验演示账号（林小橘和布丁 · 含 2 只宠物档案）
        </button>

        <div className="mb-4 grid grid-cols-2 rounded-2xl bg-[#FAF8F5] p-1 text-sm font-medium">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`rounded-xl py-2 transition ${
              tab === 'login' ? 'bg-white text-[#2D2621] shadow-xs' : 'text-[#7C7066]'
            }`}
          >
            邮箱登录
          </button>
          <button
            type="button"
            onClick={() => setTab('register')}
            className={`rounded-xl py-2 transition ${
              tab === 'register' ? 'bg-white text-[#2D2621] shadow-xs' : 'text-[#7C7066]'
            }`}
          >
            注册新居民
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {tab === 'register' && (
            <div className="grid grid-cols-3 gap-2.5">
              <input
                required
                placeholder="你的昵称"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="col-span-2 rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none focus:border-[#F28C38]"
              />
              <input
                placeholder="常驻城市"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none focus:border-[#F28C38]"
              />
            </div>
          )}

          <input
            type="email"
            required
            placeholder="邮箱地址（如 demo@pawplanet.cn）"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none focus:border-[#F28C38]"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="登录密码（至少 6 位）"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none focus:border-[#F28C38]"
          />

          {error && <p className="rounded-xl bg-[#FDF0F0] px-3 py-2 text-xs text-[#E85D5D]">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-[#F28C38] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D97222] disabled:opacity-60"
          >
            {submitting ? '处理中...' : tab === 'login' ? '登 录' : '注册并进入星球'}
          </button>
        </form>
      </div>
    </div>
  )
}
