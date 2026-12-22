import { useEffect, useState } from 'react'
import { Bookmark, Bot, CheckCircle2, Heart, MapPin, MessageCircle, PawPrint, Plus, Sparkles, Star } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import type { Post } from '../types/api'

interface Props {
  searchQuery: string
  refreshKey: number
  onSelectPost: (post: Post) => void
  onRequireAuth: () => void
  onOpenCompose: () => void
  onOpenAI: () => void
}

export function DiscoverPage({
  searchQuery,
  refreshKey,
  onSelectPost,
  onRequireAuth,
  onOpenCompose,
  onOpenAI,
}: Props) {
  const { user } = useAuth()
  const [postType, setPostType] = useState<'all' | 'daily' | 'qa' | 'review'>('all')
  const [species, setSpecies] = useState<'all' | 'cat' | 'dog' | 'exotic'>('all')
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .listPosts({
        type: postType === 'all' ? undefined : postType,
        species: species === 'all' ? undefined : species,
        q: searchQuery.trim() || undefined,
      })
      .then((res) => {
        if (active) setPosts(res.items || [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [postType, species, searchQuery, refreshKey])

  const handleToggleLike = async (e: React.MouseEvent, post: Post) => {
    e.stopPropagation()
    if (!user) return onRequireAuth()
    const res = await api.toggleLike(post.id)
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, liked_by_me: res.liked, like_count: res.like_count } : p)),
    )
  }

  const handleToggleBookmark = async (e: React.MouseEvent, post: Post) => {
    e.stopPropagation()
    if (!user) return onRequireAuth()
    const res = await api.toggleBookmark(post.id)
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id ? { ...p, bookmarked_by_me: res.bookmarked, bookmark_count: res.bookmark_count } : p,
      ),
    )
  }

  const avgScore = (post: Post) => {
    const s = post.review_meta?.scores
    if (!s) return null
    const vals = [s.palatability, s.ingredients, s.value, s.stool].filter((v): v is number => typeof v === 'number')
    if (vals.length === 0) return null
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)
  }

  return (
    <div className="space-y-5">
      {/* Warm Cozy Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#F2DFCA] bg-gradient-to-r from-[#FFF3E3] via-[#FFF8F0] to-[#ECF5EE] p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-[#D97222]">
              <Sparkles className="h-3.5 w-3.5" />
              欢迎登陆毛孩子星球 · M1 全栈社区已就绪
            </div>
            <h1 className="text-xl font-extrabold text-[#2D2621] sm:text-2xl">
              记录每一只毛孩子的温暖日常与科学成长
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-[#6E6258] sm:text-sm">
              发帖 `@关联宠物` 自动汇入成长时间轴；一站解锁成分党测评、宠物友好地图、邻里互助与档案感知 AI 顾问。
            </p>
          </div>
          <div className="flex shrink-0 gap-2.5">
            <button
              onClick={() => (user ? onOpenCompose() : onRequireAuth())}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[#F28C38] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#D97222]"
            >
              <Plus className="h-4 w-4" />
              发动态 / 测评
            </button>
            <button
              onClick={onOpenAI}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[#6B9E78]/35 bg-white px-4 py-2.5 text-xs font-semibold text-[#467A55] transition hover:bg-[#EBF4ED]"
            >
              <Bot className="h-4 w-4" />
              问问 AI 顾问
            </button>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-2xl bg-white p-1.5 shadow-xs">
          {[
            { id: 'all', label: '综合发现' },
            { id: 'daily', label: '萌宠日常' },
            { id: 'qa', label: '养宠问答' },
            { id: 'review', label: '好物测评' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setPostType(tab.id as typeof postType)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                postType === tab.id ? 'bg-[#F28C38] text-white shadow-xs' : 'text-[#6E6258] hover:bg-[#FAF8F5]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: '全部物种' },
            { id: 'cat', label: '🐱 猫咪' },
            { id: 'dog', label: '🐶 狗狗' },
            { id: 'exotic', label: '🐹 异宠' },
          ].map((sp) => (
            <button
              key={sp.id}
              onClick={() => setSpecies(sp.id as typeof species)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                species === sp.id
                  ? 'bg-[#2D2621] text-white'
                  : 'border border-[#ECE4DA] bg-white text-[#5D534A] hover:border-[#F28C38]'
              }`}
            >
              {sp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Discovery Masonry/Grid Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-3xl bg-white p-4" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-3xl border border-[#EFE8DF] bg-white py-16 text-center">
          <PawPrint className="mx-auto mb-3 h-10 w-10 text-[#DFD5C8]" />
          <p className="text-sm font-medium text-[#7C7066]">当前筛选下还没有内容，来发布第一条吧！</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => {
            const score = avgScore(post)
            return (
              <article
                key={post.id}
                onClick={() => onSelectPost(post)}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-[#EFE8DF] bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                {/* Cover Image */}
                <div className="relative h-48 overflow-hidden bg-[#FAF8F5]">
                  {post.media?.[0]?.url ? (
                    <img
                      src={post.media[0].url}
                      alt={post.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-[#FFF3E3] text-[#F28C38]">
                      <PawPrint className="h-12 w-12 opacity-40" />
                    </div>
                  )}

                  {/* Type Pill */}
                  <span
                    className={`absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur-xs ${
                      post.type === 'review'
                        ? 'bg-[#6B9E78]/90 text-white'
                        : post.type === 'qa'
                          ? 'bg-[#2D2621]/80 text-white'
                          : 'bg-white/90 text-[#D97222]'
                    }`}
                  >
                    {post.type === 'review' ? '好物测评' : post.type === 'qa' ? '养宠问答' : '萌宠日常'}
                  </span>

                  {/* Review score or QA solved badge */}
                  {score && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#F28C38] shadow-xs">
                      <Star className="h-3.5 w-3.5 fill-[#F28C38]" />
                      {score}
                    </span>
                  )}
                  {post.type === 'qa' && Boolean(post.qa_meta?.solved) && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#EBF4ED] px-2.5 py-1 text-[11px] font-bold text-[#467A55]">
                      <CheckCircle2 className="h-3 w-3" />
                      已解决
                    </span>
                  )}
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div className="space-y-2">
                    <h2 className="line-clamp-2 text-[15px] font-bold leading-snug text-[#2D2621] group-hover:text-[#D97222]">
                      {post.title}
                    </h2>
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#7C7066]">{post.content}</p>

                    {post.linked_pets?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {post.linked_pets.map((pet) => (
                          <span
                            key={pet.id}
                            className="inline-flex items-center gap-1 rounded-full bg-[#FFF5EA] px-2 py-0.5 text-[11px] font-semibold text-[#C96B1B]"
                          >
                            <img src={pet.avatar} alt={pet.name} className="h-3.5 w-3.5 rounded-full" />
                            @{pet.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="mt-4 flex items-center justify-between border-t border-[#F6F1EA] pt-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <img
                        src={post.author?.avatar || '/illustrations/avatar-lin.svg'}
                        alt={post.author?.nickname}
                        className="h-6 w-6 rounded-full"
                      />
                      <span className="truncate text-xs font-medium text-[#5D534A]">
                        {post.author?.nickname}
                      </span>
                      {post.city && (
                        <span className="hidden text-[10px] text-[#9B8E82] xl:inline">
                          <MapPin className="inline h-2.5 w-2.5" />
                          {post.city}
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5 text-xs text-[#7C7066]">
                      <button
                        onClick={(e) => handleToggleLike(e, post)}
                        className={`flex items-center gap-1 transition ${
                          post.liked_by_me ? 'font-bold text-[#E85D5D]' : 'hover:text-[#E85D5D]'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${post.liked_by_me ? 'fill-[#E85D5D]' : ''}`} />
                        {post.like_count}
                      </button>
                      <button
                        onClick={(e) => handleToggleBookmark(e, post)}
                        className={`flex items-center gap-1 transition ${
                          post.bookmarked_by_me ? 'font-bold text-[#F28C38]' : 'hover:text-[#F28C38]'
                        }`}
                      >
                        <Bookmark className={`h-3.5 w-3.5 ${post.bookmarked_by_me ? 'fill-[#F28C38]' : ''}`} />
                      </button>
                      <span className="flex items-center gap-0.5">
                        <MessageCircle className="h-3.5 w-3.5" />
                        {post.comment_count}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
