import { useState } from 'react'
import { ImagePlus, PawPrint, Sparkles, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import type { Post } from '../types/api'

interface Props {
  open: boolean
  onClose: () => void
  onCreated: (post: Post) => void
  defaultType?: 'daily' | 'qa' | 'review'
}

const PRESET_COVERS = [
  { label: '阳光猫饼', url: '/illustrations/post-sun-cat.svg' },
  { label: '公园柯基', url: '/illustrations/post-corgi-park.svg' },
  { label: '粮品测评', url: '/illustrations/post-food-review.svg' },
  { label: '新手清单', url: '/illustrations/post-qa-kitten.svg' },
  { label: '异宠造景', url: '/illustrations/post-hamster-home.svg' },
]

export function ComposeModal({ open, onClose, onCreated, defaultType = 'daily' }: Props) {
  const { user, pets } = useAuth()
  const [type, setType] = useState<'daily' | 'qa' | 'review'>(defaultType)
  const [species, setSpecies] = useState<'cat' | 'dog' | 'exotic' | 'all'>('cat')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tagsRaw, setTagsRaw] = useState('萌宠日常,科学养宠')
  const [city, setCity] = useState(user?.city || '上海')
  const [selectedPetIds, setSelectedPetIds] = useState<number[]>(pets[0] ? [pets[0].id] : [])
  const [coverUrl, setCoverUrl] = useState(PRESET_COVERS[0].url)

  // Review specific fields
  const [productName, setProductName] = useState('')
  const [brand, setBrand] = useState('')
  const [palatability, setPalatability] = useState(4.5)
  const [ingredients, setIngredients] = useState(4.5)
  const [valueScore, setValueScore] = useState(4.5)
  const [stool, setStool] = useState(4.5)
  const [pros, setPros] = useState('')
  const [cons, setCons] = useState('')

  const [uploading, setUploading] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!open) return null

  const togglePet = (id: number) => {
    setSelectedPetIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const uploaded = await api.uploadImage(file)
      setCoverUrl(uploaded.key)
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片上传失败')
    } finally {
      setUploading(false)
    }
  }

  const handleAICaption = async () => {
    setAiLoading(true)
    setError('')
    try {
      const res = await api.aiAdvisor({
        pet_id: selectedPetIds[0],
        mode: 'caption',
        question: title || content || '今天带毛孩子拍了一组治愈系照片',
      })
      setContent((prev) => (prev ? `${prev}\n\n${res.answer}` : res.answer))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 生成失败')
    } finally {
      setAiLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const tags = tagsRaw
        .split(/[,，\s]+/)
        .map((t) => t.replace(/^#/, '').trim())
        .filter(Boolean)

      const payload: Record<string, unknown> = {
        type,
        species,
        title,
        content,
        city,
        tags,
        pet_ids: selectedPetIds,
        media: coverUrl ? [{ url: coverUrl, type: 'image' }] : [],
      }

      if (type === 'review') {
        payload.review_meta = {
          product_name: productName || title,
          brand: brand || '自用实测',
          category: '主粮/用品',
          scores: { palatability, ingredients, value: valueScore, stool },
          pros,
          cons,
        }
      } else if (type === 'qa') {
        payload.qa_meta = { category: '养宠解惑', solved: false }
      }

      const created = await api.createPost(payload)
      onCreated(created)
      setTitle('')
      setContent('')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '发布失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#2D2621]">发布到毛孩子星球</h2>
          <button onClick={onClose} className="rounded-full p-2 text-[#7C7066] hover:bg-[#FAF8F5]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#FAF8F5] p-1 text-sm font-semibold">
            {[
              { id: 'daily', label: '🐾 萌宠日常' },
              { id: 'qa', label: '❓ 养宠问答' },
              { id: 'review', label: '⭐ 好物测评' },
            ].map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => setType(item.id as typeof type)}
                className={`rounded-xl py-2 transition ${
                  type === item.id ? 'bg-white text-[#D97222] shadow-xs' : 'text-[#7C7066]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <input
            required
            placeholder={
              type === 'qa'
                ? '写下你的养宠疑问（越具体越容易获得精准回答）'
                : type === 'review'
                  ? '测评标题，如：【实测30天】某品牌无谷猫粮真实体验'
                  : '给这条萌宠瞬间起个可爱的标题...'
            }
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-3 text-sm font-medium outline-none focus:border-[#F28C38]"
          />

          <div className="relative">
            <textarea
              required
              rows={4}
              placeholder="分享毛孩子的故事、喂养细节或避坑心得（支持纯文本与分段，多端无损渲染）..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-3 text-sm outline-none focus:border-[#F28C38]"
            />
            <button
              type="button"
              onClick={handleAICaption}
              disabled={aiLoading}
              className="mt-1.5 inline-flex items-center gap-1.5 rounded-xl bg-[#EBF4ED] px-3 py-1.5 text-xs font-semibold text-[#467A55] hover:bg-[#DCECE0]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiLoading ? 'AI 构思文案中...' : 'AI 结合宠物档案帮写文案'}
            </button>
          </div>

          {/* @Link Pets to automatically feed Growth Timeline */}
          {pets.length > 0 && (
            <div className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#2D2621]">
                <PawPrint className="h-3.5 w-3.5 text-[#F28C38]" />
                @关联我的宠物（发布后将自动沉淀到对应宠物的成长时间轴）
              </div>
              <div className="flex flex-wrap gap-2">
                {pets.map((p) => {
                  const active = selectedPetIds.includes(p.id)
                  return (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => togglePet(p.id)}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'bg-[#F28C38] text-white shadow-xs'
                          : 'border border-[#ECE4DA] bg-white text-[#2D2621]'
                      }`}
                    >
                      <img src={p.avatar} alt={p.name} className="h-4 w-4 rounded-full" />
                      {p.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Structured Review Metadata */}
          {type === 'review' && (
            <div className="space-y-3 rounded-2xl border border-[#6B9E78]/30 bg-[#EBF4ED]/50 p-4">
              <div className="text-xs font-bold text-[#467A55]">结构化测评打分卡片</div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  placeholder="产品名称（如：纯萃兔肉猫粮）"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="rounded-xl border border-[#D8E7DC] bg-white px-3 py-2 text-xs outline-none"
                />
                <input
                  placeholder="品牌名称"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="rounded-xl border border-[#D8E7DC] bg-white px-3 py-2 text-xs outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                {[
                  { label: '适口性', val: palatability, set: setPalatability },
                  { label: '配料安全', val: ingredients, set: setIngredients },
                  { label: '性价比', val: valueScore, set: setValueScore },
                  { label: '便便状态', val: stool, set: setStool },
                ].map((s) => (
                  <label key={s.label} className="rounded-xl bg-white p-2">
                    <span className="text-[#7C7066]">
                      {s.label}: <strong className="text-[#D97222]">{s.val}</strong>
                    </span>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="0.1"
                      value={s.val}
                      onChange={(e) => s.set(Number(e.target.value))}
                      className="mt-1 w-full accent-[#F28C38]"
                    />
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  placeholder="一句话优点"
                  value={pros}
                  onChange={(e) => setPros(e.target.value)}
                  className="rounded-xl border border-[#D8E7DC] bg-white px-3 py-2 text-xs outline-none"
                />
                <input
                  placeholder="避坑/缺点提示"
                  value={cons}
                  onChange={(e) => setCons(e.target.value)}
                  className="rounded-xl border border-[#D8E7DC] bg-white px-3 py-2 text-xs outline-none"
                />
              </div>
            </div>
          )}

          {/* Cover Upload or Preset */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-[#7C7066]">
              <span>封面图片（支持上传实拍图或选择内置插画）</span>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#FAF8F5] px-3 py-1.5 font-semibold text-[#2D2621] hover:bg-[#F3EEE6]">
                <ImagePlus className="h-3.5 w-3.5 text-[#F28C38]" />
                {uploading ? '上传中...' : '上传本地图片'}
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {PRESET_COVERS.map((item) => (
                <button
                  type="button"
                  key={item.url}
                  onClick={() => setCoverUrl(item.url)}
                  className={`shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    coverUrl === item.url ? 'border-[#F28C38]' : 'border-transparent opacity-75'
                  }`}
                >
                  <img src={item.url} alt={item.label} className="h-14 w-20 object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <select
              value={species}
              onChange={(e) => setSpecies(e.target.value as typeof species)}
              className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none"
            >
              <option value="cat">猫咪</option>
              <option value="dog">狗狗</option>
              <option value="exotic">异宠</option>
              <option value="all">通用</option>
            </select>
            <input
              placeholder="城市（如 上海）"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none"
            />
            <input
              placeholder="标签（逗号分隔）"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              className="rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-3 py-2.5 text-sm outline-none"
            />
          </div>

          {error && <p className="rounded-xl bg-[#FDF0F0] px-3 py-2 text-xs text-[#E85D5D]">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl px-5 py-2.5 text-sm font-medium text-[#7C7066] hover:bg-[#FAF8F5]"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-2xl bg-[#F28C38] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#D97222] disabled:opacity-60"
            >
              {submitting ? '发布中...' : '立即发布'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
