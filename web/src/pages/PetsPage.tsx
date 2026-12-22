import { useEffect, useState } from 'react'
import { Calendar, Download, HeartPulse, PawPrint, Plus, Scale, Sparkles, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import type { Pet, PetHealthLog, Post } from '../types/api'

interface Props {
  onRequireAuth: () => void
  onSelectPost: (post: Post) => void
}

export function PetsPage({ onRequireAuth, onSelectPost }: Props) {
  const { user, refreshUser } = useAuth()
  const [pets, setPets] = useState<Pet[]>([])
  const [selectedPet, setSelectedPet] = useState<Pet | null>(null)
  const [healthLogs, setHealthLogs] = useState<PetHealthLog[]>([])
  const [timeline, setTimeline] = useState<Post[]>([])

  // Add Pet modal
  const [showAddPet, setShowAddPet] = useState(false)
  const [petName, setPetName] = useState('')
  const [species, setSpecies] = useState<'cat' | 'dog' | 'exotic'>('cat')
  const [breed, setBreed] = useState('')
  const [weight, setWeight] = useState('4.2')
  const [birthday, setBirthday] = useState('2025-01-15')
  const [neutered, setNeutered] = useState(true)
  const [allergies, setAllergies] = useState('')
  const [tagsRaw, setTagsRaw] = useState('黏人精,干饭王')

  // Quick Health Log form
  const [logType, setLogType] = useState<'weight' | 'vaccine' | 'deworming' | 'grooming'>('weight')
  const [logTitle, setLogTitle] = useState('日常称重')
  const [logWeight, setLogWeight] = useState('')
  const [nextDue, setNextDue] = useState('')
  const [logNotes, setLogNotes] = useState('')

  const loadPets = () => {
    api.listPets(false).then((list) => {
      setPets(list)
      if (list.length > 0 && !selectedPet) {
        const ownFirst = user ? list.find((p) => p.user_id === user.id) || list[0] : list[0]
        setSelectedPet(ownFirst)
      }
    })
  }

  useEffect(() => {
    loadPets()
  }, [user?.id])

  useEffect(() => {
    if (!selectedPet) return
    api.listHealthLogs(selectedPet.id).then(setHealthLogs).catch(() => {})
    api.getPetTimeline(selectedPet.id).then(setTimeline).catch(() => {})
  }, [selectedPet?.id])

  const handleAddPet = async (e: React.FormEvent) => {
    e.preventDefault()
    const created = await api.createPet({
      name: petName,
      species,
      breed,
      weight_kg: Number(weight) || 0,
      birthday,
      neutered,
      allergies,
      personality_tags: tagsRaw.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
    })
    setShowAddPet(false)
    setPetName('')
    setBreed('')
    await refreshUser()
    setPets((prev) => [created, ...prev])
    setSelectedPet(created)
  }

  const handleAddHealthLog = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPet) return
    if (!user) return onRequireAuth()
    const created = await api.createHealthLog(selectedPet.id, {
      log_type: logType,
      title: logTitle,
      value_float: logType === 'weight' && logWeight ? Number(logWeight) : undefined,
      next_due_at: nextDue || undefined,
      notes: logNotes,
    })
    setHealthLogs((prev) => [...prev, created])
    setLogNotes('')
    if (logType === 'weight' && logWeight) {
      setSelectedPet({ ...selectedPet, weight_kg: Number(logWeight) })
    }
  }

  // Export Digital Pet ID Card as PNG via Canvas
  const downloadPetIDCard = () => {
    if (!selectedPet) return
    const canvas = document.createElement('canvas')
    canvas.width = 760
    canvas.height = 440
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const grad = ctx.createLinearGradient(0, 0, 760, 440)
    grad.addColorStop(0, '#FFF4E4')
    grad.addColorStop(1, '#E9F4EC')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 760, 440)

    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.roundRect(28, 28, 704, 384, 28)
    ctx.fill()

    ctx.fillStyle = '#F28C38'
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('PAW PLANET · 毛孩子星球居民身份证', 64, 82)

    ctx.fillStyle = '#7C7066'
    ctx.font = '16px monospace'
    ctx.fillText(`NO. PAW-${String(selectedPet.id).padStart(4, '0')}`, 540, 82)

    ctx.fillStyle = '#2D2621'
    ctx.font = 'bold 42px sans-serif'
    ctx.fillText(selectedPet.name, 64, 155)

    ctx.fillStyle = '#5D534A'
    ctx.font = '20px sans-serif'
    ctx.fillText(`品种：${selectedPet.breed || selectedPet.species}`, 64, 205)
    ctx.fillText(`体重：${selectedPet.weight_kg} kg   |   绝育：${selectedPet.neutered ? '已绝育' : '未绝育'}`, 64, 245)
    ctx.fillText(`生日：${selectedPet.birthday || '保密'}`, 64, 285)
    ctx.fillText(`性格标签：${(selectedPet.personality_tags || []).join(' · ') || '可爱满级'}`, 64, 325)

    ctx.fillStyle = '#6B9E78'
    ctx.font = 'bold 16px sans-serif'
    ctx.fillText(`特别注意：${selectedPet.allergies || '健康活力满满'}`, 64, 372)

    const link = document.createElement('a')
    link.download = `毛孩子身份证-${selectedPet.name}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const weightLogs = healthLogs.filter((l) => l.log_type === 'weight' && typeof l.value_float === 'number')
  const scheduleLogs = healthLogs.filter((l) => l.log_type !== 'weight')

  const isOwner = Boolean(user && selectedPet && user.id === selectedPet.user_id)

  return (
    <div className="space-y-5">
      {/* Header + Pet Switcher */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#EFE8DF] bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-[#2D2621]">多宠数字档案 & 健康可视化</h1>
          <p className="mt-1 text-xs text-[#7C7066]">
            人为主体挂载多只宠物；自动生成宠物身份证、体重趋势曲线、疫苗驱虫日历与关联成长时间轴。
          </p>
        </div>
        <button
          onClick={() => (user ? setShowAddPet(true) : onRequireAuth())}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-[#F28C38] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#D97222]"
        >
          <Plus className="h-4 w-4" />
          新建毛孩子档案
        </button>
      </div>

      {/* Pet Pills */}
      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {pets.map((p) => {
          const active = selectedPet?.id === p.id
          return (
            <button
              key={p.id}
              onClick={() => setSelectedPet(p)}
              className={`flex shrink-0 items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-left transition ${
                active
                  ? 'border-[#F28C38] bg-[#FFF4E8] shadow-xs'
                  : 'border-[#EFE8DF] bg-white hover:border-[#F28C38]/50'
              }`}
            >
              <img src={p.avatar} alt={p.name} className="h-9 w-9 rounded-full" />
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#2D2621]">
                  {p.name}
                  {user?.id === p.user_id && (
                    <span className="rounded-full bg-[#F28C38] px-1.5 py-0.5 text-[9px] text-white">我家</span>
                  )}
                </div>
                <div className="text-[11px] text-[#7C7066]">
                  {p.breed || p.species} · {p.weight_kg}kg
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {selectedPet && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Pet ID Card + Weight Curve + Schedule */}
          <div className="space-y-5 lg:col-span-7">
            {/* Digital Pet ID Card */}
            <div className="relative overflow-hidden rounded-3xl border border-[#F2DFCA] bg-gradient-to-br from-[#FFF4E4] via-white to-[#EAF4ED] p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#D97222]">
                  <PawPrint className="h-4 w-4" /> PAW PLANET 电子宠物身份证
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#7C7066]">
                    NO. PAW-{String(selectedPet.id).padStart(4, '0')}
                  </span>
                  <button
                    onClick={downloadPetIDCard}
                    className="inline-flex items-center gap-1 rounded-full bg-[#2D2621] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#463C35]"
                  >
                    <Download className="h-3 w-3" /> 保存海报 PNG
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <img
                  src={selectedPet.avatar}
                  alt={selectedPet.name}
                  className="h-24 w-24 shrink-0 rounded-3xl border-4 border-white object-cover shadow-md"
                />
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-extrabold text-[#2D2621]">{selectedPet.name}</h2>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#5D534A] shadow-xs">
                      {selectedPet.breed || selectedPet.species}
                    </span>
                    <span className="rounded-full bg-[#EBF4ED] px-2.5 py-0.5 text-xs font-semibold text-[#467A55]">
                      {selectedPet.neutered ? '已绝育' : '未绝育'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-[#6E6258]">
                    <span>体重：<strong>{selectedPet.weight_kg} kg</strong></span>
                    <span>生日：<strong>{selectedPet.birthday || '未填写'}</strong></span>
                    <span>吸宠粉丝：<strong>{selectedPet.follower_count}</strong></span>
                  </div>
                  {selectedPet.personality_tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedPet.personality_tags.map((t) => (
                        <span key={t} className="rounded-full bg-[#FFF0DD] px-2.5 py-0.5 text-[11px] font-semibold text-[#C96B1B]">
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                  {selectedPet.allergies && (
                    <p className="text-xs text-[#E85D5D]">⚠ 过敏/注意事项：{selectedPet.allergies}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Weight Trend SVG Chart */}
            <div className="rounded-3xl border border-[#EFE8DF] bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#2D2621]">
                  <Scale className="h-4 w-4 text-[#F28C38]" />
                  体重变化趋势曲线（kg）
                </h3>
                <span className="text-xs text-[#7C7066]">共 {weightLogs.length} 次称重记录</span>
              </div>
              {weightLogs.length >= 2 ? (
                <WeightChart logs={weightLogs} />
              ) : (
                <p className="py-8 text-center text-xs text-[#7C7066]">
                  记录 2 次以上体重后将自动绘制可视化成长曲线。
                </p>
              )}
            </div>

            {/* Vaccine / Deworming Schedule + Quick Record */}
            <div className="rounded-3xl border border-[#EFE8DF] bg-white p-5 shadow-xs">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#2D2621]">
                <Calendar className="h-4 w-4 text-[#6B9E78]" />
                疫苗 / 驱虫 / 洗护周期日历
              </h3>
              <div className="mb-4 space-y-2">
                {scheduleLogs.length === 0 ? (
                  <p className="text-xs text-[#7C7066]">暂无计划提醒，可以在下方快速添加疫苗或驱虫周期。</p>
                ) : (
                  scheduleLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FAF8F5] px-4 py-3 text-xs"
                    >
                      <div>
                        <span className="mr-2 rounded-full bg-[#EBF4ED] px-2 py-0.5 text-[10px] font-bold text-[#467A55]">
                          {log.log_type === 'vaccine' ? '疫苗' : log.log_type === 'deworming' ? '驱虫' : '洗护'}
                        </span>
                        <strong className="text-[#2D2621]">{log.title}</strong>
                        {log.notes && <p className="mt-0.5 text-[11px] text-[#7C7066]">{log.notes}</p>}
                      </div>
                      {log.next_due_at && (
                        <span className="rounded-xl bg-[#FFF3E3] px-2.5 py-1 text-[11px] font-bold text-[#D97222]">
                          下次提醒：{new Date(log.next_due_at).toLocaleDateString('zh-CN')}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>

              {isOwner && (
                <form onSubmit={handleAddHealthLog} className="space-y-2.5 rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#2D2621]">
                    <HeartPulse className="h-3.5 w-3.5 text-[#F28C38]" />
                    为 {selectedPet.name} 新增健康记录
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <select
                      value={logType}
                      onChange={(e) => {
                        const v = e.target.value as typeof logType
                        setLogType(v)
                        setLogTitle(v === 'weight' ? '例行称重' : v === 'vaccine' ? '年度疫苗加强' : '每月驱虫')
                      }}
                      className="rounded-xl border border-[#ECE4DA] bg-white px-3 py-2 text-xs outline-none"
                    >
                      <option value="weight">称重记录</option>
                      <option value="deworming">驱虫提醒</option>
                      <option value="vaccine">疫苗记录</option>
                      <option value="grooming">洗护记录</option>
                    </select>
                    <input
                      required
                      value={logTitle}
                      onChange={(e) => setLogTitle(e.target.value)}
                      placeholder="记录标题"
                      className="rounded-xl border border-[#ECE4DA] bg-white px-3 py-2 text-xs outline-none"
                    />
                    {logType === 'weight' ? (
                      <input
                        required
                        type="number"
                        step="0.01"
                        value={logWeight}
                        onChange={(e) => setLogWeight(e.target.value)}
                        placeholder="体重 (kg)"
                        className="rounded-xl border border-[#ECE4DA] bg-white px-3 py-2 text-xs outline-none"
                      />
                    ) : (
                      <input
                        type="date"
                        value={nextDue}
                        onChange={(e) => setNextDue(e.target.value)}
                        className="rounded-xl border border-[#ECE4DA] bg-white px-3 py-2 text-xs outline-none"
                      />
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={logNotes}
                      onChange={(e) => setLogNotes(e.target.value)}
                      placeholder="备注（如：精神状态好、无不良反应）"
                      className="flex-1 rounded-xl border border-[#ECE4DA] bg-white px-3 py-2 text-xs outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#6B9E78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#578663]"
                    >
                      保存记录
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Right: Auto-Populated Growth Timeline */}
          <div className="rounded-3xl border border-[#EFE8DF] bg-white p-5 shadow-xs lg:col-span-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#2D2621]">
                <Sparkles className="h-4 w-4 text-[#F28C38]" />
                {selectedPet.name} 的成长时间轴
              </h3>
              <span className="text-[11px] text-[#7C7066]">发帖 @关联 自动沉淀</span>
            </div>

            {timeline.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#7C7066]">
                还没有关联到 {selectedPet.name} 的社区动态，发帖时勾选「@{selectedPet.name}」就会自动出现在这里！
              </p>
            ) : (
              <div className="relative space-y-4 border-l-2 border-[#F3E4D2] pl-5">
                {timeline.map((post) => (
                  <div
                    key={post.id}
                    onClick={() => onSelectPost(post)}
                    className="relative cursor-pointer rounded-2xl bg-[#FAF8F5] p-3.5 transition hover:bg-[#FFF5EA]"
                  >
                    <span className="absolute top-4 -left-[27px] h-3 w-3 rounded-full border-2 border-white bg-[#F28C38]" />
                    <div className="text-[11px] font-semibold text-[#9B8E82]">
                      {new Date(post.created_at).toLocaleDateString('zh-CN')} ·{' '}
                      {post.type === 'review' ? '好物实测' : post.type === 'qa' ? '养宠问答' : '萌宠日常'}
                    </div>
                    <h4 className="mt-1 text-sm font-bold text-[#2D2621]">{post.title}</h4>
                    <p className="mt-1 line-clamp-2 text-xs text-[#6E6258]">{post.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Pet Modal */}
      {showAddPet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#2D2621]">为毛孩子建立数字档案</h2>
              <button onClick={() => setShowAddPet(false)} className="rounded-full p-1.5 hover:bg-[#FAF8F5]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddPet} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  placeholder="宠物昵称（如 团子）"
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none"
                />
                <select
                  value={species}
                  onChange={(e) => setSpecies(e.target.value as typeof species)}
                  className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none"
                >
                  <option value="cat">猫咪</option>
                  <option value="dog">狗狗</option>
                  <option value="exotic">异宠</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  placeholder="品种（如 银渐层/柴犬）"
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                  className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="当前体重 kg"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-2 items-center gap-2.5">
                <input
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none"
                />
                <label className="flex items-center gap-2 rounded-2xl bg-[#FAF8F5] px-3.5 py-2.5 text-xs font-medium">
                  <input type="checkbox" checked={neutered} onChange={(e) => setNeutered(e.target.checked)} className="accent-[#6B9E78]" />
                  已完成绝育
                </label>
              </div>
              <input
                placeholder="性格标签（逗号分隔，如 社牛,贪吃）"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none"
              />
              <input
                placeholder="过敏史或照护注意事项（将自动注入 AI 顾问）"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-2xl bg-[#F28C38] py-2.5 text-sm font-semibold text-white hover:bg-[#D97222]"
              >
                创建档案并生成身份证
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function WeightChart({ logs }: { logs: PetHealthLog[] }) {
  const vals = logs.map((l) => l.value_float || 0)
  const min = Math.min(...vals) * 0.92
  const max = Math.max(...vals) * 1.06
  const w = 520
  const h = 165
  const padX = 36
  const padY = 24

  const pts = logs.map((l, idx) => {
    const x = padX + (idx / Math.max(1, logs.length - 1)) * (w - padX * 2)
    const y = h - padY - (((l.value_float || 0) - min) / Math.max(0.01, max - min)) * (h - padY * 2)
    return { x, y, val: l.value_float || 0, date: new Date(l.recorded_at).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) }
  })

  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaD = `${lineD} L ${pts[pts.length - 1].x} ${h - padY} L ${pts[0].x} ${h - padY} Z`

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible">
      <defs>
        <linearGradient id="weightArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F28C38" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#F28C38" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaD} fill="url(#weightArea)" />
      <path d={lineD} fill="none" stroke="#F28C38" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="5" fill="#FFFFFF" stroke="#F28C38" strokeWidth="3" />
          <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="#2D2621">
            {p.val}kg
          </text>
          <text x={p.x} y={h - 4} textAnchor="middle" fontSize="10" fill="#7C7066">
            {p.date}
          </text>
        </g>
      ))}
    </svg>
  )
}
