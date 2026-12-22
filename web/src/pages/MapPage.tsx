import { useEffect, useState } from 'react'
import { Clock, MapPin, Plus, Star, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import type { MapPoi } from '../types/api'

interface Props {
  onRequireAuth: () => void
}

const CAT_META: Record<string, { label: string; color: string; dot: string }> = {
  park: { label: '宠物公园/草坪', color: 'bg-[#EBF4ED] text-[#467A55]', dot: '#6B9E78' },
  restaurant: { label: '友好餐厅/咖啡', color: 'bg-[#FFF3E3] text-[#D97222]', dot: '#F28C38' },
  hospital: { label: '宠物医院/急诊', color: 'bg-[#FDF0F0] text-[#E85D5D]', dot: '#E85D5D' },
  grooming: { label: '洗护/寄养', color: 'bg-[#EEF1FA] text-[#4C64A8]', dot: '#5B76C4' },
}

export function MapPage({ onRequireAuth }: Props) {
  const { user } = useAuth()
  const [category, setCategory] = useState('all')
  const [city, setCity] = useState('全部城市')
  const [pois, setPois] = useState<MapPoi[]>([])
  const [selected, setSelected] = useState<MapPoi | null>(null)
  const [showAdd, setShowAdd] = useState(false)

  // Add form state
  const [name, setName] = useState('')
  const [newCat, setNewCat] = useState<'park' | 'restaurant' | 'hospital' | 'grooming'>('restaurant')
  const [newCity, setNewCity] = useState('上海')
  const [address, setAddress] = useState('')
  const [rulesRaw, setRulesRaw] = useState('大型犬可进,提供宠物水碗')
  const [openHours, setOpenHours] = useState('10:00 - 21:00')
  const [description, setDescription] = useState('')

  const loadPois = () => {
    api
      .listPois({
        category: category === 'all' ? undefined : category,
        city: city === '全部城市' ? undefined : city,
      })
      .then((list) => {
        setPois(list)
        if (list.length > 0) setSelected(list[0])
      })
  }

  useEffect(() => {
    loadPois()
  }, [category, city])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    await api.createPoi({
      name,
      category: newCat,
      city: newCity,
      address,
      lat: newCity === '杭州' ? 30.25 + Math.random() * 0.04 : 31.18 + Math.random() * 0.05,
      lng: newCity === '杭州' ? 120.12 + Math.random() * 0.04 : 121.43 + Math.random() * 0.05,
      pet_rules: rulesRaw.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
      open_hours: openHours,
      description,
    })
    setShowAdd(false)
    setName('')
    setAddress('')
    setDescription('')
    loadPois()
  }

  // Normalize coordinates onto interactive radar board
  const minLat = Math.min(...pois.map((p) => p.lat || 31.18), 30.2)
  const maxLat = Math.max(...pois.map((p) => p.lat || 31.22), 31.25)
  const minLng = Math.min(...pois.map((p) => p.lng || 121.4), 120.1)
  const maxLng = Math.max(...pois.map((p) => p.lng || 121.48), 121.5)

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 rounded-3xl border border-[#EFE8DF] bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-[#2D2621]">LBS 宠物友好地图（GCJ-02 共创版）</h1>
          <p className="mt-1 text-xs text-[#7C7066]">
            数据已按国内 Web & 微信小程序通用 GCJ-02 坐标系建库，支持筛选餐厅、公园、24h 医院并共创上报。
          </p>
        </div>
        <button
          onClick={() => (user ? setShowAdd(true) : onRequireAuth())}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-[#6B9E78] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#578663]"
        >
          <Plus className="h-4 w-4" />
          共创上报友好地点
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: '全部地点' },
            { id: 'park', label: '🌿 宠物公园' },
            { id: 'restaurant', label: '☕ 友好餐厅' },
            { id: 'hospital', label: '🏥 宠物医院' },
            { id: 'grooming', label: '🛁 洗护寄养' },
          ].map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === c.id ? 'bg-[#2D2621] text-white' : 'bg-white text-[#5D534A] shadow-xs'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="rounded-2xl border border-[#ECE4DA] bg-white px-3.5 py-1.5 text-xs font-semibold outline-none"
        >
          <option value="全部城市">全部城市</option>
          <option value="上海">上海</option>
          <option value="杭州">杭州</option>
        </select>
      </div>

      {/* Split Map Canvas + POI Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Interactive Coordinate Radar Map */}
        <div className="lg:col-span-7">
          <div className="relative h-[400px] overflow-hidden rounded-3xl border border-[#DCE8DF] bg-gradient-to-br from-[#EAF5ED] via-[#F7F6EE] to-[#FFF2E3] p-4 shadow-xs">
            {/* Subtle Grid Lines */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-35">
              <defs>
                <pattern id="mapgrid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#9FC1A8" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#mapgrid)" />
            </svg>

            <div className="relative z-10 inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#467A55] shadow-xs">
              <MapPin className="h-3.5 w-3.5" />
              实时坐标预览（共 {pois.length} 个友好标点 · 可无缝接入高德/腾讯地图 Key）
            </div>

            {pois.map((poi, idx) => {
              const x = maxLng === minLng ? 50 : 14 + ((poi.lng - minLng) / (maxLng - minLng)) * 72
              const y = maxLat === minLat ? 50 : 80 - ((poi.lat - minLat) / (maxLat - minLat)) * 60
              const isSelected = selected?.id === poi.id
              const meta = CAT_META[poi.category] || CAT_META.park
              return (
                <button
                  key={poi.id}
                  onClick={() => setSelected(poi)}
                  style={{ left: `${Math.min(86, Math.max(12, x || 20 + idx * 18))}%`, top: `${Math.min(82, Math.max(18, y || 25 + idx * 14))}%` }}
                  className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 transition duration-200 ${
                    isSelected ? 'z-20 scale-110' : 'hover:scale-105'
                  }`}
                >
                  <div
                    className={`flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-bold shadow-md ${
                      isSelected ? 'border-[#2D2621] bg-[#2D2621] text-white' : 'border-white bg-white text-[#2D2621]'
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: meta.dot }} />
                    <span className="max-w-[120px] truncate">{poi.name}</span>
                  </div>
                </button>
              )
            })}

            {selected && (
              <div className="absolute right-4 bottom-4 left-4 z-20 rounded-2xl border border-[#ECE4DA] bg-white/95 p-3.5 shadow-lg backdrop-blur-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#2D2621]">{selected.name}</div>
                    <div className="mt-0.5 text-xs text-[#7C7066]">{selected.address}</div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3E3] px-2.5 py-0.5 text-xs font-bold text-[#F28C38]">
                    <Star className="h-3 w-3 fill-[#F28C38]" /> {selected.rating.toFixed(1)}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selected.pet_rules?.map((r) => (
                    <span key={r} className="rounded-full bg-[#EBF4ED] px-2 py-0.5 text-[11px] font-medium text-[#467A55]">
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right POI List */}
        <div className="space-y-3 lg:col-span-5">
          {pois.map((poi) => {
            const meta = CAT_META[poi.category] || CAT_META.park
            const active = selected?.id === poi.id
            return (
              <div
                key={poi.id}
                onClick={() => setSelected(poi)}
                className={`cursor-pointer rounded-3xl border bg-white p-4 transition ${
                  active ? 'border-[#F28C38] shadow-md' : 'border-[#EFE8DF] shadow-xs hover:border-[#F28C38]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.color}`}>
                      {meta.label}
                    </span>
                    <h3 className="mt-1.5 text-sm font-bold text-[#2D2621]">{poi.name}</h3>
                  </div>
                  <span className="text-xs font-extrabold text-[#F28C38]">★ {poi.rating.toFixed(1)}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6E6258]">{poi.description}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-[#7C7066]">
                  <span>
                    <MapPin className="mr-0.5 inline h-3 w-3" /> {poi.city} · {poi.address}
                  </span>
                  {poi.open_hours && (
                    <span>
                      <Clock className="mr-0.5 inline h-3 w-3" /> {poi.open_hours}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Add POI Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#2D2621]">上报新的宠物友好地点</h2>
              <button onClick={() => setShowAdd(false)} className="rounded-full p-1.5 hover:bg-[#FAF8F5]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                required
                placeholder="地点名称（如：梧桐树下宠物咖啡馆）"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value as typeof newCat)}
                  className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none"
                >
                  <option value="restaurant">友好餐厅/咖啡</option>
                  <option value="park">宠物公园/草坪</option>
                  <option value="hospital">宠物医院</option>
                  <option value="grooming">洗护/寄养</option>
                </select>
                <input
                  required
                  placeholder="城市（如 上海）"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <input
                required
                placeholder="详细地址"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none"
              />
              <input
                placeholder="营业时间（如 09:00 - 21:00）"
                value={openHours}
                onChange={(e) => setOpenHours(e.target.value)}
                className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none"
              />
              <input
                placeholder="友好规则标签（逗号分隔）"
                value={rulesRaw}
                onChange={(e) => setRulesRaw(e.target.value)}
                className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none"
              />
              <textarea
                rows={3}
                placeholder="简要描述带宠体验..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-2xl bg-[#6B9E78] py-2.5 text-sm font-semibold text-white hover:bg-[#578663]"
              >
                确认提交到友好地图
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
