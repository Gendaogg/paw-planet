import { useEffect, useState } from 'react'
import { CheckSquare, MapPin, Plus, ShieldCheck, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import type { HelpOrder, HelpRecord } from '../types/api'

interface Props {
  onRequireAuth: () => void
}

const TYPE_META = {
  adoption: { label: '领养与送养', badge: 'bg-[#EBF4ED] text-[#467A55]', actionLabel: '提交领养申请表', recType: 'adoption_apply' },
  lost_pet: { label: '紧急寻宠', badge: 'bg-[#FDF0F0] text-[#E85D5D]', actionLabel: '上报目击线索', recType: 'lost_clue' },
  pet_sitting: { label: '互助上门喂养', badge: 'bg-[#FFF3E3] text-[#D97222]', actionLabel: '提交上门打卡记录', recType: 'sitting_checkin' },
}

const STATUS_LABEL: Record<string, string> = {
  open: '开放申请 / 待接单',
  negotiating: '沟通确认中',
  confirmed: '已确认待服务',
  in_progress: '上门打卡进行中',
  completed: '已完成',
  closed: '已归档',
}

const DEFAULT_CHECKLIST = ['换新鲜饮用水', '按量添粮', '清理猫砂/环境', '观察精神并拍照']

export function HelpPage({ onRequireAuth }: Props) {
  const { user } = useAuth()
  const [filterType, setFilterType] = useState<'all' | 'adoption' | 'lost_pet' | 'pet_sitting'>('all')
  const [orders, setOrders] = useState<HelpOrder[]>([])
  const [activeOrder, setActiveOrder] = useState<HelpOrder | null>(null)
  const [records, setRecords] = useState<HelpRecord[]>([])
  const [recordText, setRecordText] = useState('')
  const [checkedItems, setCheckedItems] = useState<string[]>(DEFAULT_CHECKLIST.slice(0, 3))
  const [showPublish, setShowPublish] = useState(false)

  // Publish state
  const [pubType, setPubType] = useState<'adoption' | 'lost_pet' | 'pet_sitting'>('adoption')
  const [pubTitle, setPubTitle] = useState('')
  const [pubDesc, setPubDesc] = useState('')
  const [pubCity, setPubCity] = useState(user?.city || '上海')
  const [pubDistrict, setPubDistrict] = useState('徐汇区')

  const loadOrders = () => {
    api
      .listHelpOrders({ order_type: filterType === 'all' ? undefined : filterType })
      .then(setOrders)
  }

  useEffect(() => {
    loadOrders()
  }, [filterType])

  const openOrderDetail = async (order: HelpOrder) => {
    setActiveOrder(order)
    const list = await api.listHelpRecords(order.id)
    setRecords(list)
  }

  const submitRecord = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeOrder) return
    if (!user) return onRequireAuth()
    const meta = TYPE_META[activeOrder.order_type]
    const created = await api.createHelpRecord(activeOrder.id, {
      record_type: meta.recType,
      content: recordText,
      checklist: activeOrder.order_type === 'pet_sitting' ? checkedItems : [],
    })
    setRecords((prev) => [created, ...prev])
    setRecordText('')
    loadOrders()
  }

  const advanceStatus = async (order: HelpOrder, nextStatus: string) => {
    const updated = await api.updateHelpStatus(order.id, nextStatus)
    setActiveOrder({ ...order, status: updated.status })
    loadOrders()
  }

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault()
    await api.createHelpOrder({
      order_type: pubType,
      title: pubTitle,
      description: pubDesc,
      city: pubCity,
      district: pubDistrict,
      extra: {},
    })
    setShowPublish(false)
    setPubTitle('')
    setPubDesc('')
    loadOrders()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 rounded-3xl border border-[#F3E2D2] bg-gradient-to-r from-[#FFF5EC] to-[#FDF1F1] p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-[#2D2621]">公益与邻里互助中心</h1>
          <p className="mt-1 text-xs text-[#6E6258] sm:text-sm">
            默认脱敏隐藏手机号，采用「结构化申请表 + 寻宠线索上报 + 上门打卡状态机」建立轻量社区信任闭环。
          </p>
        </div>
        <button
          onClick={() => (user ? setShowPublish(true) : onRequireAuth())}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-[#F28C38] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#D97222]"
        >
          <Plus className="h-4 w-4" />
          发布领养 / 寻宠 / 互助
        </button>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: '全部公益与互助' },
          { id: 'adoption', label: '🏡 领养代替购买' },
          { id: 'lost_pet', label: '🚨 同城紧急寻宠' },
          { id: 'pet_sitting', label: '🤝 邻里互助上门喂养' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setFilterType(t.id as typeof filterType)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              filterType === t.id ? 'bg-[#2D2621] text-white' : 'bg-white text-[#5D534A] shadow-xs'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Order Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {orders.map((order) => {
          const meta = TYPE_META[order.order_type]
          return (
            <div
              key={order.id}
              onClick={() => openOrderDetail(order)}
              className="flex cursor-pointer flex-col justify-between rounded-3xl border border-[#EFE8DF] bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#F28C38]/50 hover:shadow-md"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${meta.badge}`}>
                    {meta.label}
                  </span>
                  <span className="rounded-full bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-semibold text-[#5D534A]">
                    状态：{STATUS_LABEL[order.status] || order.status}
                  </span>
                </div>

                <h3 className="text-base font-bold leading-snug text-[#2D2621]">{order.title}</h3>
                <p className="line-clamp-3 text-xs leading-relaxed text-[#6E6258]">{order.description}</p>

                <div className="flex items-center gap-1.5 rounded-2xl bg-[#FAF8F5] px-3 py-2 text-[11px] text-[#5D534A]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#6B9E78]" />
                  {order.contact_hint}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#F6F1EA] pt-3 text-xs">
                <span className="text-[#7C7066]">
                  <MapPin className="mr-0.5 inline h-3.5 w-3.5" />
                  {order.city} {order.district} · {order.author?.nickname}
                </span>
                <span className="font-bold text-[#F28C38]">{meta.actionLabel} →</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Order Detail & State Machine / Check-in Drawer */}
      {activeOrder && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-lg flex-col bg-[#FAF8F5] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#ECE4DA] bg-white px-6 py-4">
              <div>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${TYPE_META[activeOrder.order_type].badge}`}>
                  {TYPE_META[activeOrder.order_type].label}
                </span>
                <h3 className="mt-1 text-sm font-bold text-[#2D2621]">{activeOrder.title}</h3>
              </div>
              <button onClick={() => setActiveOrder(null)} className="rounded-full p-2 hover:bg-[#FAF8F5]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="rounded-2xl bg-white p-4 text-xs leading-relaxed text-[#4E443D] shadow-xs">
                <p>{activeOrder.description}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F6F1EA] pt-3">
                  <span className="font-semibold text-[#2D2621]">
                    当前状态：{STATUS_LABEL[activeOrder.status] || activeOrder.status}
                  </span>
                  {user?.id === activeOrder.user_id && (
                    <div className="flex gap-1.5">
                      {activeOrder.status === 'open' && (
                        <button
                          onClick={() => advanceStatus(activeOrder, 'confirmed')}
                          className="rounded-xl bg-[#6B9E78] px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          标记已确认
                        </button>
                      )}
                      {activeOrder.status !== 'completed' && (
                        <button
                          onClick={() => advanceStatus(activeOrder, 'completed')}
                          className="rounded-xl bg-[#2D2621] px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          标记已完成
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Form */}
              <form onSubmit={submitRecord} className="space-y-3 rounded-2xl bg-white p-4 shadow-xs">
                <div className="text-xs font-bold text-[#2D2621]">
                  {TYPE_META[activeOrder.order_type].actionLabel}
                </div>

                {activeOrder.order_type === 'pet_sitting' && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-[#7C7066]">勾选本次上门已完成照护项：</div>
                    <div className="flex flex-wrap gap-1.5">
                      {DEFAULT_CHECKLIST.map((item) => {
                        const checked = checkedItems.includes(item)
                        return (
                          <button
                            type="button"
                            key={item}
                            onClick={() =>
                              setCheckedItems((prev) =>
                                checked ? prev.filter((x) => x !== item) : [...prev, item],
                              )
                            }
                            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-medium ${
                              checked ? 'bg-[#EBF4ED] text-[#467A55]' : 'bg-[#FAF8F5] text-[#7C7066]'
                            }`}
                          >
                            <CheckSquare className="h-3 w-3" /> {item}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                <textarea
                  required
                  rows={3}
                  value={recordText}
                  onChange={(e) => setRecordText(e.target.value)}
                  placeholder={
                    activeOrder.order_type === 'adoption'
                      ? '填写你的养宠经验、居住封窗情况与回访承诺...'
                      : activeOrder.order_type === 'lost_pet'
                        ? '填写目击时间、精确位置与毛孩子当时状态...'
                        : '填写本次上门喂养反馈（进食、饮水、精神状态等）...'
                  }
                  className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-3.5 py-2.5 text-xs outline-none focus:border-[#F28C38]"
                />
                <button
                  type="submit"
                  className="w-full rounded-2xl bg-[#F28C38] py-2.5 text-xs font-semibold text-white hover:bg-[#D97222]"
                >
                  提交并记录留痕
                </button>
              </form>

              {/* History Records */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-[#7C7066]">互助留痕与申请记录 ({records.length})</div>
                {records.length === 0 ? (
                  <p className="rounded-2xl bg-white py-6 text-center text-xs text-[#7C7066]">
                    暂无互动记录，期待你的温暖伸手～
                  </p>
                ) : (
                  records.map((r) => (
                    <div key={r.id} className="rounded-2xl bg-white p-3.5 text-xs shadow-xs">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="font-bold text-[#2D2621]">{r.author?.nickname}</span>
                        <span className="text-[10px] text-[#7C7066]">
                          {new Date(r.created_at).toLocaleString('zh-CN')}
                        </span>
                      </div>
                      {r.checklist?.length > 0 && (
                        <div className="mb-1.5 flex flex-wrap gap-1">
                          {r.checklist.map((c) => (
                            <span key={c} className="rounded-full bg-[#EBF4ED] px-2 py-0.5 text-[10px] text-[#467A55]">
                              ✔ {c}
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="text-[#4E443D]">{r.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Publish Help Modal */}
      {showPublish && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#2D2621]">发布公益 / 互助信息</h2>
              <button onClick={() => setShowPublish(false)} className="rounded-full p-1.5 hover:bg-[#FAF8F5]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handlePublish} className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#FAF8F5] p-1 text-xs font-semibold">
                {[
                  { id: 'adoption', label: '领养/送养' },
                  { id: 'lost_pet', label: '紧急寻宠' },
                  { id: 'pet_sitting', label: '上门喂养' },
                ].map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => setPubType(t.id as typeof pubType)}
                    className={`rounded-xl py-2 ${pubType === t.id ? 'bg-white text-[#D97222] shadow-xs' : 'text-[#7C7066]'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <input
                required
                minLength={4}
                placeholder="信息标题（包含城市与核心信息）"
                value={pubTitle}
                onChange={(e) => setPubTitle(e.target.value)}
                className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  placeholder="城市（如 上海）"
                  value={pubCity}
                  onChange={(e) => setPubCity(e.target.value)}
                  className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none"
                />
                <input
                  placeholder="行政区/片区（不暴露门牌）"
                  value={pubDistrict}
                  onChange={(e) => setPubDistrict(e.target.value)}
                  className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none"
                />
              </div>
              <textarea
                required
                minLength={6}
                rows={4}
                placeholder="详细说明宠物特征、健康/疫苗状态、要求或互助日期..."
                value={pubDesc}
                onChange={(e) => setPubDesc(e.target.value)}
                className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-2xl bg-[#F28C38] py-2.5 text-sm font-semibold text-white hover:bg-[#D97222]"
              >
                发布信息
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
