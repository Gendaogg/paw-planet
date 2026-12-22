import type {
  AIAdvisorResponse,
  ApiEnvelope,
  Comment,
  CursorPage,
  HelpOrder,
  HelpRecord,
  MapPoi,
  Pet,
  PetHealthLog,
  Post,
  TokenPair,
  User,
} from '../types/api'

const ACCESS_KEY = 'paw_access_token'
const REFRESH_KEY = 'paw_refresh_token'

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY) || ''
}

export function saveTokens(tokens: TokenPair) {
  localStorage.setItem(ACCESS_KEY, tokens.access_token)
  localStorage.setItem(REFRESH_KEY, tokens.refresh_token)
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAccessToken()
  const headers: Record<string, string> = {
    'X-Client-Platform': 'web',
    ...(options.headers as Record<string, string>),
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`/api/v1${path}`, { ...options, headers })
  const json = (await res.json()) as ApiEnvelope<T>
  if (!res.ok || json.code !== 0) {
    throw new Error(json.message || '请求失败，请稍后重试')
  }
  return json.data
}

export const api = {
  health: () => request<{ service: string; mysql: string; redis: string }>('/health'),

  register: (payload: { email: string; password: string; nickname: string; city?: string }) =>
    request<{ user: User; tokens: TokenPair }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ user: User; tokens: TokenPair }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<User>('/auth/me'),

  listPosts: (params: Record<string, string | undefined> = {}) => {
    const sp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v) sp.set(k, v)
    })
    const qs = sp.toString()
    return request<CursorPage<Post>>(`/posts${qs ? `?${qs}` : ''}`)
  },

  getPost: (id: number) => request<Post>(`/posts/${id}`),

  createPost: (payload: Record<string, unknown>) =>
    request<Post>('/posts', { method: 'POST', body: JSON.stringify(payload) }),

  toggleLike: (id: number) =>
    request<{ liked: boolean; like_count: number }>(`/posts/${id}/like`, { method: 'POST' }),

  toggleBookmark: (id: number) =>
    request<{ bookmarked: boolean; bookmark_count: number }>(`/posts/${id}/bookmark`, { method: 'POST' }),

  listComments: (postId: number) => request<Comment[]>(`/posts/${postId}/comments`),

  createComment: (postId: number, content: string) =>
    request<Comment>(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  acceptComment: (postId: number, commentId: number) =>
    request<{ solved: boolean }>(`/posts/${postId}/comments/${commentId}/accept`, {
      method: 'POST',
    }),

  listPets: (mine = false) => request<Pet[]>(`/pets${mine ? '?mine=true' : ''}`),

  createPet: (payload: Record<string, unknown>) =>
    request<Pet>('/pets', { method: 'POST', body: JSON.stringify(payload) }),

  getPetTimeline: (petId: number) => request<Post[]>(`/pets/${petId}/timeline`),

  listHealthLogs: (petId: number) => request<PetHealthLog[]>(`/pets/${petId}/health-logs`),

  createHealthLog: (petId: number, payload: Record<string, unknown>) =>
    request<PetHealthLog>(`/pets/${petId}/health-logs`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listPois: (params: Record<string, string | undefined> = {}) => {
    const sp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v) sp.set(k, v)
    })
    const qs = sp.toString()
    return request<MapPoi[]>(`/map/pois${qs ? `?${qs}` : ''}`)
  },

  createPoi: (payload: Record<string, unknown>) =>
    request<MapPoi>('/map/pois', { method: 'POST', body: JSON.stringify(payload) }),

  listHelpOrders: (params: Record<string, string | undefined> = {}) => {
    const sp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v) sp.set(k, v)
    })
    const qs = sp.toString()
    return request<HelpOrder[]>(`/help/orders${qs ? `?${qs}` : ''}`)
  },

  createHelpOrder: (payload: Record<string, unknown>) =>
    request<HelpOrder>('/help/orders', { method: 'POST', body: JSON.stringify(payload) }),

  updateHelpStatus: (orderId: number, status: string) =>
    request<HelpOrder>(`/help/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  listHelpRecords: (orderId: number) => request<HelpRecord[]>(`/help/orders/${orderId}/records`),

  createHelpRecord: (orderId: number, payload: Record<string, unknown>) =>
    request<HelpRecord>(`/help/orders/${orderId}/records`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  aiAdvisor: (payload: { pet_id?: number; mode?: string; question: string }) =>
    request<AIAdvisorResponse>('/ai/advisor', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  uploadImage: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<{ key: string; url: string }>('/uploads', {
      method: 'POST',
      body: form,
    })
  },
}
