import { NavLink, Outlet } from 'react-router-dom'
import {
  Bot,
  Compass,
  HeartHandshake,
  LogOut,
  MapPin,
  MessageSquareHeart,
  PawPrint,
  Plus,
  Search,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

interface Props {
  searchQuery: string
  onSearchChange: (q: string) => void
  onOpenAuth: () => void
  onOpenCompose: () => void
  onOpenAI: () => void
}

const NAV_ITEMS = [
  { to: '/', label: '发现广场', icon: Compass, end: true },
  { to: '/qa', label: '问答测评', icon: MessageSquareHeart },
  { to: '/map', label: '友好地图', icon: MapPin },
  { to: '/help', label: '公益互助', icon: HeartHandshake },
  { to: '/pets', label: '多宠档案', icon: PawPrint },
]

export function Layout({
  searchQuery,
  onSearchChange,
  onOpenAuth,
  onOpenCompose,
  onOpenAI,
}: Props) {
  const { user, pets, logout } = useAuth()

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-20 md:pb-8">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[#EFE8DF] bg-[#FAF8F5]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 md:px-6">
          <NavLink to="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F28C38] to-[#F7B267] text-white shadow-sm">
              <PawPrint className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="text-base font-extrabold tracking-tight text-[#2D2621]">毛孩子星球</div>
              <div className="hidden text-[10px] font-medium text-[#7C7066] sm:block">
                PAW PLANET · 治愈系宠物社区
              </div>
            </div>
          </NavLink>

          {/* Search bar */}
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B8E82]" />
            <input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="搜萌宠日常、猫粮测评、友好公园..."
              className="w-full rounded-full border border-[#ECE4DA] bg-white py-2 pr-4 pl-10 text-sm outline-none transition focus:border-[#F28C38] focus:ring-2 focus:ring-[#F28C38]/15"
            />
          </div>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={onOpenAI}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#6B9E78]/35 bg-[#EBF4ED] px-3.5 py-2 text-xs font-semibold text-[#467A55] transition hover:bg-[#DCECE0]"
            >
              <Bot className="h-4 w-4" />
              <span className="hidden sm:inline">AI 顾问</span>
            </button>

            <button
              onClick={() => (user ? onOpenCompose() : onOpenAuth())}
              className="hidden items-center gap-1.5 rounded-full bg-[#F28C38] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#D97222] md:inline-flex"
            >
              <Plus className="h-4 w-4" />
              发布内容
            </button>

            {user ? (
              <div className="flex items-center gap-2 rounded-full border border-[#ECE4DA] bg-white py-1 pr-2.5 pl-1.5">
                <img
                  src={user.avatar || '/illustrations/avatar-lin.svg'}
                  alt={user.nickname}
                  className="h-7 w-7 rounded-full object-cover"
                />
                <div className="hidden text-left leading-tight lg:block">
                  <div className="max-w-[96px] truncate text-xs font-bold text-[#2D2621]">
                    {user.nickname}
                  </div>
                  <div className="text-[10px] text-[#7C7066]">
                    {pets.length > 0 ? `${pets.length} 只毛孩子` : '云吸宠中'}
                  </div>
                </div>
                <button
                  onClick={logout}
                  title="退出登录"
                  className="rounded-full p-1 text-[#9B8E82] hover:bg-[#FAF8F5] hover:text-[#E85D5D]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="rounded-full bg-[#2D2621] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#463C35]"
              >
                登录 / 演示
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <div className="mx-auto flex max-w-7xl gap-6 px-4 pt-5 md:px-6">
        {/* Desktop Left Navigation */}
        <aside className="hidden w-52 shrink-0 md:block">
          <div className="sticky top-20 space-y-4">
            <nav className="space-y-1 rounded-3xl border border-[#EFE8DF] bg-white p-2.5 shadow-xs">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#FFF3E6] text-[#D97222]'
                        : 'text-[#5D534A] hover:bg-[#FAF8F5] hover:text-[#2D2621]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
            </nav>

            {/* Quick My Pets Card */}
            <div className="rounded-3xl border border-[#EFE8DF] bg-white p-4 shadow-xs">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-bold text-[#2D2621]">我的毛孩子</span>
                <NavLink to="/pets" className="text-[11px] font-semibold text-[#F28C38] hover:underline">
                  管理 →
                </NavLink>
              </div>
              {user && pets.length > 0 ? (
                <div className="space-y-2">
                  {pets.map((p) => (
                    <NavLink
                      key={p.id}
                      to="/pets"
                      className="flex items-center gap-2.5 rounded-2xl bg-[#FAF8F5] p-2 transition hover:bg-[#FFF4E8]"
                    >
                      <img src={p.avatar} alt={p.name} className="h-8 w-8 rounded-full" />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#2D2621]">{p.name}</div>
                        <div className="truncate text-[10px] text-[#7C7066]">
                          {p.breed} · {p.weight_kg}kg
                        </div>
                      </div>
                    </NavLink>
                  ))}
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-[#7C7066]">
                  {user
                    ? '当前为「云吸宠」身份，随时可在多宠档案添加你的第一只毛孩子。'
                    : '点击右上角一键登录演示账号，立即体验多宠档案、发帖联动与 AI 顾问。'}
                </p>
              )}
            </div>
          </div>
        </aside>

        {/* Active Page */}
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom 5-Tab Navigation (Mini-program / App ready ergonomics) */}
      <nav className="fixed right-0 bottom-0 left-0 z-30 flex items-center justify-around border-t border-[#EFE8DF] bg-white/95 px-2 py-2 backdrop-blur-md md:hidden">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[10px] font-semibold ${
              isActive ? 'text-[#F28C38]' : 'text-[#7C7066]'
            }`
          }
        >
          <Compass className="h-5 w-5" />
          发现
        </NavLink>
        <NavLink
          to="/map"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[10px] font-semibold ${
              isActive ? 'text-[#F28C38]' : 'text-[#7C7066]'
            }`
          }
        >
          <MapPin className="h-5 w-5" />
          地图
        </NavLink>
        <button
          onClick={() => (user ? onOpenCompose() : onOpenAuth())}
          className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#F28C38] text-white shadow-lg"
        >
          <Plus className="h-6 w-6" />
        </button>
        <NavLink
          to="/help"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[10px] font-semibold ${
              isActive ? 'text-[#F28C38]' : 'text-[#7C7066]'
            }`
          }
        >
          <HeartHandshake className="h-5 w-5" />
          互助
        </NavLink>
        <NavLink
          to="/pets"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[10px] font-semibold ${
              isActive ? 'text-[#F28C38]' : 'text-[#7C7066]'
            }`
          }
        >
          <PawPrint className="h-5 w-5" />
          档案
        </NavLink>
      </nav>
    </div>
  )
}
