import { useEffect, useState } from 'react'
import { Bookmark, CheckCircle2, Heart, MapPin, MessageCircle, PawPrint, Send, Star, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import type { Comment, Post } from '../types/api'

interface Props {
  post: Post | null
  onClose: () => void
  onRequireAuth: () => void
  onUpdated: (post: Post) => void
}

export function PostDetailModal({ post, onClose, onRequireAuth, onUpdated }: Props) {
  const { user } = useAuth()
  const [comments, setComments] = useState<Comment[]>([])
  const [commentText, setCommentText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!post) return
    api.listComments(post.id).then(setComments).catch(() => {})
  }, [post])

  if (!post) return null

  const handleLike = async () => {
    if (!user) return onRequireAuth()
    const res = await api.toggleLike(post.id)
    onUpdated({ ...post, liked_by_me: res.liked, like_count: res.like_count })
  }

  const handleBookmark = async () => {
    if (!user) return onRequireAuth()
    const res = await api.toggleBookmark(post.id)
    onUpdated({ ...post, bookmarked_by_me: res.bookmarked, bookmark_count: res.bookmark_count })
  }

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return onRequireAuth()
    if (!commentText.trim()) return
    setSubmitting(true)
    try {
      const created = await api.createComment(post.id, commentText.trim())
      setComments((prev) => [...prev, created])
      onUpdated({ ...post, comment_count: post.comment_count + 1 })
      setCommentText('')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAccept = async (commentId: number) => {
    await api.acceptComment(post.id, commentId)
    setComments((prev) => prev.map((c) => ({ ...c, is_accepted: c.id === commentId })))
    onUpdated({ ...post, qa_meta: { ...post.qa_meta, solved: true, accepted_comment_id: commentId } })
  }

  const scores = post.review_meta?.scores

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 backdrop-blur-xs md:p-6">
      <div className="grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-12">
        {/* Left media & review visual */}
        <div className="flex flex-col justify-between bg-[#FAF8F5] md:col-span-6">
          <div className="relative">
            {post.media?.[0]?.url ? (
              <img
                src={post.media[0].url}
                alt={post.title}
                className="h-64 w-full object-cover md:h-80"
              />
            ) : (
              <div className="flex h-64 items-center justify-center bg-[#FFF2E3] text-[#F28C38] md:h-80">
                <PawPrint className="h-16 w-16 opacity-40" />
              </div>
            )}
          </div>

          <div className="space-y-3 p-5">
            {post.linked_pets?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#7C7066]">关联毛孩子：</span>
                {post.linked_pets.map((pet) => (
                  <span
                    key={pet.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#2D2621] shadow-xs"
                  >
                    <img src={pet.avatar} alt={pet.name} className="h-4 w-4 rounded-full" />
                    {pet.name} · {pet.breed}
                  </span>
                ))}
              </div>
            )}

            {post.type === 'review' && scores && (
              <div className="rounded-2xl border border-[#6B9E78]/25 bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#467A55]">
                    {post.review_meta?.product_name || '结构化实测打分'}
                  </span>
                  <span className="text-xs text-[#7C7066]">{post.review_meta?.brand}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { k: '适口性', v: scores.palatability },
                    { k: '配料安全', v: scores.ingredients },
                    { k: '性价比', v: scores.value },
                    { k: '便便状态', v: scores.stool },
                  ].map((s) => (
                    <div key={s.k} className="flex items-center justify-between rounded-xl bg-[#FAF8F5] px-2.5 py-1.5">
                      <span className="text-[#7C7066]">{s.k}</span>
                      <span className="font-bold text-[#F28C38]">
                        <Star className="mr-0.5 inline h-3 w-3 fill-[#F28C38]" />
                        {s.v ?? '-'}
                      </span>
                    </div>
                  ))}
                </div>
                {post.review_meta?.pros && (
                  <p className="mt-2 text-xs text-[#467A55]">✔ 亮点：{post.review_meta.pros}</p>
                )}
                {post.review_meta?.cons && (
                  <p className="mt-1 text-xs text-[#D97222]">! 避坑：{post.review_meta.cons}</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right content & comments */}
        <div className="flex max-h-[65vh] flex-col md:col-span-6 md:max-h-[90vh]">
          <div className="flex items-center justify-between border-b border-[#F3EEE6] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <img
                src={post.author?.avatar || '/illustrations/avatar-lin.svg'}
                alt={post.author?.nickname}
                className="h-9 w-9 rounded-full object-cover"
              />
              <div>
                <div className="text-sm font-bold text-[#2D2621]">{post.author?.nickname}</div>
                <div className="flex items-center gap-2 text-[11px] text-[#7C7066]">
                  {post.city && (
                    <span>
                      <MapPin className="mr-0.5 inline h-3 w-3" />
                      {post.city}
                    </span>
                  )}
                  <span>{new Date(post.created_at).toLocaleDateString('zh-CN')}</span>
                </div>
              </div>
            </div>
            <button onClick={onClose} className="rounded-full p-2 text-[#7C7066] hover:bg-[#FAF8F5]">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            <h2 className="text-lg font-bold leading-snug text-[#2D2621]">{post.title}</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#4E443D]">{post.content}</p>

            {post.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {post.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-[#FFF4E8] px-2.5 py-1 text-xs font-medium text-[#D97222]"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}

            <hr className="border-[#F3EEE6]" />

            <div className="space-y-3">
              <div className="text-xs font-bold text-[#7C7066]">
                {post.type === 'qa' ? `宠友解答 (${comments.length})` : `温暖评论 (${comments.length})`}
              </div>
              {comments.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#7C7066]">还没有留言，来抢沙发吧～</p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-2xl p-3.5 text-sm ${
                      c.is_accepted
                        ? 'border border-[#6B9E78]/40 bg-[#EBF4ED]/70'
                        : 'bg-[#FAF8F5]'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <img
                          src={c.author?.avatar || '/illustrations/avatar-su.svg'}
                          alt={c.author?.nickname}
                          className="h-6 w-6 rounded-full"
                        />
                        <span className="text-xs font-semibold text-[#2D2621]">{c.author?.nickname}</span>
                        {c.is_accepted && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#6B9E78] px-2 py-0.5 text-[10px] font-bold text-white">
                            <CheckCircle2 className="h-3 w-3" /> 最佳回答
                          </span>
                        )}
                      </div>
                      {post.type === 'qa' && user?.id === post.user_id && !c.is_accepted && (
                        <button
                          onClick={() => handleAccept(c.id)}
                          className="text-[11px] font-semibold text-[#6B9E78] hover:underline"
                        >
                          采纳回答
                        </button>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-[#4E443D]">{c.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="border-t border-[#F3EEE6] bg-white p-4">
            <div className="mb-3 flex items-center gap-4 text-xs font-medium text-[#7C7066]">
              <button
                onClick={handleLike}
                className={`flex items-center gap-1.5 transition ${
                  post.liked_by_me ? 'font-bold text-[#E85D5D]' : 'hover:text-[#E85D5D]'
                }`}
              >
                <Heart className={`h-4 w-4 ${post.liked_by_me ? 'fill-[#E85D5D]' : ''}`} />
                {post.like_count}
              </button>
              <button
                onClick={handleBookmark}
                className={`flex items-center gap-1.5 transition ${
                  post.bookmarked_by_me ? 'font-bold text-[#F28C38]' : 'hover:text-[#F28C38]'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${post.bookmarked_by_me ? 'fill-[#F28C38]' : ''}`} />
                {post.bookmark_count}
              </button>
              <span className="flex items-center gap-1.5">
                <MessageCircle className="h-4 w-4" />
                {post.comment_count}
              </span>
            </div>

            <form onSubmit={handleComment} className="flex gap-2">
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={post.type === 'qa' ? '分享你的养宠实战建议...' : '夸夸可爱的毛孩子...'}
                className="flex-1 rounded-2xl border border-[#ECE4DA] bg-[#FAF8F5] px-4 py-2 text-xs outline-none focus:border-[#F28C38]"
              />
              <button
                type="submit"
                disabled={submitting || !commentText.trim()}
                className="rounded-2xl bg-[#F28C38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D97222] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
