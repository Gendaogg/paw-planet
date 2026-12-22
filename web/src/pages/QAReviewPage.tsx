import { useEffect, useState } from 'react'
import { Bot, CheckCircle2, MessageCircle, Plus, Star } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import type { Post } from '../types/api'

interface Props {
  refreshKey: number
  onSelectPost: (post: Post) => void
  onRequireAuth: () => void
  onOpenComposeWithType: (t: 'qa' | 'review') => void
  onOpenAIIngredients: () => void
}

export function QAReviewPage({
  refreshKey,
  onSelectPost,
  onRequireAuth,
  onOpenComposeWithType,
  onOpenAIIngredients,
}: Props) {
  const { user } = useAuth()
  const [tab, setTab] = useState<'qa' | 'review'>('review')
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api
      .listPosts({ type: tab })
      .then((res) => setPosts(res.items || []))
      .finally(() => setLoading(false))
  }, [tab, refreshKey])

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#DCE8DF] bg-gradient-to-r from-[#EBF4ED] to-[#FFF7EE] p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-[#2D2621]">科学养宠问答 & 成分党实测</h1>
          <p className="mt-1 text-xs text-[#6E6258] sm:text-sm">
            拒绝水军！每篇测评附带适口性、配料安全、性价比、便便状态四维实测打分；提问支持一键关联自家宠物档案。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onOpenAIIngredients}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-[#6B9E78]/40 bg-white px-4 py-2 text-xs font-semibold text-[#467A55] hover:bg-[#EBF4ED]"
          >
            <Bot className="h-4 w-4" />
            AI 配料表解析
          </button>
          <button
            onClick={() => (user ? onOpenComposeWithType(tab) : onRequireAuth())}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[#F28C38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D97222]"
          >
            <Plus className="h-4 w-4" />
            {tab === 'qa' ? '发起提问' : '发布测评'}
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('review')}
          className={`rounded-2xl px-5 py-2.5 text-sm font-bold transition ${
            tab === 'review' ? 'bg-[#6B9E78] text-white shadow-xs' : 'bg-white text-[#5D534A]'
          }`}
        >
          ⭐ 好物实测红黑榜
        </button>
        <button
          onClick={() => setTab('qa')}
          className={`rounded-2xl px-5 py-2.5 text-sm font-bold transition ${
            tab === 'qa' ? 'bg-[#2D2621] text-white shadow-xs' : 'bg-white text-[#5D534A]'
          }`}
        >
          ❓ 养宠避坑问答
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-3xl bg-white" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const s = post.review_meta?.scores
            return (
              <div
                key={post.id}
                onClick={() => onSelectPost(post)}
                className="flex cursor-pointer flex-col gap-4 rounded-3xl border border-[#EFE8DF] bg-white p-5 shadow-xs transition hover:border-[#F28C38]/50 hover:shadow-md sm:flex-row"
              >
                {post.media?.[0]?.url && (
                  <img
                    src={post.media[0].url}
                    alt={post.title}
                    className="h-40 w-full shrink-0 rounded-2xl object-cover sm:w-48"
                  />
                )}
                <div className="flex flex-1 flex-col justify-between space-y-2.5">
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      {post.type === 'qa' && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            post.qa_meta?.solved
                              ? 'bg-[#EBF4ED] text-[#467A55]'
                              : 'bg-[#FFF3E3] text-[#D97222]'
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {post.qa_meta?.solved ? '已采纳最佳回答' : '等待解答中'}
                        </span>
                      )}
                      {post.review_meta?.product_name && (
                        <span className="rounded-full bg-[#EBF4ED] px-2.5 py-0.5 text-[11px] font-bold text-[#467A55]">
                          {post.review_meta.product_name}
                        </span>
                      )}
                      {post.linked_pets?.map((pet) => (
                        <span
                          key={pet.id}
                          className="rounded-full bg-[#FAF8F5] px-2.5 py-0.5 text-[11px] text-[#7C7066]"
                        >
                          关联档案：{pet.name}（{pet.breed}）
                        </span>
                      ))}
                    </div>

                    <h2 className="text-base font-bold text-[#2D2621]">{post.title}</h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6E6258]">{post.content}</p>
                  </div>

                  {s && (
                    <div className="flex flex-wrap gap-2 text-xs">
                      {[
                        ['适口性', s.palatability],
                        ['配料', s.ingredients],
                        ['性价比', s.value],
                        ['便便', s.stool],
                      ].map(([label, val]) => (
                        <span
                          key={String(label)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#FAF8F5] px-2.5 py-1 font-semibold text-[#2D2621]"
                        >
                          {label}
                          <Star className="h-3 w-3 fill-[#F28C38] text-[#F28C38]" />
                          <span className="text-[#D97222]">{val ?? '-'}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-[#7C7066]">
                    <span>{post.author?.nickname} · {post.city || '毛孩子星球'}</span>
                    <span className="inline-flex items-center gap-1">
                      <MessageCircle className="h-3.5 w-3.5" /> {post.comment_count} 条互动
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
